const path = require("node:path");
const {getDefaultConfig} = require("expo/metro-config");

/** Repository root that holds the pnpm store and shared source folders. */
const repositoryRoot = path.resolve(__dirname, "../../..");

/**
 * Expo Metro configuration for the existing native app and shared game source.
 *
 * @type {import('expo/metro-config').MetroConfig}
 */
/** Optional machine-local hosted configuration (gitignored); the example ships production defaults. */
const hostedConfigPath = ["hosted.config.json", "hosted.config.example.json"]
  .map((name) => path.join(__dirname, name))
  .find((candidate) => require("node:fs").existsSync(candidate));

const config = getDefaultConfig(__dirname);
config.watchFolders = [...new Set([...(config.watchFolders ?? []), repositoryRoot])];
config.resolver.nodeModulesPaths = [...new Set([path.join(__dirname, "node_modules"), path.join(repositoryRoot, "node_modules"), ...(config.resolver.nodeModulesPaths ?? [])])];
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = (sourceContext, name) => defaultResolveRequest
    ? defaultResolveRequest(sourceContext, name, platform) : sourceContext.resolveRequest(sourceContext, name, platform);
  // Shared sources use the native app's React and Firebase instances.
  if (moduleName === "react" || moduleName.startsWith("react/") || moduleName === "firebase" || moduleName.startsWith("firebase/")) {
    return resolve({...context, originModulePath: path.join(__dirname, "index.js")}, moduleName);
  }
  if (moduleName === "#hosted-config") return {type: "sourceFile", filePath: hostedConfigPath};
  if (moduleName === "#solo-content") {
    return {type: "sourceFile", filePath: path.join(repositoryRoot, "src/content/generated/youtube-content-v1.json")};
  }
  return resolve(context, moduleName);
};

module.exports = config;
