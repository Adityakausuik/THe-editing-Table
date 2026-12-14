import test from "node:test";
import assert from "node:assert/strict";
import { getApiConfigurationError } from "./apiConfiguration.js";

test("production API configuration is unchanged", () => {
  assert.equal(getApiConfigurationError({ vercelEnv: "production" }), "");
});

test("Preview without an isolated backend fails closed", () => {
  assert.match(
    getApiConfigurationError({ vercelEnv: "preview", previewApiUrl: "" }),
    /not configured/i
  );
});

test("Preview rejects the production backend even when explicitly configured", () => {
  assert.match(
    getApiConfigurationError({
      vercelEnv: "preview",
      previewApiUrl: "https://t-he-editing-table-server.vercel.app/api"
    }),
    /must not point to the Production backend/i
  );
});

test("Preview rejects an API URL equal to its production setting", () => {
  const productionApiUrl = "https://api.example.com/api";
  assert.match(
    getApiConfigurationError({
      vercelEnv: "preview",
      previewApiUrl: "https://api.example.com/api/",
      productionApiUrl
    }),
    /must not point to the Production backend/i
  );
});

test("Preview accepts a distinct configured backend", () => {
  assert.equal(
    getApiConfigurationError({
      vercelEnv: "preview",
      previewApiUrl: "https://t-he-editing-table-server-git-codex-preview-aditya-e619.vercel.app/api",
      productionApiUrl: "https://t-he-editing-table-server.vercel.app/api"
    }),
    ""
  );
});
