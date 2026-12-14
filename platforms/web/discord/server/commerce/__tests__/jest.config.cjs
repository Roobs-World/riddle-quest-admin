const path = require("node:path");
const rootDir = path.resolve(__dirname, "../../../../../../firebase-functions");
module.exports = {
  ...require(path.join(rootDir, "config/testing/jest.config.js")),
  rootDir,
  roots: [__dirname],
};
