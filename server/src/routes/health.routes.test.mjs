import assert from "node:assert/strict";
import test from "node:test";
import { buildHealthReadiness } from "./health.routes.js";

const postgresReady = {
  postgresStatus: "connected",
  schemaStatus: "ready",
  postgresAuthEnabled: true,
  cronConfigured: true
};

test("health separates database, application, and scheduled-maintenance readiness", () => {
  assert.deepEqual(buildHealthReadiness(postgresReady), {
    status: "ok",
    services: {
      database: true,
      schema: true,
      authentication: true,
      scheduledMaintenance: true
    },
    database: { status: "ready", ready: true, connection: true, schema: true },
    application: { status: "ready", ready: true, authentication: true },
    scheduledMaintenance: { status: "ready", ready: true, requiredForTraffic: false }
  });

  for (const setting of ["postgresStatus", "schemaStatus", "postgresAuthEnabled"]) {
    const incomplete = { ...postgresReady, [setting]: setting === "postgresStatus" || setting === "schemaStatus" ? "unavailable" : false };
    const result = buildHealthReadiness(incomplete);
    assert.equal(result.application.ready, false, `${setting} must gate application readiness`);
    assert.equal(result.database.ready, setting === "postgresAuthEnabled", `${setting} must be classified correctly`);
    assert.equal(result.status, "degraded", `${setting} must degrade overall readiness`);
  }
});

test("missing scheduled-maintenance secret degrades operations without marking the app or database unavailable", () => {
  const result = buildHealthReadiness({ ...postgresReady, cronConfigured: false });

  assert.equal(result.status, "degraded");
  assert.equal(result.database.ready, true);
  assert.equal(result.application.ready, true);
  assert.deepEqual(result.scheduledMaintenance, {
    status: "not_configured",
    ready: false,
    requiredForTraffic: false
  });
});
