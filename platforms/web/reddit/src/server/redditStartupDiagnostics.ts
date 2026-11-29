import type {Context, MiddlewareHandler} from "hono";
import {redditStartupPhase} from "../shared/redditStartupDiagnostic.ts";
import {redditGatewayDiagnostic} from "./redditGatewayTransport.ts";

const categories = new Set([
  "login-required", "post-context-required", "gateway-not-configured", "reddit-environment-not-configured",
  "invalid-json", "request-too-large", "gateway-route-not-allowed", "gateway-request-invalid",
  "gateway-redirect-rejected", "gateway-response-too-large", "gateway-invalid-response", "gateway-unavailable", "gateway-timeout",
]);
const statusCategory = (status: number) => status === 401 || status === 403 ? "authorization-rejected" :
  status === 400 || status === 413 ? "request-rejected" : status === 429 ? "rate-limited" : "response-rejected";

export function createRedditStartupDiagnostics(report: (line: string) => void = line => console.warn(line), now = Date.now) {
  const hints = new WeakMap<Context, string>();
  const transports = new WeakMap<Context, {source: string; stage: string; cause?: string}>();
  const nextReportAt = new Map<string, number>();
  const observeResult = (context: Context, result: {status: number; payload: unknown}): void => {
    if (result.status < 400 || !redditStartupPhase(context.req.path)) return;
    try {
      const code: unknown = result.payload && typeof result.payload === "object"
        ? Object.getOwnPropertyDescriptor(result.payload, "error")?.value : undefined;
      if (typeof code === "string" && categories.has(code)) hints.set(context, code);
      const diagnostic = redditGatewayDiagnostic(result);
      if (diagnostic) transports.set(context, diagnostic);
    } catch { /* Untrusted provider metadata cannot affect the response. */ }
  };
  const middleware: MiddlewareHandler = async (context, next) => {
    const phase = context.req.method === "POST" ? redditStartupPhase(context.req.path) : undefined;
    if (!phase) return next();
    let threw = false;
    try {await next();}
    catch (error) {threw = true; throw error;}
    finally {
      const status = threw ? 500 : context.res.status;
      const time = now();
      if (status >= 400 && time >= (nextReportAt.get(phase) ?? 0)) {
        nextReportAt.set(phase, time + 60_000);
        try {report(JSON.stringify({event: "rq-reddit-startup", runtime: "server", phase, status,
          category: threw || context.error ? "unhandled-failure" : hints.get(context) ?? statusCategory(status),
          ...(transports.has(context) ? {gateway: transports.get(context)} : {})}));}
        catch { /* Diagnostics must never replace the original response. */ }
      }
      hints.delete(context);
      transports.delete(context);
    }
  };
  return {middleware, observeResult};
}
