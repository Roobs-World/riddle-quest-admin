import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {z} from "zod";
const configured = z.object({status: z.literal("configured"), origin: z.string().url(), googleClientId: z.string().regex(/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/u),
  firebase: z.object({apiKey: z.string().regex(/^AIza[A-Za-z0-9_-]{20,60}$/u), appId: z.string().regex(/^1:[0-9]+:web:[a-f0-9]+$/iu),
    projectId: z.string().regex(/^[a-z][a-z0-9-]{5,62}$/u), authDomain: z.string(), messagingSenderId: z.string().regex(/^[0-9]+$/u), databaseUrl: z.string().url()}).strict(),
}).strict();
export type WebOnlineConfiguration = {status: "disabled"} | z.infer<typeof configured>;
export function readWebOnlineConfiguration() {
  const source = readFileSync(fileURLToPath(new URL("../online.config.json", import.meta.url)), "utf8");
  const value = JSON.parse(source);
  let runtime: WebOnlineConfiguration;
  if (value.status === "disabled") {
    z.object({status: z.literal("disabled"), reason: z.string().min(1)}).strict().parse(value);
    runtime = {status: "disabled"};
  } else {
    runtime = configured.parse(value);
    const origin = new URL(runtime.origin);
    const database = new URL(runtime.firebase.databaseUrl);
    if (origin.protocol !== "https:" || origin.origin !== runtime.origin || origin.username || origin.password ||
        runtime.firebase.authDomain !== `${runtime.firebase.projectId}.firebaseapp.com` || database.protocol !== "https:" ||
        ![`${runtime.firebase.projectId}.firebaseio.com`, `${runtime.firebase.projectId}-default-rtdb.europe-west1.firebasedatabase.app`,
          `${runtime.firebase.projectId}-default-rtdb.firebaseio.com`].includes(database.hostname) || database.username || database.password ||
        database.pathname !== "/" || database.search || database.hash) throw new Error("Invalid exact web online origin/configuration");
  }
  return {runtime, manifest: {schemaVersion: 1, identity: runtime.status, multiplayer: runtime.status,
    commerce: "server-catalog-gated", configurationSha256: createHash("sha256").update(source).digest("hex")}};
}
