import assert from "node:assert/strict";
import test from "node:test";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler.js";
import { isPostgresUnavailableError, isProductionEnvironment, sendControllerError } from "./postgresErrors.js";

function createResponseRecorder() {
  return {
    statusCode: 200,
    headersSent: false,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test("isPostgresUnavailableError detects missing DATABASE_URL and Neon connection errors", () => {
  const missingErr = Object.assign(new Error("DATABASE_URL is required to connect to PostgreSQL."), {
    code: "DATABASE_URL_MISSING"
  });
  assert.equal(isPostgresUnavailableError(missingErr), true);

  const wrappedNetworkErr = Object.assign(new Error("Error connecting to database: TypeError: fetch failed"), {
    sourceError: Object.assign(new TypeError("fetch failed"), {
      cause: { code: "ENOTFOUND" }
    })
  });
  assert.equal(isPostgresUnavailableError(wrappedNetworkErr), true);

  const validationErr = Object.assign(new Error("Title is required"), { status: 400 });
  assert.equal(isPostgresUnavailableError(validationErr), false);
});

test("errorHandler returns 503 and hides stack traces when VERCEL_ENV=production", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevVercelEnv = process.env.VERCEL_ENV;
  process.env.NODE_ENV = "development";
  process.env.VERCEL_ENV = "production";
  try {
    assert.equal(isProductionEnvironment(), true);

    const req = { method: "GET", originalUrl: "/api/v1/hero-video/active", url: "/api/v1/hero-video/active", headers: {}, get: () => "" };
    const res = createResponseRecorder();
    const dbErr = Object.assign(new Error("DATABASE_URL is required to connect to PostgreSQL."), {
      code: "DATABASE_URL_MISSING"
    });
    errorHandler(dbErr, req, res, () => {});
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Database service is temporarily unavailable.");
    assert.equal(res.body.stack, undefined);

    const notFoundRes = createResponseRecorder();
    notFoundHandler(req, notFoundRes);
    assert.equal(notFoundRes.statusCode, 404);
    assert.equal(notFoundRes.body.message, "Route not found");
    assert.equal(notFoundRes.body._debug, undefined);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.VERCEL_ENV = prevVercelEnv;
  }
});

test("sendControllerError maps DB outage to 503 while preserving explicit 4xx validation errors", () => {
  const res1 = createResponseRecorder();
  sendControllerError(res1, Object.assign(new Error("ECONNREFUSED"), { code: "ECONNREFUSED" }), {
    fallbackStatus: 500,
    fallbackMessage: "Fetch failed"
  });
  assert.equal(res1.statusCode, 503);

  const res2 = createResponseRecorder();
  sendControllerError(res2, Object.assign(new Error("Invalid payload"), { status: 400 }), {
    fallbackStatus: 500,
    fallbackMessage: "Save failed"
  });
  assert.equal(res2.statusCode, 400);
  assert.equal(res2.body.message, "Invalid payload");
});
