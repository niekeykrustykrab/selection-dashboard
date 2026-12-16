import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./dist/", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function headers(file) {
  const ext = extname(file);
  const cache = ext === ".html" || ext === ".json" ? "no-cache" : "public, max-age=3600";
  return {
    "Content-Type": types[ext] || "application/octet-stream",
    "Content-Security-Policy": "frame-ancestors *",
    "Cache-Control": cache,
  };
}

function resolvePath(urlPath) {
  let pathname = decodeURIComponent(urlPath.split("?")[0]);
  if (pathname.endsWith("/")) pathname += "index.html";
  const file = normalize(join(root, pathname));
  const rootPrefix = root.endsWith(sep) ? root : root + sep;
  if (file !== root.slice(0, -1) && !file.startsWith(rootPrefix)) return null;
  return file;
}

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "0.0.0.0";

createServer(async (req, res) => {
  try {
    const file = resolvePath(req.url || "/");
    if (!file) {
      res.writeHead(403, { "Content-Security-Policy": "frame-ancestors *" });
      res.end("forbidden");
      return;
    }
    let target = file;
    try {
      const info = await stat(target);
      if (info.isDirectory()) target = join(target, "index.html");
      const data = await readFile(target);
      res.writeHead(200, headers(target));
      res.end(data);
    } catch {
      const fallback = join(root, "index.html");
      const data = await readFile(fallback);
      res.writeHead(200, headers(fallback));
      res.end(data);
    }
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8", "Content-Security-Policy": "frame-ancestors *" });
    res.end(err instanceof Error ? err.message : "error");
  }
}).listen(port, host, () => {
  console.log("listening on http://" + host + ":" + port);
});
