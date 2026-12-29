import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = "client/dist";
const assets = await readdir(join(root, "assets"));
const limits = {
  entry: 35 * 1024,
  initialJs: 180 * 1024,
  initialCss: 65 * 1024,
  mobileVideos: 1800 * 1024
};
const entry = assets.find((name) => /^index-.*\.js$/.test(name));
if (!entry) throw new Error("Build the client before checking its budget.");
const entryBytes = gzipSync(await readFile(join(root, "assets", entry))).length;
const manifest = JSON.parse(await readFile(join(root, ".vite", "manifest.json"), "utf8"));
const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
if (!entryKey) throw new Error("No entry found in Vite manifest.");
const visited = new Set();
const files = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Missing manifest chunk: ${key}`);
  files.add(chunk.file);
  for (const css of chunk.css || []) files.add(css);
  for (const imported of chunk.imports || []) visit(imported);
}
visit(entryKey);
let initialJs = 0;
let initialCss = 0;
for (const file of files) {
  const bytes = gzipSync(await readFile(join(root, file))).length;
  if (file.endsWith(".js")) initialJs += bytes;
  if (file.endsWith(".css")) initialCss += bytes;
}
const videos = await Promise.all([1, 2].map((n) =>
  stat(join(root, "hero-section-video", `hero-video-${n}-mobile.mp4`))
));
const mobileBytes = videos.reduce((sum, file) => sum + file.size, 0);
console.log(JSON.stringify({ entryGzipBytes: entryBytes, initialJsGzipBytes: initialJs, initialCssGzipBytes: initialCss, mobileVideoBytes: mobileBytes, limits }));
if (entryBytes > limits.entry || initialJs > limits.initialJs || initialCss > limits.initialCss || mobileBytes > limits.mobileVideos) {
  console.error("Performance budget exceeded");
  process.exitCode = 1;
}
