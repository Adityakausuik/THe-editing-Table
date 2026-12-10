import { isPostgresUnavailableError, isProductionEnvironment } from "../utils/postgresErrors.js";

export function notFoundHandler(req, res) {
  const isProduction = isProductionEnvironment();
  res.status(404).json({
    success: false,
    message: isProduction ? "Route not found" : `Route not found: ${req.method} ${req.originalUrl}`,
    data: null,
    ...(isProduction
      ? {}
      : {
          _debug: {
            url: req.url,
            originalUrl: req.originalUrl,
            xMatchedPath: req.headers["x-matched-path"] || null,
            xVercelOriginalPath: req.headers["x-vercel-original-path"] || null
          }
        })
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const dbUnavailable = isPostgresUnavailableError(error);
  let statusCode = dbUnavailable ? 503 : Number(error.statusCode || error.status || 500);
  if (error.name === "MulterError") {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  } else if (statusCode === 500 && /unsupported file type|unsupported resume format|invalid resume file type/i.test(String(error.message || ""))) {
    statusCode = 415;
  }
  if (error.name === "ValidationError" || error.name === "CastError") statusCode = 400;
  const isProduction = isProductionEnvironment();
  const rawMessage = dbUnavailable && isProduction
    ? "Database service is temporarily unavailable."
    : (error.message || "Internal server error");

  if (statusCode >= 500) {
    console.error({
      level: "error",
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: error.message || "Internal server error",
      requestId: req.get("x-vercel-id") || req.get("x-request-id") || undefined
    });
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && !dbUnavailable && isProduction ? "Internal server error" : rawMessage,
    data: null,
    ...(isProduction ? {} : { stack: error.stack })
  });
}
