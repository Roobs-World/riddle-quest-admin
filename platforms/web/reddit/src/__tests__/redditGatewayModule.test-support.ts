import {buildSync} from "esbuild";
import {resolve} from "node:path";

/** Executes the actual transport with Vite's local-development constant, only for owned loopback fixtures. */
export function loadRedditGatewayForLoopbackTests(): typeof import("../redditGatewayRequest") {
  const result = buildSync({entryPoints: [resolve(__dirname, "../redditGatewayRequest.ts")], bundle: true,
    platform: "node", format: "cjs", write: false, define: {"import.meta.env.DEV": "true"}});
  const module = {exports: {}};
  new Function("module", "exports", result.outputFiles[0].text)(module, module.exports);
  return module.exports as typeof import("../redditGatewayRequest");
}
