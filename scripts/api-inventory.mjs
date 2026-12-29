import { writeFile } from "node:fs/promises";
import auth from "../server/src/routes/auth.routes.js";
import cms from "../server/src/routes/cms.routes.js";
import health from "../server/src/routes/health.routes.js";
import security from "../server/src/routes/security.routes.js";
import upload from "../server/src/routes/upload.routes.js";
import media from "../server/src/routes/media.routes.js";
import enquiries from "../server/src/routes/enquiry.routes.js";
import reviews from "../server/src/routes/review.routes.js";
import careers from "../server/src/routes/careers.routes.js";
import maintenance from "../server/src/routes/maintenance.routes.js";
import { publicContactRouter, adminContactRouter } from "../server/src/routes/contact.routes.js";
import { publicVideoShowcaseRouter, adminVideoShowcaseRouter } from "../server/src/routes/videoShowcase.routes.js";

// Canonical mounts; app.js also registers unversioned aliases for most modules.
const mounts = {
  health, auth, cms, security, upload, media, enquiries, reviews, careers, maintenance,
  contact: publicContactRouter, "admin/contact": adminContactRouter,
  "video-showcase": publicVideoShowcaseRouter, "admin/video-showcase": adminVideoShowcaseRouter
};
const rows = [];
for (const [mount, router] of Object.entries(mounts)) {
  const inherited = [];
  for (const layer of router.stack) {
    if (!layer.route) {
      if (layer.name === "authenticate") inherited.push("authenticate");
      continue;
    }
    const handlers = [...inherited, ...layer.route.stack.map((item) => item.handle.name || "middleware")];
    for (const method of Object.keys(layer.route.methods)) {
      rows.push({ method: method.toUpperCase(), path: `/api/v1/${mount}${layer.route.path === "/" ? "" : layer.route.path}`, handlers });
    }
  }
}
const report = [
  "# Registered API routes",
  "",
  "Generated from Express routers. See server/src/app.js for aliases and additional direct routes. Handler names are not a substitute for authorization or contract tests. No requests are made.",
  "",
  "| Method | Canonical path | Registered handlers |",
  "| --- | --- | --- |",
  ...rows.map(({ method, path, handlers }) => `| ${method} | \`${path}\` | ${handlers.join(", ")} |`),
  ""
].join("\n");
await writeFile("docs/api-route-inventory.md", report);
console.log(`Inventoried ${rows.length} router method/path registrations.`);
