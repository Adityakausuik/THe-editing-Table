import test from "node:test";
import assert from "node:assert/strict";
import { isPostgresUnavailableError, sendControllerError } from "./postgresErrors.js";

test("database authentication failures are reported without exposing account details", () => {
  const error = Object.assign(new Error("password authentication failed for user 'owner'"), { code: "28P01" });
  assert.equal(isPostgresUnavailableError(error), true);
  assert.equal(isPostgresUnavailableError(new Error(error.message)), true);
  const response = {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; }
  };
  sendControllerError(response, error);
  assert.equal(response.code, 503);
  assert.equal(response.body.message, "Database service is temporarily unavailable.");
});
