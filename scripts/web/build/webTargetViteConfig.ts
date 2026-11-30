import react, {reactCompilerPreset} from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import type {ConfigEnv, Plugin, UserConfig} from "vite";
import {playableContentModule, playableContentPlugin} from "./playableContentPlugin.ts";
import {webTargetDependencyPlugin} from "./webTargetDependencies.ts";

export type WebTarget = "kongregate";
export type WebTargetViteConfigRequest = Readonly<{
  command: ConfigEnv["command"];
  mode: string;
  environment: Readonly<Record<string, string | undefined>>;
}>;

const repository = fileURLToPath(new URL("../../../", import.meta.url));
const targetRoot = path.join(repository, "platforms/web/kongregate");
const canonicalOutput = path.join(targetRoot, "build/dist");
const contentFile = path.join(repository, "src/content/generated/youtube-content-v1.json");
const forbiddenShop = "virtual:kongregate-unsupported-shop";
const locales = ["ar", "de", "en", "es", "fr", "hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "ru", "tr", "vi"];

type ContentManifest = {
  schemaVersion: number;
  contentVersion: string;
  releaseReady: boolean;
  fixture: boolean;
  locales: string[];
  classicOrder: string[];
  dailySchedule: {segments: Array<{startsOn: string; canonicalIds: string[]}>};
};

function contentManifestPlugin(): Plugin {
  let manifest = "";
  return {
    name: "riddle-quest-kongregate-content",
    resolveId: source => source === forbiddenShop ? `\0${source}` : null,
    load(id) {
      if (id === `\0${forbiddenShop}`) throw new Error("Kongregate cannot import the hosted commerce interface");
      return null;
    },
    buildStart() {
      const source = readFileSync(contentFile, "utf8");
      const content = JSON.parse(source) as ContentManifest;
      if (content.schemaVersion !== 1 || typeof content.contentVersion !== "string" || !content.contentVersion ||
          content.releaseReady !== true || content.fixture === true || !Array.isArray(content.locales) ||
          [...content.locales].sort().join(",") !== locales.join(",") || !Array.isArray(content.classicOrder) ||
          content.classicOrder.length !== 180 || !content.classicOrder.every(id => typeof id === "string" && id.length > 0) ||
          !Array.isArray(content.dailySchedule?.segments) || content.dailySchedule.segments.length === 0 ||
          !content.dailySchedule.segments.every(segment => typeof segment?.startsOn === "string" &&
            Array.isArray(segment.canonicalIds) && segment.canonicalIds.length > 0 &&
            segment.canonicalIds.every(id => typeof id === "string" && id.length > 0))) {
        throw new Error("Kongregate requires the complete audited release content for all 16 locales");
      }
      manifest = JSON.stringify({
        schemaVersion: 1, target: "kongregate", contentVersion: content.contentVersion,
        contentSha256: createHash("sha256").update(source).digest("hex"),
        releaseReady: true, fixture: false, locales: content.locales,
        classicRiddleCount: content.classicOrder.length,
        dailyScheduleEntries: content.dailySchedule.segments.reduce((count, segment) => count + segment.canonicalIds.length, 0),
      }, null, 2) + "\n";
    },
    generateBundle() {
      this.emitFile({type: "asset", fileName: "youtube-content-manifest.json", source: manifest});
    },
  };
}

function containsPath(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function outputBoundaryPlugin(expected: string): Plugin {
  return {
    name: "riddle-quest-kongregate-output",
    apply: "build",
    enforce: "pre",
    configResolved(config) {
      const output = path.resolve(config.root, config.build.outDir);
      if (output !== expected || containsPath(output, repository) ||
          (containsPath(repository, output) && output !== canonicalOutput)) {
        throw new Error("Kongregate output must be its canonical build/dist or an explicit directory outside the repository");
      }
    },
  };
}

export function createWebTargetViteConfig({command, mode, environment}: WebTargetViteConfigRequest): UserConfig {
  if (mode !== "kongregate") throw new Error("This branch builds only the kongregate target; use pnpm build");
  if (environment.YOUTUBE_ALLOW_INCOMPLETE_CONTENT_FIXTURE === "1" || environment.SENTRY_UPLOAD_SOURCEMAPS === "1") {
    throw new Error("Kongregate release builds require complete content and cannot upload source maps");
  }
  const output = path.resolve(repository, environment.KONGREGATE_BUILD_OUT_DIR?.trim() || canonicalOutput);
  return {
    root: targetRoot,
    base: "./",
    devtools: command === "serve",
    envDir: targetRoot,
    publicDir: false,
    define: {"import.meta.env.VITE_PLATFORM_TARGET": JSON.stringify("kongregate")},
    plugins: [outputBoundaryPlugin(output), webTargetDependencyPlugin("kongregate"), react(),
      babel({presets: [reactCompilerPreset()]}), contentManifestPlugin(), playableContentPlugin(contentFile)],
    server: {fs: {allow: [repository]}},
    resolve: {
      dedupe: ["react", "react-dom"],
      tsconfigPaths: true,
      alias: {"#shop-modal-page": forbiddenShop, "#youtube-content": playableContentModule},
    },
    build: {
      emptyOutDir: true,
      outDir: output,
      sourcemap: false,
      chunkSizeWarningLimit: 450,
      modulePreload: {polyfill: false},
      rolldownOptions: {
        input: path.join(targetRoot, "index.html"),
        output: {
          strictExecutionOrder: true,
          codeSplitting: {groups: [{name: "vendor-react", test: /node_modules[\/](?:react|react-dom|scheduler)[\/]/, priority: 30}]},
        },
      },
    },
  };
}
