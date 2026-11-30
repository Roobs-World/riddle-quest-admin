/** Canonical platform application and authoritative server source roots. */
export const webApplications = Object.freeze(["jest", "facebook", "reddit", "youtube", "netflix", "yahoo", "gamesnacks", "kongregate", "gamejolt"]);
export const platformServerRoots = Object.freeze([
  "platforms/native/android/server",
  ...["jest", "facebook", "reddit", "yahoo", "gamejolt"].map(target => `platforms/web/${target}/server`),
]);
