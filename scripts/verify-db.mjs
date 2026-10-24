import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("[db:verify] DATABASE_URL is required.");
  process.exit(1);
}

const requiredTables = ["users", "verification_codes", "sessions", "posts", "chat_messages"];
const requiredIndexes = [
  "users_email_key",
  "verification_codes_email_created_at_idx",
  "verification_codes_expires_at_idx",
  "sessions_token_hash_key",
  "sessions_user_id_idx",
  "sessions_expires_at_idx",
  "posts_slug_key",
  "posts_published_idx",
  "posts_type_idx",
  "posts_author_id_idx",
  "chat_messages_created_at_idx",
  "chat_messages_is_deleted_idx",
  "chat_messages_author_created_at_idx",
];

const requiredForeignKeys = [
  "sessions_user_id_fkey",
  "posts_author_id_fkey",
  "chat_messages_author_id_fkey",
];

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: Number(process.env.DATABASE_CONNECT_TIMEOUT_MS ?? 5_000),
});

function missing(required, actual) {
  const present = new Set(actual);
  return required.filter((name) => !present.has(name));
}

try {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
    const tables = await client.query(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'`,
    );
    const indexes = await client.query(
      `SELECT indexname FROM pg_indexes WHERE schemaname = current_schema()`,
    );
    const foreignKeys = await client.query(
      `SELECT constraint_name FROM information_schema.table_constraints
       WHERE constraint_schema = current_schema() AND constraint_type = 'FOREIGN KEY'`,
    );
    const trigger = await client.query(
      `SELECT 1 FROM pg_trigger
       WHERE tgname = 'posts_set_updated_at' AND NOT tgisinternal`,
    );

    const failures = {
      tables: missing(requiredTables, tables.rows.map((row) => row.table_name)),
      indexes: missing(requiredIndexes, indexes.rows.map((row) => row.indexname)),
      foreignKeys: missing(requiredForeignKeys, foreignKeys.rows.map((row) => row.constraint_name)),
      triggers: trigger.rowCount ? [] : ["posts_set_updated_at"],
    };
    const invalid = Object.values(failures).some((items) => items.length > 0);
    if (invalid) {
      console.error("[db:verify] Schema verification failed:", JSON.stringify(failures, null, 2));
      process.exitCode = 1;
    } else {
      console.info(`[db:verify] OK: ${requiredTables.length} tables, ${requiredIndexes.length} indexes, ${requiredForeignKeys.length} foreign keys, and the posts trigger are present.`);
    }
  } finally {
    client.release();
  }
} catch (error) {
  console.error("[db:verify] Connection or query failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
} finally {
  await pool.end();
}

