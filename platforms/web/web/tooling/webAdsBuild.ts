import {readWebOnlineConfiguration} from "./webOnlineBuild.ts";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import type {Plugin} from "vite";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export type WebAdsRuntimeConfiguration = {status: "disabled"} | {status: "approved"; publisherId: string; siteOrigin: string};
export type WebAdsBuildConfiguration = {
  runtime: WebAdsRuntimeConfiguration;
  manifest: {schemaVersion: 1; target: "web"; ads: "disabled" | "approved"; configurationSha256: string; approvalEvidenceSha256?: string; consentBootstrapSha256?: string};
  consentBootstrap: string;
};

/** No environment flag or default ID can bypass explicit reviewed source configuration. */
export function readWebAdsConfiguration(): WebAdsBuildConfiguration {
  const source = readFileSync(path.join(repository, "platforms/web/web/ads.config.json"), "utf8");
  const config = JSON.parse(source);
  const manifest = {schemaVersion: 1 as const, target: "web" as const, configurationSha256: hash(source)};
  if (config.status === "disabled") {
    if (Object.keys(config).some(key => !["status", "reason"].includes(key)) || typeof config.reason !== "string" || !config.reason.trim()) throw new Error("Disabled web ads configuration must contain only status and reason");
    return {runtime: {status: "disabled"}, manifest: {...manifest, ads: "disabled"}, consentBootstrap: ""};
  }
  if (config.status !== "approved" || !/^ca-pub-\d{16}$/u.test(config.publisherId ?? "")) throw new Error("Web ads require a real approved AdSense publisher ID");
  const origin = new URL(config.siteOrigin);
  if (origin.protocol !== "https:" || origin.origin !== config.siteOrigin || origin.username || origin.password || origin.hostname === "localhost") throw new Error("Web ads require the exact approved public HTTPS origin");
  const readEvidence = (name: string, prefix: string, sha256: string) => {
    if (typeof name !== "string" || !name.startsWith(prefix) || name.split("/").includes("..") || !/^[a-f0-9]{64}$/u.test(sha256 ?? "")) throw new Error("Web ads require committed approval and CMP evidence");
    execFileSync("git", ["ls-files", "--error-unmatch", "--", name], {cwd: repository, stdio: "pipe"});
    const bytes = readFileSync(path.join(repository, name), "utf8");
    if (hash(bytes) !== sha256) throw new Error(`Web ads evidence changed: ${name}`);
    return bytes;
  };
  const evidence = JSON.parse(readEvidence(config.approvalEvidenceFile, "docs/web/", config.approvalEvidenceSha256));
  if (evidence.publisherId !== config.publisherId || evidence.siteOrigin !== config.siteOrigin ||
      ["adsenseApproved", "h5AccessApproved", "siteApproved", "certifiedCmpReviewed", "worldwideExplicitConsent", "withdrawalUiReviewed"].some(key => evidence[key] !== true)) {
    throw new Error("Approved AdSense, H5 access, site and reviewed worldwide explicit-consent CMP evidence are all required");
  }
  const consentBootstrap = readEvidence(config.consentBootstrapFile, "platforms/web/web/config/", config.consentBootstrapSha256);
  if (!consentBootstrap.includes("fundingchoicesmessages.google.com") || /(?:ca-pub-|pub-)\d{16}/u.test(consentBootstrap) && !consentBootstrap.includes(config.publisherId.slice(3))) throw new Error("Use the actual matching Google-certified CMP bootstrap");
  return {runtime: {status: "approved", publisherId: config.publisherId, siteOrigin: config.siteOrigin},
    manifest: {...manifest, ads: "approved", approvalEvidenceSha256: config.approvalEvidenceSha256, consentBootstrapSha256: config.consentBootstrapSha256}, consentBootstrap};
}

export function webAdsBuildPlugin(config: WebAdsBuildConfiguration): Plugin {
  return {
    name: "riddle-quest-web-ad-configuration",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (config.runtime.status === "approved") return html.replace("</head>", `${config.consentBootstrap}\n</head>`);
        const online = readWebOnlineConfiguration().runtime;
        const offlinePolicy = "default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
        const policy = online.status === "configured" ? `default-src 'self'; connect-src 'self' https://accounts.google.com https://www.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseappcheck.googleapis.com https://us-central1-${online.firebase.projectId}.cloudfunctions.net https://europe-west1-${online.firebase.projectId}.cloudfunctions.net ${new URL(online.firebase.databaseUrl).origin} ${new URL(online.firebase.databaseUrl).origin.replace("https:", "wss:")}; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: https://lh3.googleusercontent.com; frame-src https://accounts.google.com; object-src 'none'; base-uri 'none'; form-action 'none'` : offlinePolicy;
        return html.replace("</head>", `<meta http-equiv="Content-Security-Policy" content="${policy}">\n</head>`);
      },
    },
    generateBundle() {
      this.emitFile({type: "asset", fileName: "web-online-manifest.json", source: JSON.stringify(readWebOnlineConfiguration().manifest, null, 2) + "\n"});
      this.emitFile({type: "asset", fileName: "web-platform-manifest.json", source: JSON.stringify(config.manifest, null, 2) + "\n"});
    },
  };
}
