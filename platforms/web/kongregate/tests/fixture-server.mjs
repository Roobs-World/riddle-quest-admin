import http from "node:http";
import {createHash} from "node:crypto";
import {readFile, realpath, stat} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const artifactRoot = await realpath(path.resolve(directory, "../build/dist"));
const fixtureFiles = new Map([
  ["/", "fixture.html"],
  ["/fixture/controls.js", "fixture-controls.js"],
  ["/fixture/sdk-shim.js", "fixture-sdk-shim.js"],
]);
const mimeTypes = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp"};
const port = Number(process.env.KONGREGATE_FIXTURE_PORT ?? "4178");
if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid fixture port");

const server = http.createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'");
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, {Allow: "GET, HEAD"}); response.end("Read-only fixture"); return;
  }
  if (request.headers.host !== `127.0.0.1:${port}` && request.headers.host !== `localhost:${port}`) {
    response.writeHead(403); response.end("Local fixture host required"); return;
  }
  try {
    // Decode the raw path before URL normalization can erase traversal segments.
    const rawPath = (request.url ?? "/").split("?", 1)[0];
    const pathname = decodeURIComponent(rawPath);
    if (!pathname.startsWith("/") || pathname.includes("\\") || pathname.includes("\0") ||
        pathname.split("/").some(segment => segment === "." || segment === "..")) {
      response.writeHead(400); response.end("Invalid path"); return;
    }
    let file;
    let artifact = false;
    if (fixtureFiles.has(pathname)) file = path.join(directory, fixtureFiles.get(pathname));
    else if (pathname.startsWith("/game/")) {
      const relative = pathname.slice("/game/".length);
      if (!relative || relative.split("/").some(segment => segment.startsWith("."))) {
        response.writeHead(404); response.end("Not found"); return;
      }
      file = await realpath(path.resolve(artifactRoot, relative));
      const resolvedRelative = path.relative(artifactRoot, file);
      if (!resolvedRelative || resolvedRelative.startsWith(`..${path.sep}`) || resolvedRelative === ".." || path.isAbsolute(resolvedRelative)) {
        response.writeHead(403); response.end("Outside artifact"); return;
      }
      artifact = true;
    } else {response.writeHead(404); response.end("Not found"); return;}
    if (!(await stat(file)).isFile()) {response.writeHead(404); response.end("Not found"); return;}
    let bytes = await readFile(file);
    if (artifact) response.setHeader("X-Fixture-Source-SHA256", createHash("sha256").update(bytes).digest("hex"));
    if (pathname === "/game/index.html") {
      const html = bytes.toString("utf8");
      if ((html.match(/<head>/g) ?? []).length !== 1) throw new Error("Expected one HTML head");
      bytes = Buffer.from(html.replace("<head>", '<head>\n    <script src="/fixture/sdk-shim.js"></script>'));
      response.setHeader("X-Fixture-Only-Modification", "Local SDK script inserted before original entry");
    }
    response.writeHead(200, {"Content-Type": mimeTypes[path.extname(file)] ?? "application/octet-stream", "Content-Length": bytes.length});
    response.end(request.method === "HEAD" ? undefined : bytes);
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : error?.code === "ENOENT" || error?.code === "ENOTDIR" ? 404 : 500);
    response.end("Fixture resource unavailable");
  }
});
server.listen(port, "127.0.0.1", () => {
  console.log(`LOCAL SDK FIXTURE — not Kongregate hosted acceptance\nhttp://127.0.0.1:${port}/\nServing existing artifact: ${artifactRoot}`);
});
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => server.close(() => process.exit(0)));
