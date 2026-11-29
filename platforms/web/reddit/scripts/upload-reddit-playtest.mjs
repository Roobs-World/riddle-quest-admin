import path from "node:path";
import {fileURLToPath} from "node:url";
import {runRedditTransport} from "./release/reddit-transport.mjs";

/** The legacy command now requires the same immutable candidate and proof as release:upload. */
export const uploadRedditPlaytest = args => runRedditTransport(["upload", ...args]);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await uploadRedditPlaytest(process.argv.slice(2)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
