const DB_UNAVAILABLE_CODES = new Set([
  "DATABASE_URL_MISSING",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "ECONNRESET",
  "EPIPE",
  "57P01",
  "57P02",
  "57P03",
  "28P01",
  "28000",
  "08000",
  "08001",
  "08003",
  "08004",
  "08006",
  "08007"
]);

const DB_UNAVAILABLE_MESSAGE_RE =
  /DATABASE_URL is required|Error connecting to database|fetch failed|connection terminated|timeout expired|the database system is starting up|Connection terminated unexpectedly|password authentication failed for user/i;

/** Returns true when running in a production deployment runtime. */
export function isProductionEnvironment() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}

/** Detects missing DB config or transient PostgreSQL/Neon connectivity errors. */
export function isPostgresUnavailableError(error) {
  if (!error) return false;
  const candidates = [error, error.sourceError, error.cause].filter(Boolean);
  for (const candidate of candidates) {
    if (candidate.code && DB_UNAVAILABLE_CODES.has(String(candidate.code))) {
      return true;
    }
    if (DB_UNAVAILABLE_MESSAGE_RE.test(String(candidate.message || ""))) {
      return true;
    }
  }
  return false;
}

/**
 * Maps caught controller errors to safe HTTP status codes and responses,
 * failing closed with 503 when Neon/PostgreSQL is unavailable.
 */
export function sendControllerError(res, error, { fallbackStatus = 500, fallbackMessage = "Request failed" } = {}) {
  if (isPostgresUnavailableError(error)) {
    return res.status(503).json({
      success: false,
      message: "Database service is temporarily unavailable.",
      data: null
    });
  }

  const explicitStatus = Number(error?.statusCode || error?.status);
  const status = Number.isInteger(explicitStatus) && explicitStatus >= 400 && explicitStatus < 600
    ? explicitStatus
    : fallbackStatus;
  const isProduction = isProductionEnvironment();
  const safeMessage = status >= 500 && isProduction
    ? fallbackMessage
    : (error?.message || fallbackMessage);

  return res.status(status).json({
    success: false,
    message: safeMessage,
    data: null
  });
}
