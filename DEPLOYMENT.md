# lowkeynerd — Runflare production launch
#ssss
This deployment uses the repository `Dockerfile`, Next.js standalone output, and an external PostgreSQL 14+ database. Database migrations are deliberately manual.

## 1. Prepare and migrate PostgreSQL

1. Create a database and a least-privilege application user that can connect over TLS.
2. Take a backup before changing an existing database.
3. For a new database, run the consolidated script once. It is transactional and safe to rerun:

   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
     -f prisma/manual-migrations/consolidated_schema.sql
   ```

   For a database already migrated through an earlier phase, run only the numbered scripts it is missing (`001_auth.sql`, `002_posts.sql`, then `003_chat.sql`). Do not run both paths as a deployment habit.

4. Verify connectivity and every required table, index, foreign key, and trigger:

   ```sh
   DATABASE_URL="postgresql://..." npm run db:verify
   ```

The consolidated script will not destructively reshape a partially incompatible table. If verification reports drift, inspect and correct that object before deploying.

## 2. Validate and push the repository

Run the same gates used for this release:

```sh
npm ci
npm run typecheck
npm run lint
npm run build
docker build -t lowkeynerd:release .
```

Push the tested commit to the GitHub or GitLab repository connected to Runflare. Protect the production branch and deploy immutable commits rather than a mutable local tree.

## 3. Create the Runflare Docker web service

1. In Runflare, create or select a project, then add a Docker web service from the repository.
2. Use the root `Dockerfile` and repository root as the build context. No custom start command is required.
3. Let Runflare inject `PORT`; the image defaults to `3000` and listens on `0.0.0.0`.
4. Configure the liveness path as `/api/health?mode=live`. Use `/api/health` for readiness because it also checks PostgreSQL.
5. Enable rolling/zero-downtime releases and at least two replicas if the selected Runflare plan exposes those controls. SSE clients reconnect automatically and recover messages through the database cursor endpoint.

Runflare documents Dockerfile-based services, GitHub/GitLab integration, logs, events, and rollback/deploy-without-downtime features. Dashboard labels can change, so use the equivalent current service controls.

## 4. Set production environment variables

Copy every applicable value from `.env.production.example` into the Runflare dashboard. Never upload an actual `.env.production` file or bake credentials into the image.

Required values:

- `DATABASE_URL`, `DATABASE_POOL_MAX`, and `DATABASE_CONNECT_TIMEOUT_MS`
- `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, and `ADMIN_EMAILS`
- `EMAIL_PROVIDER`, `EMAIL_FROM`, plus either `RESEND_API_KEY` or all SMTP variables
- `OTP_TTL_MINUTES`, `OTP_REQUEST_LIMIT`, `OTP_REQUEST_WINDOW_MINUTES`, `SESSION_TTL_DAYS`, and `CHAT_RATE_LIMIT_MS`
- `ALLOWED_ORIGINS` only when another trusted browser origin must submit state-changing requests

`ALLOWED_ORIGINS` extends CSRF origin validation; it does not make the API publicly cross-origin. Keep it empty unless needed. Set the pool conservatively: `replica count × DATABASE_POOL_MAX` must leave headroom below PostgreSQL's connection limit.

## 5. Deploy and verify

After Runflare reports a healthy rollout:

1. Request `/api/health?mode=live`; expect HTTP 200 with `check: "liveness"`.
2. Request `/api/health`; expect HTTP 200 with `database.status: "connected"`. It returns 503 when PostgreSQL is unavailable and never includes connection details.
3. Log in with an address already present in `ADMIN_EMAILS`. The role is assigned when the user is first created; changing the environment variable does not promote an existing account.
4. Open `/admin`, create a draft test post, preview it, publish it, and verify it appears publicly.
5. Open `/chat` in two browser sessions, send messages, confirm live delivery and cursor recovery after a refresh, then soft-delete one as an admin.
6. Review application logs for email delivery, database, origin, or shutdown errors.

To promote an existing account deliberately, run this against PostgreSQL and substitute the exact email:

```sql
UPDATE "users" SET "role" = 'admin' WHERE "email" = 'you@example.com';
```

## Operations and rollback

- The image runs as the unprivileged `nextjs` user. `dumb-init` forwards `SIGTERM`/`SIGINT`; the application closes SSE streams and the Prisma pool before exit.
- The Docker health check uses liveness so a temporary database outage does not create a container restart loop. Route traffic only when the readiness endpoint is healthy.
- Watch memory, CPU, PostgreSQL connections, error rate, email delivery failures, and readiness latency. Scale the database pool and replica count together.
- Numbered SQL changes remain manual. Back up first, apply additive migrations before the compatible application release, then run `npm run db:verify`.
- For application regressions, roll back to the previous known-good image/commit in Runflare. These migrations are additive; do not attempt an emergency destructive schema rollback. Restore from the pre-migration backup only after assessing data loss and compatibility.
