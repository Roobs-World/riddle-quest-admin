import assert from "node:assert/strict";
import test from "node:test";
import {Hono} from "hono";
import {createRedditStartupDiagnostics} from "./redditStartupDiagnostics.ts";

const privateMarker = "private-token-player-url-must-not-appear";

test("startup failures retain only the fixed phase, status and allowed category", async () => {
  const lines: string[] = [];
  const diagnostics = createRedditStartupDiagnostics(line => lines.push(line));
  const app = new Hono();
  app.use("/api/*", diagnostics.middleware);
  const result = {status: 502, payload: {ok: false, error: "gateway-unavailable", token: privateMarker, userId: privateMarker}};
  app.post("/api/session", context => {
    diagnostics.observeResult(context, result);
    return context.json(result.payload, 502);
  });
  const response = await app.request("/api/session", {method: "POST", headers: {authorization: privateMarker}, body: privateMarker});
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), result.payload);
  assert.deepEqual(lines.map(line => JSON.parse(line)), [{event: "rq-reddit-startup", runtime: "server", phase: "session", status: 502, category: "gateway-unavailable"}]);
  assert.equal(lines.join("\n").includes(privateMarker), false);
});

test("early protected-request rejection and unhandled errors are observable without raw errors", async () => {
  const lines: string[] = [];
  const diagnostics = createRedditStartupDiagnostics(line => lines.push(line));
  const app = new Hono();
  app.onError(() => Response.json({ok: false}, {status: 500}));
  app.use("/api/*", diagnostics.middleware);
  app.use("/api/session", async context => context.json({error: privateMarker}, 400));
  app.post("/api/storage/read", () => {throw new Error(privateMarker);});
  assert.equal((await app.request("/api/session", {method: "POST"})).status, 400);
  assert.equal((await app.request("/api/storage/read", {method: "POST"})).status, 500);
  assert.deepEqual(lines.map(line => JSON.parse(line)), [
    {event: "rq-reddit-startup", runtime: "server", phase: "session", status: 400, category: "request-rejected"},
    {event: "rq-reddit-startup", runtime: "server", phase: "storage-read", status: 500, category: "unhandled-failure"},
  ]);
  assert.equal(lines.join("\n").includes(privateMarker), false);
});

test("unknown provider fields and accessors cannot become log metadata or break the response", async () => {
  const lines: string[] = [];
  let getterCalls = 0;
  const diagnostics = createRedditStartupDiagnostics(line => lines.push(line));
  const app = new Hono();
  app.use("/api/*", diagnostics.middleware);
  app.post("/api/storage/write", context => {
    diagnostics.observeResult(context, {status: 403, payload: {error: privateMarker}});
    diagnostics.observeResult(context, {status: 403, payload: {get error() {getterCalls++; throw new Error(privateMarker);}}});
    return context.json({ok: false}, 403);
  });
  assert.equal((await app.request("/api/storage/write", {method: "POST"})).status, 403);
  assert.equal(getterCalls, 0);
  assert.deepEqual(lines.map(line => JSON.parse(line)), [{event: "rq-reddit-startup", runtime: "server", phase: "storage-write", status: 403, category: "authorization-rejected"}]);
});

test("successful and unrelated traffic is silent; a failed log sink cannot change the response", async () => {
  let calls = 0;
  const diagnostics = createRedditStartupDiagnostics(() => {calls++; throw new Error(privateMarker);});
  const app = new Hono();
  app.use("/api/*", diagnostics.middleware);
  app.post("/api/session", context => context.json({ok: true}));
  app.post("/api/game/profile.load", context => context.json({ok: false}, 500));
  app.get("/api/storage/read", context => context.json({ok: false}, 400));
  app.post("/api/storage/write", context => context.json({ok: false}, 503));
  await app.request("/api/session", {method: "POST"});
  await app.request("/api/game/profile.load", {method: "POST"});
  await app.request("/api/storage/read");
  assert.equal(calls, 0);
  const response = await app.request("/api/storage/write", {method: "POST"});
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {ok: false});
  assert.equal(calls, 1);
});

test("repeated failure traffic has a fixed per-phase budget without user or request keys", async () => {
  const lines: string[] = [];
  let now = 1_000;
  const diagnostics = createRedditStartupDiagnostics(line => lines.push(line), () => now);
  const app = new Hono();
  app.use("/api/*", diagnostics.middleware);
  app.post("*", context => context.json({ok: false}, 502));
  for (let attempt = 0; attempt < 20; attempt++) {
    assert.equal((await app.request("/api/storage/write", {method: "POST", headers: {authorization: `${privateMarker}-${attempt}`}})).status, 502);
  }
  await app.request("/api/session", {method: "POST"});
  assert.equal(lines.length, 2);
  now += 60_000;
  await app.request("/api/storage/write", {method: "POST"});
  assert.equal(lines.length, 3);
  assert.equal(lines.join("\n").includes(privateMarker), false);
});
