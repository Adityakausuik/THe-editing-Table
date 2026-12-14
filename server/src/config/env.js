import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "../../.env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().optional(),
  CLIENT_ORIGIN: z.string().url().optional(),
  DATABASE_URL: z.string().optional().default(() => (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL_UNPOOLED ||
    ""
  ).trim()),
  PREVIEW_DATABASE_URL: z.string().url().optional(),
  MIGRATION_WRITE_FREEZE: z.string().default("false").transform((value) => ["true", "1", "on", "enabled"].includes(value.trim().toLowerCase())),
  PREVIEW_POSTGRES_AUTH_ENABLED: z.string().default("true").transform((value) => ["true", "1", "on", "enabled"].includes(value.trim().toLowerCase())),
  POSTGRES_AUTH_ENABLED: z.string().default("true").transform((value) => ["true", "1", "on", "enabled"].includes(value.trim().toLowerCase())),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
  BLOB_PRIVATE_READ_WRITE_TOKEN: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(16).optional(),
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
  JWT_SECRET: z.string().min(24).default("development-only-change-this-secret"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  TWO_FACTOR_ENCRYPTION_KEY: z.string().min(32).optional(),
  ADMIN_EMAIL: z.string().email().default("admin@theeditingtable.com"),
  ADMIN_PASSWORD: z.string().min(12).optional(),
  ADMIN_SETUP_TOKEN: z.string().min(24).optional(),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional().default(""),
  GMAIL_APP_PASSWORD: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional(),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).optional().default("lax"),
  ADMIN_2FA_ENABLED: z.string().optional().transform((val) => {
    if (val === undefined || val === null || val === "") return false;
    const normalized = String(val).trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "enabled" || normalized === "on";
  })
}).superRefine((value, context) => {
  const isVercelPreview = value.VERCEL_ENV === "preview";
  const candidateDbUrl = (
    (isVercelPreview
      ? value.PREVIEW_DATABASE_URL
      : value.DATABASE_URL)
  || "").trim();
  if (isVercelPreview && !value.PREVIEW_DATABASE_URL) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["PREVIEW_DATABASE_URL"],
      message: "PREVIEW_DATABASE_URL is required in Vercel Preview; refusing to use a shared production DATABASE_URL."
    });
  }
  if (candidateDbUrl) {
    let parsedDbUrl = null;
    try {
      parsedDbUrl = new URL(candidateDbUrl);
    } catch {
      parsedDbUrl = null;
    }
    const validProtocol = parsedDbUrl && (parsedDbUrl.protocol === "postgres:" || parsedDbUrl.protocol === "postgresql:");
    if (!validProtocol || !parsedDbUrl.hostname) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message: "DATABASE_URL must be a valid postgresql:// or postgres:// URL."
      });
    }
  } else if (!isVercelPreview && value.NODE_ENV === "production") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["DATABASE_URL"],
      message: "DATABASE_URL (or PREVIEW_DATABASE_URL) is required in production."
    });
  }

  if (value.NODE_ENV === "production" && value.JWT_SECRET === "development-only-change-this-secret") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["JWT_SECRET"],
      message: "JWT_SECRET must be explicitly configured in production (default development secret is forbidden)."
    });
  }
  if (value.NODE_ENV === "production" && !value.TWO_FACTOR_ENCRYPTION_KEY) {
    console.warn("[CONFIG] TWO_FACTOR_ENCRYPTION_KEY is omitted in production; falling back to JWT_SECRET.");
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;
const databaseUrl = (
  data.VERCEL_ENV === "preview"
    ? data.PREVIEW_DATABASE_URL || ""
    : data.DATABASE_URL || ""
).trim();

export const env = {
  ...data,
  DATABASE_URL: databaseUrl,
  SMTP_PASS: (data.SMTP_PASS || data.GMAIL_APP_PASSWORD || "").replace(/\s+/g, ""),
  GMAIL_APP_PASSWORD: (data.GMAIL_APP_PASSWORD || data.SMTP_PASS || "").replace(/\s+/g, ""),
  TWO_FACTOR_ENCRYPTION_KEY: data.TWO_FACTOR_ENCRYPTION_KEY || data.JWT_SECRET,
  CLIENT_URL: data.CLIENT_URL || data.CLIENT_ORIGIN || "http://localhost:5173",
  CLIENT_ORIGIN: data.CLIENT_ORIGIN || data.CLIENT_URL || "http://localhost:5173"
};
