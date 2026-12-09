import { env } from "./env.js";

export function isPostgresSelected() {
  return true;
}

export function isPostgresAuthEnabled(config = env) {
  if (process.env.POSTGRES_AUTH_ENABLED === "false" || config.POSTGRES_AUTH_ENABLED === false) return false;
  return true;
}
