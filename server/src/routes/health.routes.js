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
  mediaStorageReady = true,
  cronConfigured = true
} = {}) {
  const services = {
    database: postgresStatus === "connected",
    schema: schemaStatus === "ready",
    authentication: Boolean(postgresAuthEnabled),
    publicMediaStorage: Boolean(mediaStorageReady),
    privateResumeStorage: Boolean(mediaStorageReady),
    scheduledMaintenance: Boolean(cronConfigured)
  };
  return {
    status: Object.values(services).every(Boolean) ? "ok" : "degraded",
    services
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

  const mediaStorageReady = postgresStatus === "connected" && schemaStatus === "ready";

  const readiness = buildHealthReadiness({
    postgresStatus,
    schemaStatus,
    postgresAuthEnabled: isPostgresAuthEnabled(),
    mediaStorageReady,
    cronConfigured: Boolean(env.CRON_SECRET)
  });

  res.json({
    success: true,
    message: "API health retrieved successfully",
    data: {
      status: readiness.status,
      readiness: readiness.services,
      activeDatabase: {
        engine: "postgresql",
        status: postgresStatus
      },
      postgresql: {
        status: postgresStatus,
        schemaStatus,
        configured: Boolean(env.DATABASE_URL),
        readyForTraffic: readiness.status === "ok",
        neonMediaStorageConfigured: Boolean(env.DATABASE_URL)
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
