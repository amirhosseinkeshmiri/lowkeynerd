-- lowkeynerd Phase 1 auth schema (PostgreSQL 14+)
-- Execute this entire script manually. Prisma migrations are intentionally not used.

BEGIN;

CREATE TYPE "Role" AS ENUM ('admin', 'user');

CREATE TABLE "users" (
  "id" VARCHAR(30) PRIMARY KEY,
  "email" VARCHAR(320) NOT NULL UNIQUE,
  "role" "Role" NOT NULL DEFAULT 'user',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "verification_codes" (
  "id" VARCHAR(30) PRIMARY KEY,
  "email" VARCHAR(320) NOT NULL,
  "code" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used" BOOLEAN NOT NULL DEFAULT FALSE,
  "attempts" INTEGER NOT NULL DEFAULT 0 CHECK ("attempts" >= 0),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "verification_codes_email_created_at_idx"
  ON "verification_codes" ("email", "created_at" DESC);
CREATE INDEX "verification_codes_expires_at_idx"
  ON "verification_codes" ("expires_at");

CREATE TABLE "sessions" (
  "id" VARCHAR(30) PRIMARY KEY,
  "token_hash" VARCHAR(64) NOT NULL UNIQUE,
  "user_id" VARCHAR(30) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "sessions_user_id_idx" ON "sessions" ("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions" ("expires_at");

COMMIT;

-- Optional periodic cleanup:
-- DELETE FROM "verification_codes" WHERE "expires_at" < NOW() - INTERVAL '1 day';
-- DELETE FROM "sessions" WHERE "expires_at" < NOW();
