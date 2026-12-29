import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = "client/dist";
const assets = await readdir(join(root, "assets"));
const limits = { entry: 35 * 1024, mobileVideos: 1800 * 1024 };
const entry = assets.find((name) => /^index-.*\.js$/.test(name));
if (!entry) throw new Error("Build the client before checking its budget.");
const entryBytes = gzipSync(await readFile(join(root, "assets", entry))).length;
const videos = await Promise.all([1, 2].map((n) =>
  stat(join(root, "hero-section-video", `hero-video-${n}-mobile.mp4`))
));
const mobileBytes = videos.reduce((sum, file) => sum + file.size, 0);
console.log(JSON.stringify({ entryGzipBytes: entryBytes, mobileVideoBytes: mobileBytes, limits }));
if (entryBytes > limits.entry || mobileBytes > limits.mobileVideos) {
  console.error("Performance budget exceeded");
  process.exitCode = 1;
}
