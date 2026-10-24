# lowkeynerd

An ultra-minimal Next.js portfolio/blog foundation with passwordless OTP authentication, PostgreSQL, Prisma, and a standalone Docker image.

## Local setup

Requirements: Node.js 20.9+ and PostgreSQL 14+.

1. Copy `.env.example` to `.env.local` and set `DATABASE_URL` and a random `SESSION_SECRET` of at least 32 characters.
2. Run the complete SQL scripts in order in your database management tool:
   - `prisma/manual-migrations/001_auth.sql`
   - `prisma/manual-migrations/002_posts.sql`
   - `prisma/manual-migrations/003_chat.sql`
3. Install packages and generate the Prisma client with `npm install` and `npm run prisma:generate`.
4. Start with `npm run dev` and open `http://localhost:3000/login`.

With `EMAIL_PROVIDER=console`, the OTP appears in the server log. This provider is deliberately disabled when `NODE_ENV=production`.

## Email adapters

- `console`: local development only.
- `resend`: set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and a verified `EMAIL_FROM`.
- `smtp`: set `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`.
- Kavenegar is an SMS service, so a future adapter may use the email value only after the application has a verified email-to-phone mapping; do not infer phone numbers from email addresses.

## Authentication behavior

- OTPs are generated with cryptographic randomness and stored as HMAC-SHA256 hashes, never plaintext.
- A maximum of five codes per email can be requested within ten minutes, and each code is consumed after five failed guesses.
- Verification claims a code atomically, creates the user on first login, and preserves existing roles.
- Session cookies are HTTP-only, `SameSite=Lax`, and `Secure` in production. Only a random token is stored in the browser; its SHA-256 hash is stored in PostgreSQL.
- Emails in `ADMIN_EMAILS` receive the `admin` role only when their user is first created. Change existing roles directly in the database.
- Use `getCurrentUser`, `requireUser`, or `requireRole` from `lib/auth/session.ts` in server components and route handlers. The edge middleware is only an early redirect; authorization must still use these helpers.

## Database changes

Do not run `prisma migrate` against production. Every schema change must include a complete SQL file under `prisma/manual-migrations/`. After manually executing it, run `npm run prisma:generate` locally or rebuild the image.

## Admin content system

Authenticated administrators can manage Markdown content at `/admin`.

- Create posts at `/admin/posts/new` and edit them at `/admin/posts/:id/edit`.
- Content types are `post`, `project`, and `resume`.
- Tags use PostgreSQL `text[]`; slugs are unique and validated as URL-safe.
- The editor supports write, preview, and split views. Markdown HTML is not interpreted, avoiding raw-HTML injection.
- Dashboard actions can publish, unpublish, edit, and delete posts. Deletion requires browser confirmation.
- Every `/api/admin/*` mutation independently checks the database-backed session and admin role; the route proxy is only an early unauthenticated redirect for pages.

## Public portfolio

- `/` renders the public bio and published feed. Use `?type=project`, `?type=resume`, or `?type=post` for server-rendered filtering.
- Published entries are ordered with pinned content first, followed by creation date descending. Drafts never appear in public queries.
- `/posts/:slug` renders the safe Markdown reader with metadata, reading-time estimation, tags, and copyable code blocks.
- `/chat` is the Phase 4 placeholder.
- The shared public header includes feed shortcuts and reflects the current session without exposing protected account data.

Update the profile links and bio copy in `app/(public)/page.tsx` before launch if the default `lowkeynerd` GitHub, X, and email addresses differ from your real profiles.

## Live chat

- `/chat` is a public-read, authenticated-write IRC-style room.
- `GET /api/chat/stream` provides immediate SSE events and 15-second heartbeats. The browser reconnects automatically.
- `GET /api/chat/messages?after=<ISO timestamp>` repairs missed events every five seconds. A complete recent-window reconciliation runs once per minute so soft deletions propagate even across multiple Runflare containers.
- Sends are limited to one message per user every two seconds. A PostgreSQL advisory transaction lock makes the limit consistent across processes and instances.
- Messages are normalized and limited to 500 characters in both application validation and the database constraint. React renders them only as text; raw HTML is never interpreted.
- Admins and message authors can soft-delete messages. Deleted content remains stored but is never returned by the public serializer.
- The in-memory event bus is intentionally process-local for low latency. PostgreSQL plus cursor polling is the cross-instance source of truth.

## Runflare / Docker

The image builds Next.js in `standalone` mode and listens on `0.0.0.0` using Runflare's dynamic `PORT` (default `3000`). The complete operational checklist is in `DEPLOYMENT.md`. Configure Runflare to:

- build from the included `Dockerfile`;
- inject its service port;
- set all variables from `.env.production.example` (use the public HTTPS origin for `NEXT_PUBLIC_APP_URL`);
- use `GET /api/health?mode=live` for liveness and `GET /api/health` for database-aware readiness.

Build locally with:

```sh
docker build -t lowkeynerd .
docker run --rm -p 3000:3000 --env-file .env lowkeynerd
```

The runtime image is non-root and contains only the Next.js standalone server, static assets, and required production modules.
# lowkeynerd
