#!/usr/bin/env node
import {createReadStream} from "node:fs";
import {createRedditContractFixture, sourceDigest} from "./reddit-contract-fixture.mjs";

const [type, inputPath] = process.argv.slice(2);
if (!type || !inputPath) {
  throw new Error("usage: capture-reddit-contract-fixture.mjs <type> <raw-json-path|->");
}
const input = inputPath === "-" ? process.stdin : createReadStream(inputPath);
const chunks = [];
let bytes = 0;
for await (const chunk of input) {
  bytes += chunk.length;
  if (bytes > 256 * 1024) throw new Error("unsafe-reddit-contract-fixture");
  chunks.push(chunk);
}
const raw = Buffer.concat(chunks);
let payload;
try { payload = JSON.parse(raw); } catch { throw new Error("invalid-reddit-fixture-json"); }
const fixture = createRedditContractFixture({
  type,
  payload,
  capturedAt: new Date().toISOString(),
  sourceSha256: sourceDigest(raw),
});
process.stdout.write(`${JSON.stringify(fixture, null, 2)}\n`);
