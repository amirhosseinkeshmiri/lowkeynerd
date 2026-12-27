import "server-only";

function integer(name: string, fallback: number) {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer.`);
  return value;
}

function boolean(name: string, fallback: boolean) {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  if (raw === "true") return true;
  if (raw === "false") return false;
  throw new Error(`${name} must be either true or false.`);
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim() || "http://localhost:3000";

function origin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    throw new Error(`Invalid origin URL: ${value}`);
  }
}

export const env = {
  appUrl,
  allowedOrigins: new Set(
    [appUrl, ...(process.env.ALLOWED_ORIGINS ?? "").split(",")]
      .map((value) => value.trim())
      .filter(Boolean)
      .map(origin),
  ),
  sessionSecret: process.env.SESSION_SECRET ?? "",
  emailProvider: process.env.EMAIL_PROVIDER ?? "console",
  emailFrom: process.env.EMAIL_FROM ?? "lowkeynerd <auth@example.com>",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  smtpHost: process.env.SMTP_HOST ?? "",
  smtpPort: integer("SMTP_PORT", 587),
  smtpSecure: boolean("SMTP_SECURE", false),
  smtpUser: process.env.SMTP_USER ?? "",
  smtpPass: process.env.SMTP_PASS ?? "",
  adminEmails: new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  ),
  otpTtlMinutes: integer("OTP_TTL_MINUTES", 10),
  otpRequestLimit: integer("OTP_REQUEST_LIMIT", 5),
  otpRequestWindowMinutes: integer("OTP_REQUEST_WINDOW_MINUTES", 10),
  sessionTtlDays: integer("SESSION_TTL_DAYS", 30),
  chatRateLimitMs: integer("CHAT_RATE_LIMIT_MS", 2_000),
  databasePoolMax: integer("DATABASE_POOL_MAX", 10),
  databaseConnectTimeoutMs: integer("DATABASE_CONNECT_TIMEOUT_MS", 5_000),
};

export function requireSessionSecret() {
  if (env.sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  return env.sessionSecret;
}
