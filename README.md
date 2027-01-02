# EventRelay

EventRelay is a webhook delivery platform designed to enable asynchronous communication between services. It aims to simplify event routing, background delivery, retries, and delivery monitoring using TypeScript and Node.js.

## Authentication setup

Copy `.env.example` to `.env` and set `DATABASE_URL` to a PostgreSQL database. Run `npm run migrate` before starting the server. Configure `APP_URL`, `SMTP_HOST`, and `SMTP_FROM` to enable password reset email. Set `SMTP_USER` and `SMTP_PASSWORD` if the mail server requires authentication. Set `NODE_ENV=production` behind HTTPS so session cookies use the Secure flag.

The auth API is mounted at `/auth`:

- `POST /sign-up` accepts `{ "email": "...", "password": "..." }` and requires a password of at least 12 characters.
- `POST /sign-in` accepts the same fields and sets a seven-day HTTP-only session cookie.
- `GET /me` returns the signed-in user.
- `POST /sign-out` revokes the current session.
- `POST /forgot-password` accepts `{ "email": "..." }` and sends a reset link when SMTP is configured.
- `POST /reset-password` accepts `{ "token": "...", "password": "..." }`. A successful reset revokes all existing sessions.

The reset link points to `/reset-password` on `APP_URL`; the client page should read its `token` query parameter and submit it to `POST /auth/reset-password`.
