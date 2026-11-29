import assert from "node:assert/strict";
import test from "node:test";
import {Hono} from "hono";
import {projectRedditSessionCapabilities, redditCommerceGate, redditDeploymentCommerceEnabled} from "./deploymentCapabilities.ts";

test("only an explicit deployment payment permission permits authoritative commerce", () => {
  for (const payments of [undefined, false, "true", 1]) assert.equal(redditDeploymentCommerceEnabled({permissions: {payments}}), false);
  assert.equal(redditDeploymentCommerceEnabled({permissions: {payments: true}}), true);
  const response = {status: 200, payload: {ok: true, authenticated: true, features: {commerce: true, races: true}, coins: 300}};
  assert.deepEqual(projectRedditSessionCapabilities(response, false).payload, {...response.payload, features: {commerce: false, races: true}});
  assert.equal(response.payload.features.commerce, true);
  assert.equal(projectRedditSessionCapabilities(response, true), response);
  const unavailable = {...response, payload: {...response.payload, features: {commerce: false, races: true}}};
  assert.equal(projectRedditSessionCapabilities(unavailable, true).payload.features.commerce, false);
});

test("free-play projection preserves guest and failed identity responses", () => {
  for (const response of [{status: 503, payload: {ok: false}}, {status: 200, payload: {ok: true, authenticated: false}}, {status: 200, payload: null}]) {
    assert.equal(projectRedditSessionCapabilities(response, false), response);
  }
});

test("disabled commerce rejects API and hooks before invoking any authority", async () => {
  for (const enabled of [false, true]) {
    let calls = 0;
    const app = new Hono();
    for (const prefix of ["/api/commerce/*", "/api/purchases/*", "/internal/payments/*"]) app.use(prefix, redditCommerceGate(enabled));
    app.post("*", context => {calls++; return context.json({ok: true});});
    for (const endpoint of ["/api/commerce/key", "/api/commerce/recover", "/api/purchases/buy", "/internal/payments/fulfill", "/internal/payments/refund"]) {
      const response = await app.request(endpoint, {method: "POST", body: "invalid JSON"});
      assert.equal(response.status, enabled ? 200 : 503);
    }
    assert.equal(calls, enabled ? 5 : 0);
  }
});
