/* global fetch, FormData, Blob */
import assert from "node:assert/strict";
import test from "node:test";

process.env.NODE_ENV = "test";

const [
  { createApp },
  UserMod,
  { collectPostgresAuthUserChanges },
  { saveHeroAsset },
  { sanitizeStudio },
  { validateEnquiryInput },
  { extractYouTubeId, isValidYouTubeUrl },
  { requireMinimumRole },
  { getMediaMetadata }
] = await Promise.all([
  import("../app.js"),
  import("../models/User.model.js"),
  import("../db/authRepository.js"),
  import("../middleware/heroVideoUpload.js"),
  import("../utils/sanitizeStudio.js"),
  import("../validators/enquiry.validator.js"),
  import("../utils/youtubeUtils.js"),
  import("../middleware/rbac.js"),
  import("../db/neonMediaStorage.js")
]);

const User = UserMod.default;

test("modelSchema proxy consumes nested 2FA recovery codes and marks path modified", () => {
  const doc = User.hydrate({
    _id: "507f1f77bcf86cd799439011",
    name: "Admin",
    email: "admin@example.com",
    passwordHash: "hash",
    role: "admin",
    twoFactor: {
      enabled: true,
      method: "totp",
      recoveryCodeHashes: ["hash-a", "hash-b", "hash-c"]
    }
  });

  const removed = doc.twoFactor.recoveryCodeHashes.splice(1, 1);
  assert.deepEqual(removed, ["hash-b"]);
  assert.deepEqual(Array.from(doc.twoFactor.recoveryCodeHashes), ["hash-a", "hash-c"]);
  assert.ok(doc.modifiedPaths().includes("twoFactor.recoveryCodeHashes"));

  const changes = collectPostgresAuthUserChanges(doc);
  assert.deepEqual(changes.twoFactor?.recoveryCodeHashes, ["hash-a", "hash-c"]);
});

test("heroVideoUpload saveHeroAsset validates video/image signatures without ReferenceError", async () => {
  await assert.rejects(
    saveHeroAsset({
      originalname: "spoof.mp4",
      mimetype: "video/mp4",
      buffer: Buffer.from("NOT_A_VALID_MP4_HEADER_BYTES_1234"),
      size: 33
    }, "desktop"),
    (err) => err.status === 400 && /missing (ftyp|media) box/i.test(err.message)
  );

  const validMp4 = Buffer.alloc(32);
  validMp4.write("....ftypisom....", 0, "latin1");
  await assert.rejects(
    saveHeroAsset({
      originalname: "wrong.mp4",
      mimetype: "video/mp4",
      buffer: validMp4,
      size: validMp4.length
    }, "poster"),
    (err) => err.status === 400 && /Poster fallback asset must be an image/i.test(err.message)
  );
});

test("sanitizeStudio preserves slugs, routes, tokens and filenames while normalizing copy", () => {
  const input = {
    slug: "studio-editorial-cut",
    url: "/uploads/studio/reel.mp4",
    path: "studio/reel.mp4",
    title: "Luxury Studio Retouching",
    email: "hello@studio.test"
  };
  const output = sanitizeStudio(input);
  assert.equal(output.slug, "studio-editorial-cut");
  assert.equal(output.url, "/uploads/studio/reel.mp4");
  assert.equal(output.path, "studio/reel.mp4");
  assert.equal(output.email, "hello@studio.test");
  assert.equal(output.title, "Luxury Creative Retouching");
});

test("enquiry validator rejects javascript: and non-http(s) URLs", () => {
  const res = validateEnquiryInput({
    name: "Jane Client",
    email: "jane@example.com",
    service: "Color Grading",
    description: "Looking for 35mm film emulation pass for campaign.",
    referenceUrl: "javascript:alert(1)"
  });
  assert.equal(res.isValid, false);
  assert.ok(res.errors.referenceUrl);

  const ok = validateEnquiryInput({
    name: "Jane Client",
    email: "jane@example.com",
    service: "Color Grading",
    description: "Looking for 35mm film emulation pass for campaign.",
    referenceUrl: "https://vimeo.com/123456"
  });
  assert.equal(ok.isValid, true);
});

test("youtubeUtils enforces authentic YouTube hostnames", () => {
  assert.equal(isValidYouTubeUrl("https://evil.example/?v=dQw4w9WgXcQ"), false);
  assert.equal(isValidYouTubeUrl("https://evil.example/youtube.com/embed/dQw4w9WgXcQ"), false);
  assert.equal(extractYouTubeId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("RBAC requireMinimumRole blocks client/user accounts below editor", () => {
  const middleware = requireMinimumRole("editor");
  const mockRes = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  let nextCalled = false;

  middleware({ user: { role: "client" } }, mockRes, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(mockRes.statusCode, 403);

  middleware({ user: { role: "editor" } }, mockRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test("getMediaMetadata hides private resume paths unless explicitly authorized", async () => {
  assert.equal(await getMediaMetadata("resumes/secret-cv.pdf"), null);
  assert.equal(await getMediaMetadata("./resumes/secret-cv.pdf"), null);
  assert.equal(await getMediaMetadata("/uploads/resumes/secret-cv.pdf"), null);
});

test("HTTP security boundaries: /uploads resumes blocked, GET logout CSRF blocked, /health omits PII, /reviews/upload rejects spoofed SVG", async () => {
  const server = createApp().listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    for (const resumePath of [
      "/uploads/resumes/test.pdf",
      "/uploads/./resumes/test.pdf",
      "/api/uploads/resumes/test.pdf"
    ]) {
      const r = await fetch(`${base}${resumePath}`);
      assert.equal(r.status, 404, `${resumePath} must never be served publicly`);
    }

    const logoutGet = await fetch(`${base}/api/v1/auth/logout`, { method: "GET" });
    assert.notEqual(logoutGet.status, 200);

    const logoutPost = await fetch(`${base}/api/v1/auth/logout`, { method: "POST" });
    assert.equal(logoutPost.status, 401);

    const health = await fetch(`${base}/health`);
    const healthJson = await health.json();
    assert.equal(healthJson.data?.adminUser, undefined);
    assert.equal(healthJson.data?.securityPolicy, undefined);
    assert.equal(healthJson.data?.diagnostics?.dbHost, undefined);
    assert.equal(healthJson.data?.postgresql?.error, undefined);

    const form = new FormData();
    form.append("file", new Blob(["<svg onload=alert(1)></svg>"], { type: "image/svg+xml" }), "xss.svg");
    const uploadRes = await fetch(`${base}/api/v1/reviews/upload`, { method: "POST", body: form });
    assert.ok(uploadRes.status === 400 || uploadRes.status === 415, `Spoofed review SVG must be rejected (got ${uploadRes.status})`);
  } finally {
    await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  }
});
