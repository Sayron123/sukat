# Deploying Sukat

Sukat has three parts:

| Part | What it is | Where it runs |
|---|---|---|
| Database | PostgreSQL | Supabase (only its Postgres database) |
| API | FastAPI, `api/Dockerfile` | Any host that runs a Docker image (Fly.io, Render, Railway, a VPS) |
| Web | Next.js app in `web/` | Vercel, or any Node 22 host (`npm run build` then `npm start`) |

Photos go to Cloudflare R2. The AI is Anthropic (Claude) or Google (Gemini).

Everything must be on **HTTPS**. The API refuses to start in production if a setting is unsafe (see step 4).

---

## 1. Before you start

You need:
- a domain, for example `sukat.example.com` (web) and `api.sukat.example.com` (API);
- a Cloudflare account (R2);
- an Anthropic or Google AI Studio account with **billing turned on** (paid API plans don't use your data for training; the Privacy page says so);
- optional: a Sentry account for error reports.

Make secrets with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

## 2. Database (Supabase)

The database is a Supabase project. The API uses it as a plain Postgres database: sign-in is the API's own, photos go to R2, and nothing calls Supabase Auth, Storage or the Supabase client. Local development and tests still use the Postgres in `docker-compose.yml`.

1. Create a Supabase project in the region closest to the stores. Keep the database password.
2. **Connect** → copy a connection string on port **5432**:
   - **Direct connection** (`db.<ref>.supabase.co`) when the API host has IPv6 or the project has the IPv4 add-on;
   - otherwise the **Session pooler** (`<region>.pooler.supabase.com`, user `postgres.<ref>`).

   Don't use the **Transaction pooler** (port 6543). It hands each transaction to a different connection, so the timeouts the API sets on its connections (`DB_STATEMENT_TIMEOUT_MS`, `DB_LOCK_TIMEOUT_MS`, `DB_IDLE_IN_TRANSACTION_TIMEOUT_MS`) and psycopg's prepared statements don't hold.
3. Put it in this form, with `@`, `#` or `/` in the password URL-encoded:
   `postgresql+psycopg://USER:PASSWORD@HOST:5432/postgres?sslmode=require`
4. **Project Settings → Data API**: turn it off. Sukat never uses it, and Alembic creates the tables in the `public` schema without row level security, so with the Data API on they can be reached with the project's public key.
5. Backups: the Pro plan keeps daily backups for 7 days. The Free plan has no automatic backups and pauses a project after 7 days without activity, so use Pro for a real store.

You don't run migrations by hand: the API image runs `alembic upgrade head` each time it starts. To look at the data or run a one-off check, use the Supabase **SQL Editor**.

## 3. Cloudflare R2 (photos)

1. R2 → **Create bucket**, e.g. `sukat-photos`. Keep it private (no public access).
2. R2 → **Manage API tokens** → create a token with **Object Read & Write** on that bucket. Note the Access Key ID and Secret.
3. Note your **Account ID** (R2 overview page).
4. Bucket → **Settings → CORS policy**, allow uploads from the web app:

   ```json
   [
     {
       "AllowedOrigins": ["https://sukat.example.com"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["Content-Type", "Content-Length"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

## 4. API

### Settings

Set these on your host (not in a file in git). `api/.env.example` explains each one.

| Setting | Value |
|---|---|
| `APP_ENV` | `production` |
| `DATABASE_URL` | from step 2 |
| `JWT_SECRET` | a new random value (step 1), 32+ characters |
| `CORS_ORIGINS` | `https://sukat.example.com` (comma-separate several; each must be `https://`) |
| `PUBLIC_API_URL` | `https://api.sukat.example.com` |
| `STORAGE_BACKEND` | `r2` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | from step 3 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from Google Cloud Console (a Web application client with redirect URI `https://sukat.example.com/api/auth/google/callback`). Leave empty to turn Continue with Google off. |
| `AI_PROVIDER` | `anthropic` or `gemini` |
| `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` | the key for that provider |
| `SENTRY_DSN` | optional, from Sentry (a Python project) |
| `RELEASE` | optional, e.g. the git commit, shown in Sentry |
| `WEB_CONCURRENCY` | workers, default `2` (about 1 per CPU) |
| `DB_STATEMENT_TIMEOUT_MS`, `DB_LOCK_TIMEOUT_MS`, `DB_IDLE_IN_TRANSACTION_TIMEOUT_MS` | optional database safety timers; defaults 30 s, 10 s and 60 s |
| `INTERNAL_API_SECRET` | a random value of 32+ characters, the same on the web app (see below) |

The API refuses to start in production when: `JWT_SECRET` is missing, the default or short; `DEBUG` is on; `DATABASE_URL` uses `sukat:sukat`; or `CORS_ORIGINS` is empty, `*` or not HTTPS. The error says which one.

**`INTERNAL_API_SECRET`:** login and signup limits count per visitor IP. The web app sends each visitor's IP in a header together with this secret, and the API only believes that header when the secret matches. Anyone calling the API directly cannot fake an IP. Make one with `openssl rand -hex 32` and set the same value on both the API and the web app.

### Build and run

```bash
docker build -t sukat-api ./api
```

```bash
docker run --env-file api.env -p 8000:8000 sukat-api
```

On start the container:
1. runs database migrations (set `RUN_MIGRATIONS=false` on all but one instance if you start several at once);
2. starts uvicorn with `WEB_CONCURRENCY` workers on `PORT` (default 8000), as a non-root user.

Point your host's health check at `GET /health`. It returns 200 when the API and database are fine, 503 when the database is down. The image also has a Docker `HEALTHCHECK`.

### Check it

```bash
curl -i https://api.sukat.example.com/health
```

You should see `{"status":"ok","db":"ok"}` and an `x-request-id` header. `https://api.sukat.example.com/docs` should be 404 (API docs are off in production).

## 5. Web

### Settings

| Setting | Value |
|---|---|
| `API_URL` | `https://api.sukat.example.com` (server-side calls) |
| `INTERNAL_API_SECRET` | the same value as on the API; server-side only, never `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_API_URL` | `https://api.sukat.example.com` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | the email for privacy requests (shown on /privacy and /terms) |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | optional, from Sentry (a Next.js project; can be the same DSN) |
| `APP_ENV`, `NEXT_PUBLIC_APP_ENV` | `production` |

`NEXT_PUBLIC_*` values are built into the app: set them **before** building, and rebuild when they change.

### Build and run

On Vercel: import the repo, set **Root Directory** to `web`, add the settings, deploy.

On your own server (Node 22):

```bash
cd web && npm ci && npm run build
```

```bash
cd web && PORT=3000 npm start
```

Put it behind HTTPS (Caddy, nginx, or your host's load balancer). In production the web app sends HSTS and a strict Content-Security-Policy, and the sign-in cookie is `__Host-` + Secure, so plain HTTP won't work.

## 6. First run check

1. Open `https://sukat.example.com/signup`, create a store (tick the Terms box).
2. Add a product, do a stock-in, scan a photo list. The photo upload checks R2 and its CORS.
3. Ask the AI tab "sales today". This checks the AI key.
4. More → **Download store data** → Products. A CSV downloads.
5. Sign out, sign in again.
6. If Sentry is on: check the project receives events, with no emails or names in them.

## 7. Before you announce it

- Read `/privacy` and `/terms` and fix anything that isn't true for how you run Sukat (hosting, retention, contact). Change `LAST_UPDATED` in `web/src/lib/legal.ts` and `TERMS_VERSION` in `api/app/auth/schemas.py` together.
- Set log retention on your host to 90 days or less, and Sentry's data retention to match (the Privacy page says "up to 90 days").
- Check database backups are running, and try one restore.
- Set AI spending limits in the Anthropic or Google console.

## Free test setup (no card)

For testing only, not for real stores. Supabase Free (Singapore) for the database, Render Free for the API, Vercel Hobby for the web app, Gmail SMTP for email, and the Gemini free tier for AI.

1. Create the Supabase project (step 2) and copy the Session pooler connection string.
2. Gmail: turn on 2-Step Verification, then make an **App Password** (Google Account → Security → App passwords).
3. Gemini: get a key at Google AI Studio. The free tier may use your data for training, so use test data only.
4. Render → **New → Blueprint** → pick this repo. It reads `render.yaml` and asks for:
   - `DATABASE_URL`: from step 1, in the form shown in step 2
   - `CORS_ORIGINS` and `WEB_APP_URL`: your Vercel address, e.g. `https://sukat.vercel.app`
   - `PUBLIC_API_URL`: the Render address, e.g. `https://sukat-api.onrender.com`
   - `SMTP_USERNAME` and `SMTP_FROM`: your Gmail address; `SMTP_PASSWORD`: the App Password
   - `GEMINI_API_KEY`: from step 3

   If you don't know the Render address yet, put a placeholder, deploy, then fix it under **Environment**.
5. Vercel: set up the web app (step 5) with `API_URL` and `NEXT_PUBLIC_API_URL` set to the Render address. Copy `INTERNAL_API_SECRET` from Render's **Environment** tab so both match.

What to expect on the free plans:
- The API sleeps after 15 minutes without traffic; the first request after that takes about a minute.
- Photos are saved on the API's temporary disk and are lost on every restart or deploy.
- Supabase Free pauses after 7 days without use and has no backups.

Before real stores use it, move to Render Starter, Supabase Pro and R2 (`STORAGE_BACKEND=r2`).

## Updating

1. Merge to `main` (CI must be green: lint, tests, web build, API image).
2. Deploy the new API image. It runs any new migrations on start.
3. Deploy the web app.

Deploy the API first: so far, migrations only add things, so the old web app keeps working while the API updates. Check new migrations before deploying.

## When something goes wrong

- Every API response has an `X-Request-ID`. Each log line shows it in `[brackets]`, and Sentry tags events with `request_id`. Search the logs for it.
- API won't start: read the first error line. Unsafe settings name the setting to fix.
- "The server is busy right now. Please try again." (503): a query ran past `DB_STATEMENT_TIMEOUT_MS`, or a save waited past `DB_LOCK_TIMEOUT_MS` for a row another request was changing. The log line says which. Repeating the save is safe.
- `/health` returns 503: the API can't reach the database. Check `DATABASE_URL`, the Supabase project's network restrictions, and that the project isn't paused.
- Photo uploads fail: check the R2 CORS rule has the exact web origin, and the R2 keys.
- "Too many sign-ups / failed attempts" for everyone: `INTERNAL_API_SECRET` differs between the API and the web app, so all users look like one IP.
