-- lowkeynerd consolidated schema (PostgreSQL 14+)
-- Safe to run repeatedly. Use this for a fresh database instead of 001/002/003.

BEGIN;

DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('admin', 'user');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PostType" AS ENUM ('post', 'project', 'resume');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "users" (
  "id" VARCHAR(30) PRIMARY KEY,
  "email" VARCHAR(320) NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'user',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users" ("email");

CREATE TABLE IF NOT EXISTS "verification_codes" (
  "id" VARCHAR(30) PRIMARY KEY,
  "email" VARCHAR(320) NOT NULL,
  "code" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used" BOOLEAN NOT NULL DEFAULT FALSE,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "verification_codes_attempts_check" CHECK ("attempts" >= 0)
);
CREATE INDEX IF NOT EXISTS "verification_codes_email_created_at_idx"
  ON "verification_codes" ("email", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "verification_codes_expires_at_idx"
  ON "verification_codes" ("expires_at");

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" VARCHAR(30) PRIMARY KEY,
  "token_hash" VARCHAR(64) NOT NULL,
  "user_id" VARCHAR(30) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_key" ON "sessions" ("token_hash");
CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id");
CREATE INDEX IF NOT EXISTS "sessions_expires_at_idx" ON "sessions" ("expires_at");

CREATE TABLE IF NOT EXISTS "posts" (
  "id" VARCHAR(30) PRIMARY KEY,
  "title" VARCHAR(200) NOT NULL,
  "slug" VARCHAR(200) NOT NULL,
  "summary" VARCHAR(500),
  "content" TEXT NOT NULL,
  "type" "PostType" NOT NULL DEFAULT 'post',
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "published" BOOLEAN NOT NULL DEFAULT FALSE,
  "pinned" BOOLEAN NOT NULL DEFAULT FALSE,
  "author_id" VARCHAR(30) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "posts_author_id_fkey"
    FOREIGN KEY ("author_id") REFERENCES "users" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "posts_slug_key" ON "posts" ("slug");
CREATE INDEX IF NOT EXISTS "posts_published_idx" ON "posts" ("published");
CREATE INDEX IF NOT EXISTS "posts_type_idx" ON "posts" ("type");
CREATE INDEX IF NOT EXISTS "posts_author_id_idx" ON "posts" ("author_id");

CREATE OR REPLACE FUNCTION "lowkeynerd_set_post_updated_at"()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updated_at" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'posts_set_updated_at' AND tgrelid = 'posts'::regclass
  ) THEN
    CREATE TRIGGER "posts_set_updated_at"
    BEFORE UPDATE ON "posts"
    FOR EACH ROW
    EXECUTE FUNCTION "lowkeynerd_set_post_updated_at"();
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "chat_messages" (
  "id" VARCHAR(30) PRIMARY KEY,
  "content" VARCHAR(500) NOT NULL,
  "author_id" VARCHAR(30) NOT NULL,
  "is_deleted" BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_messages_content_length_check"
    CHECK (char_length("content") BETWEEN 1 AND 500),
  CONSTRAINT "chat_messages_author_id_fkey"
    FOREIGN KEY ("author_id") REFERENCES "users" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "chat_messages_created_at_idx"
  ON "chat_messages" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "chat_messages_is_deleted_idx"
  ON "chat_messages" ("is_deleted");
CREATE INDEX IF NOT EXISTS "chat_messages_author_created_at_idx"
  ON "chat_messages" ("author_id", "created_at" DESC);

COMMIT;

