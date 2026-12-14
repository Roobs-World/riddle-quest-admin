import {execFileSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {createServer} from "node:https";
import type {RequestListener} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import type {Page, Request, Response, Route} from "@playwright/test";
import {parsePayloadEnvelope, protectPayload, readProtectedPayload} from "../../../../../src/platform/transport/payloadProtection";

/** Production artifacts retain HTTPS enforcement; each harness owns a disposable loopback certificate. */
export function createRedditHttpsTestServer(listener: RequestListener) {
  const directory = mkdtempSync(join(tmpdir(), "rq-reddit-test-tls-"));
  try {
    const key = join(directory, "key.pem"), cert = join(directory, "cert.pem");
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key,
      "-out", cert, "-days", "1", "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1"], {stdio: "ignore"});
    return createServer({key: readFileSync(key), cert: readFileSync(cert)}, listener);
  } finally {rmSync(directory, {recursive: true, force: true});}
}

/** Fixtures consume decoded game inputs, while the real browser sends and receives the actual protected wire format. */
export function installRedditProtectedBrowserFixtures(page: Page): void {
  const decodedRequests = new WeakMap<Request, Promise<Request>>();
  const decode = (request: Request): Promise<Request> => {
    const existing = decodedRequests.get(request);
    if (existing) return existing;
    const result = (async () => {
      const operation = new URL(request.url()).pathname;
      if (!operation.startsWith("/api/") || request.method() !== "POST") return request;
      const envelope = parsePayloadEnvelope(request.postDataJSON());
      const input = await readProtectedPayload(envelope, {operation, direction: "request", requestId: envelope.requestId});
      return new Proxy(request, {get(target, property) {
        if (property === "postDataJSON") return () => input;
        if (property === "postData") return () => JSON.stringify(input);
        const value = Reflect.get(target, property);
        return typeof value === "function" ? value.bind(target) : value;
      }}) as Request;
    })();
    decodedRequests.set(request, result);
    return result;
  };
  const waitForRequest = page.waitForRequest.bind(page);
  page.waitForRequest = (predicate, options) => waitForRequest(typeof predicate === "function"
    ? async request => predicate(await decode(request)) : predicate, options).then(decode);
  const waitForResponse = page.waitForResponse.bind(page);
  const decodeResponse = async (response: Response): Promise<Response> => {
    const request = await decode(response.request());
    return new Proxy(response, {get(target, property) {
      if (property === "request") return () => request;
      const value = Reflect.get(target, property);
      return typeof value === "function" ? value.bind(target) : value;
    }}) as Response;
  };
  page.waitForResponse = (predicate, options) => waitForResponse(typeof predicate === "function"
    ? async response => predicate(await decodeResponse(response)) : predicate, options).then(decodeResponse);
  const register = page.route.bind(page);
  page.route = (url, handler, options) => register(url, async (route, request) => {
    const operation = new URL(request.url()).pathname;
    if (!operation.startsWith("/api/") || request.method() !== "POST") return handler(route, request);
    const envelope = parsePayloadEnvelope(request.postDataJSON());
    const decodedRequest = await decode(request);
    const protectedRoute = new Proxy(route, {get(target, property) {
      if (property === "request") return () => decodedRequest;
      if (property === "fulfill") return async (reply: Parameters<Route["fulfill"]>[0]) => {
        const body = reply?.json ?? (typeof reply?.body === "string" && reply.body ? JSON.parse(reply.body) : undefined);
        if (body === undefined || (reply?.status ?? 200) >= 300 && (reply?.status ?? 200) < 400) return target.fulfill(reply);
        const protectedBody = await protectPayload(body, {operation, direction: "response", requestId: envelope.requestId});
        const {json: _json, ...rest} = reply ?? {};
        return target.fulfill({...rest, contentType: "application/json", body: JSON.stringify(protectedBody)});
      };
      const value = Reflect.get(target, property);
      return typeof value === "function" ? value.bind(target) : value;
    }}) as Route;
    return handler(protectedRoute, decodedRequest);
  }, options);
}
