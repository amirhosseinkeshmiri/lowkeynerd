-- lowkeynerd Phase 2 posts schema (PostgreSQL 14+)
-- Execute this entire script manually after 001_auth.sql.

BEGIN;

CREATE TYPE "PostType" AS ENUM ('post', 'project', 'resume');

CREATE TABLE "posts" (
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

CREATE UNIQUE INDEX "posts_slug_key" ON "posts" ("slug");
CREATE INDEX "posts_published_idx" ON "posts" ("published");
CREATE INDEX "posts_type_idx" ON "posts" ("type");
CREATE INDEX "posts_author_id_idx" ON "posts" ("author_id");

CREATE FUNCTION "lowkeynerd_set_post_updated_at"()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updated_at" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "posts_set_updated_at"
BEFORE UPDATE ON "posts"
FOR EACH ROW
EXECUTE FUNCTION "lowkeynerd_set_post_updated_at"();

COMMIT;
