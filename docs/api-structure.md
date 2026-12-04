# API structure

How the backend (`api/`) is organized, and where new code goes.

## Layout

```
api/app/
├── main.py          # app setup: CORS, error handler, mounts every feature under /v1
├── models.py        # imports every table (for Alembic)
├── core/            # shared: settings, DB session, base model, errors, storage, email, /health
├── auth/            # accounts, login, passwords, email confirmation, JWT, role checks, rate limits
├── stores/          # staff and invites
├── products/        # products, aliases, unit conversions, starter catalog
├── inventory/       # photo upload, scans, transactions, stock movements
├── insights/        # reports (sales, low stock, history, stock check) and the AI chat
└── ai/              # AI: list reader and chat model interfaces, provider choice, Gemini and Claude, fallback and budget
```

Every feature folder has the same files:

| File | Holds | Must not |
|---|---|---|
| `models.py` | Database tables (SQLAlchemy) | contain business rules |
| `schemas.py` | Request/response shapes (Pydantic) | touch the database |
| `service.py` | Business rules and queries. Functions take `db` and `store_id` and raise `AppError`s | import FastAPI or read the HTTP request |
| `router.py` | HTTP endpoints: role check, read input, call the service, shape the response | contain business rules |

`inventory/` is bigger, so it has two services: `scan_service.py` (photos, AI reading, review lines) and `stock_service.py` (saving stock changes). `insights/` keeps its read-only queries in `reports.py`, because the AI chat will call them too.

## A request, step by step

```
Browser -> Next.js proxy (adds the token from the httpOnly cookie)
        -> FastAPI /v1/... -> auth deps (valid token? not signed out? still active? right role?)
        -> router.py -> service.py -> database
```

`store_id` always comes from the verified token (`current.store_id`), and every service function filters by it. Another store's data is reported as "not found".

## Errors

Services raise errors from `app/core/errors.py`: `BadRequest` 400, `Unauthorized` 401, `Forbidden` 403, `NotFound` 404, `Conflict` 409, `Invalid` 422, `TooManyRequests` 429. One handler in `main.py` turns them into `{"detail": "..."}` with that status. Business code never imports FastAPI to report an error.

## Sending email

Services never send email. They call `enqueue_email` (`app/core/outbox.py`), which saves the email in the same database transaction as the change that caused it. A background loop started in `main.py` delivers waiting emails through the `Mailer` (`app/core/mailer.py`) and retries failures, so a mail server outage or a restart doesn't lose them, and a slow mail server can't slow a response or reveal whether an account exists.

`EMAIL_BACKEND=console` prints emails in the terminal (development only). `EMAIL_BACKEND=smtp` sends them. The API refuses to start with `console` unless `APP_ENV=development`. Tests use a fake mailer.

## Endpoints

All paths start with `/v1`, except `GET /health`. The live list with request/response shapes is at http://localhost:8000/docs.

| Feature | Endpoints |
|---|---|
| auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/google`, `POST /auth/google/login`, `POST /auth/google/ticket`, `POST /auth/google/signup`, `POST /auth/google/connect`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `POST /auth/resend-verification` |
| stores (staff) | `GET /staff/invites`, `POST /staff/invites`, `POST /staff/invites/{id}/renew`, `POST /staff/invites/preview`, `POST /staff/invites/accept`, `POST /staff/invites/accept-google`, `GET /staff`, `GET /staff/{id}`, `PATCH /staff/{id}/role`, `PATCH /staff/{id}/alias`, `GET/POST /staff/{id}/attendance`, `POST /staff/{id}/reset-link`, `POST /staff/{id}/deactivate` |
| products | `GET/POST /products`, `GET /products/catalog`, `POST /products/import`, `POST /products/file/read`, `POST /products/file`, `GET /products/counts`, `GET /products/ids`, `POST /products/bulk-delete`, `POST /products/bulk-archive`, `POST /products/bulk-unarchive`, `GET/PATCH/DELETE /products/{id}`, `POST /products/{id}/archive`, `POST /products/{id}/unarchive` |
| inventory | `POST /scans/upload-url`, `PUT /uploads/local/{key}` (dev only), `POST /scans` (stock_in or sale), `GET /scans/{id}`, `POST /scans/{id}/retry`, `POST /scans/{id}/rescan`, `POST /scans/{id}/trash`, `POST /scans/{id}/restore`, `DELETE /scans/{id}` (only from the Recycle bin), `GET /scans/trash`, `GET/POST /transactions` (GET takes `start`/`end` Manila dates), `GET /transactions/{id}`, `POST /transactions/{id}/void` |
| insights (reports) | `GET /reports/sales-summary`, `GET /reports/top-products`, `GET /reports/low-stock`, `GET /reports/stock-movements`, `GET /reports/products/{id}/history`, `GET /reports/stock-check`, `GET /reports/scans-to-review` |
| insights (chat) | `POST /insights/chat` |

## Adding something new

1. **A new endpoint in an existing feature:** add the rule to `service.py` (with a docstring), add the endpoint to `router.py`, add shapes to `schemas.py`, add tests.
2. **A new feature** (e.g. `sales/`): create the four files above, then mount the router in `main.py`.
3. **A table change:** edit `models.py`, run `uv run alembic revision --autogenerate -m "..."`, read the generated file, then run `uv run alembic upgrade head` and `uv run alembic check`.
4. **A new AI provider:** implement `ScanAI` (`app/ai/base.py`: `read_photo`, `match_items`) in its own module, and add a branch for its `AI_PROVIDER` name in `app/ai/provider.py`. The scan pipeline (`app/ai/scan_pipeline.py`) uses it unchanged. See `docs/ai-scan-pipeline.md`.

## Checks before pushing

```bash
cd api
uv run ruff check . && uv run ruff format --check .
uv run pyright
uv run pytest
```
