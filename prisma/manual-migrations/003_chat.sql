-- lowkeynerd Phase 4 chat schema (PostgreSQL 14+)
-- Execute this entire script manually after 001_auth.sql and 002_posts.sql.

BEGIN;

CREATE TABLE "chat_messages" (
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

CREATE INDEX "chat_messages_created_at_idx"
  ON "chat_messages" ("created_at" DESC);
CREATE INDEX "chat_messages_is_deleted_idx"
  ON "chat_messages" ("is_deleted");
CREATE INDEX "chat_messages_author_created_at_idx"
  ON "chat_messages" ("author_id", "created_at" DESC);

COMMIT;
