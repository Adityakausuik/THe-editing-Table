import { Router } from "express";
import { env } from "../config/env.js";
import { checkPostgresConnection, inspectPostgresSchema } from "../db/postgres.js";
import { isPostgresAuthEnabled } from "../config/databaseMode.js";
import { checkRedisHealth } from "../config/redis.js";

const router = Router();

export function buildHealthReadiness({
  postgresStatus = "connected",
  schemaStatus = "ready",
  postgresAuthEnabled = true,
  cronConfigured = true
} = {}) {
  const services = {
    database: postgresStatus === "connected",
    schema: schemaStatus === "ready",
    authentication: Boolean(postgresAuthEnabled),
    scheduledMaintenance: Boolean(cronConfigured)
  };
  const databaseReady = services.database && services.schema;
  const applicationReady = databaseReady && services.authentication;
  const maintenanceReady = services.scheduledMaintenance;

  return {
    status: applicationReady && maintenanceReady ? "ok" : "degraded",
    services,
    database: {
      status: databaseReady ? "ready" : "unavailable",
      ready: databaseReady,
      connection: services.database,
      schema: services.schema
    },
    application: {
      status: applicationReady ? "ready" : "unavailable",
      ready: applicationReady,
      authentication: services.authentication
    },
    scheduledMaintenance: {
      status: maintenanceReady ? "ready" : "not_configured",
      ready: maintenanceReady,
      requiredForTraffic: false
    }
  };
}

router.get("/", async (req, res) => {
  let postgresStatus = env.DATABASE_URL ? "unavailable" : "not_configured";
  let schemaStatus = "unavailable";

  if (env.DATABASE_URL) {
    try {
      postgresStatus = (await checkPostgresConnection()) ? "connected" : "unavailable";
      if (postgresStatus === "connected") {
        const schema = await inspectPostgresSchema();
        schemaStatus = schema.status;
      }
    } catch (error) {
      postgresStatus = error.code === "DATABASE_URL_MISSING" ? "not_configured" : "unavailable";
    }
  }

  const readiness = buildHealthReadiness({
    postgresStatus,
    schemaStatus,
    postgresAuthEnabled: isPostgresAuthEnabled(),
    cronConfigured: Boolean(env.CRON_SECRET)
  });

  res.json({
    success: true,
    message: "API health retrieved successfully",
    data: {
      status: readiness.status,
      readiness: readiness.services,
      databaseReadiness: readiness.database,
      applicationReadiness: readiness.application,
      scheduledMaintenanceReadiness: readiness.scheduledMaintenance,
      mediaStorageReadiness: { status: "not_checked", ready: null },
      activeDatabase: {
        engine: "postgresql",
        status: postgresStatus
      },
      postgresql: {
        status: postgresStatus,
        schemaStatus,
        configured: Boolean(env.DATABASE_URL),
        readyForTraffic: readiness.application.ready
      },
      redis: await checkRedisHealth(),
      timestamp: new Date().toISOString()
    }
  });
});

router.get("/redis", async (req, res) => {
  const health = await checkRedisHealth();
  res.json({
    success: true,
    message: "Redis cache health status",
    data: health
  });
});

export default router;
