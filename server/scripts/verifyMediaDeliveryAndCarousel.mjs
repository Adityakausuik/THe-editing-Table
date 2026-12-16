import http from "node:http";
import crypto from "node:crypto";
import { createApp } from "../src/app.js";
import { getPostgresPool, closePostgresPool } from "../src/db/postgres.js";
import { getMediaMetadata, streamMediaFromNeon } from "../src/db/neonMediaStorage.js";
import { getCache, setCache, deleteCache } from "../src/config/redis.js";

async function runVerification() {
  console.log("==================================================================");
  console.log("THE EDITING TABLE – MEDIA DELIVERY VERIFICATION");
  console.log("==================================================================\n");

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`✓ Test backend server running on ${baseUrl}\n`);

  const pool = getPostgresPool();
  let testsPassed = 0;
  let testsFailed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  PASS: ${message}`);
      testsPassed++;
    } else {
      console.error(`  FAIL: ${message}`);
      testsFailed++;
    }
  }

  // -------------------------------------------------------------------------
  // TEST SUITE 1: Media Metadata Caching & Fast Retrieval
  // -------------------------------------------------------------------------
  console.log("[TEST SUITE 1] Media Metadata Caching & Streaming Performance");
  const testMediaId = "test_media_" + Date.now();
  const testFilename = "sample_footage_" + Date.now() + ".mp4";
  const testPath = "hero/" + testFilename;
  const testUrl = "/uploads/" + testPath;
  const testChecksum = crypto.randomBytes(32).toString("hex");
  const testFileSize = 4 * 1024 * 1024; // 4MB

  // Insert mock video record into Neon PostgreSQL
  await pool.query(
    `INSERT INTO "media" (
      "_id", "filename", "original_name", "mime_type", "size", 
      "url", "path", "category", "checksum", "upload_status", 
      "total_chunks", "is_video"
    ) VALUES ($1, $2, $2, 'video/mp4', $3, $4, $5, 'hero', $6, 'completed', 2, TRUE)`,
    [testMediaId, testFilename, testFileSize, testUrl, testPath, testChecksum]
  );

  // Insert 2 mock chunks (2MB each)
  const chunkData1 = Buffer.alloc(2 * 1024 * 1024, 0x11);
  const chunkData2 = Buffer.alloc(2 * 1024 * 1024, 0x22);
  const hash1 = crypto.createHash("sha256").update(chunkData1).digest("hex");
  const hash2 = crypto.createHash("sha256").update(chunkData2).digest("hex");

  await pool.query(
    `INSERT INTO "media_chunks" ("media_id", "chunk_index", "chunk_size", "offset_start", "offset_end", "data", "sha256")
     VALUES ($1, 0, $2, 0, $3, $4, $5),
            ($1, 1, $6, $7, $8, $9, $10)`,
    [
      testMediaId, chunkData1.length, chunkData1.length - 1, chunkData1, hash1,
      chunkData2.length, chunkData1.length, testFileSize - 1, chunkData2, hash2
    ]
  );

  // Sub-test 1.1: First metadata lookup (DB fetch + cache warm)
  const meta1 = await getMediaMetadata(testPath);
  assert(meta1 !== null && meta1._id === testMediaId, "Metadata fetched successfully from Neon PostgreSQL");

  // Sub-test 1.2: Second metadata lookup (Cached)
  const tStart = performance.now();
  const meta2 = await getMediaMetadata(testPath);
  const tLookup = performance.now() - tStart;
  assert(meta2 !== null && meta2.checksum === testChecksum, "Cached metadata matches original record");
  assert(tLookup < 5, `Metadata cached retrieval took ${tLookup.toFixed(3)}ms (< 5ms threshold)`);

  // Sub-test 1.3: HTTP 206 Partial Content Range streaming
  const rangeRes = await fetch(`${baseUrl}/uploads/${testPath}`, {
    headers: { Range: "bytes=0-1048575" } // First 1MB
  });
  assert(rangeRes.status === 206, "HTTP 206 Partial Content returned for video range request");
  assert(rangeRes.headers.get("Accept-Ranges") === "bytes", "Accept-Ranges: bytes header present");
  assert(rangeRes.headers.get("Content-Range") === `bytes 0-1048575/${testFileSize}`, "Content-Range header correct");
  assert(rangeRes.headers.get("Content-Length") === "1048576", "Content-Length matches range length (1MB)");
  assert(rangeRes.headers.get("Cache-Control")?.includes("immutable"), "Cache-Control is public, immutable for video stream");

  const streamedBuffer = Buffer.from(await rangeRes.arrayBuffer());
  assert(streamedBuffer.length === 1048576, "Streamed binary chunk byte length is exactly 1MB");

  // Cleanup test media & chunks
  await pool.query(`DELETE FROM "media_chunks" WHERE "media_id" = $1`, [testMediaId]);
  await pool.query(`DELETE FROM "media" WHERE "_id" = $1`, [testMediaId]);
  await deleteCache(`media:meta:${testPath}`);
  await deleteCache(`media:meta:${testMediaId}`);

  // -------------------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------------------
  console.log("\n==================================================================");
  console.log(`VERIFICATION SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log("==================================================================");

  await new Promise((resolve) => server.close(resolve));
  await closePostgresPool();

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error("Verification error:", err);
  process.exit(1);
});
