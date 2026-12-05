# Deployment

## Production prerequisites

- Node.js 20.9+ (Node 22/24 LTS recommended).
- MongoDB 6+ reachable from the application, preferably MongoDB Atlas with backups and least-privilege credentials.
- HTTPS termination in front of the app. Session cookies use `secure` automatically when `NODE_ENV=production`, so production without HTTPS will break sign-in.
- A strong `AUTH_SECRET` generated with `openssl rand -base64 32`.
- A transactional email service if password self-service resets must work (see below).

## Environment

Set these in the hosting provider's secret manager, not in the repository:

```dotenv
MONGODB_URI="mongodb+srv://user:password@cluster/english_learning_workspace?retryWrites=true&w=majority"
AUTH_SECRET="<at-least-32-random-bytes>"
NEXT_PUBLIC_APP_NAME="QVocab"
```

Do not set `AUTH_DEV_RESET_TOKEN=true` in production. The application ignores it there, but leaving it unset avoids ambiguity. Never run `npm run seed` against production: the script explicitly refuses when `NODE_ENV=production`.

## Build and run

```bash
npm ci
npm run build
npm start
```

`npm start` serves the production build on port 3000 by default. Use `PORT` if the host requires a different port.

A typical reverse proxy should:

- forward `Host` and `X-Forwarded-Host` unchanged (the API's same-origin check reads them);
- forward `X-Forwarded-For` so rate limiting sees client addresses;
- terminate TLS and redirect HTTP to HTTPS;
- allow request bodies up to at least 5 MB for spreadsheet uploads;
- set reasonable timeouts for chart/dashboard requests.

The deployment has no writable local filesystem requirement. Uploaded spreadsheet files are parsed in memory and not persisted. Export files are generated on demand.

## First administrator

Registration always creates a normal `user`. The development seed creates the demo admin, but it is blocked in production. Provision the first administrator deliberately, for example via a one-off controlled script using `MONGODB_URI` and the production secrets store, or a Mongo shell:

```js
db.users.updateOne(
  { email: "owner@example.com" },
  { $set: { role: "admin", status: "active" } }
)
```

Create that account through the normal registration UI first, verify the email, then promote it. Do not expose a public "make me admin" endpoint.

## Database

- Use a dedicated database, e.g. `english_learning_workspace`.
- Use a connection string with TLS and a user limited to that database.
- Mongoose creates model indexes on startup by default. Confirm indexes exist before opening traffic, especially:
  - unique `users.email`
  - unique `userpreferences.userId`
  - unique `(userId, vocabularyWordId)` on review schedules
  - unique `(userId, contentId)` on saved content
  - unique `(userId, dateKey)` on daily stats
  - `(userId, nextReviewAt)` on schedules
- Take regular backups. Account deletion is permanent and removes all user-owned records.
- Atlas network access should allow the app host only. The app does not need a public database.

## Password reset email

The reset flow stores only a hashed token and is safe to keep enabled, but no email provider is configured. Before launch, wire a provider into `src/app/api/v1/auth/forgot-password/route.ts` where the development comment marks the delivery point. The email should contain a link to `/reset-password?token=...`, and the link/token should expire after one hour.

Until then:

- Do not advertise self-service resets as available.
- Use an operator-assisted reset procedure or disable the UI entry point.
- Keep `AUTH_DEV_RESET_TOKEN` disabled outside local development.

## Rate limiting and scale

Rate limiting currently uses an in-process `Map`. It works for a single long-lived Node process, but not across horizontally scaled instances or serverless invocations. Before scaling out:

- move the same `checkRateLimit` interface to Redis/Upstash or the platform edge;
- include the client IP and relevant account identifier in the key;
- add a shared cache/store for any future presence or background-job needs.

The session is a signed JWT, so no server-side session store is required. MongoDB connection pooling is capped at 10 per process.

## Platform notes

### Vercel / serverless

- Set `MONGODB_URI` and `AUTH_SECRET` in project environment variables.
- Use Atlas or another network-accessible MongoDB.
- In-memory rate limiting is per function instance; replace it for meaningful protection.
- Cookie-based auth and dynamic APIs work as standard Next.js server routes.

### Long-lived Node host / container

- Run behind a process manager or orchestrator and expose port 3000.
- Use HTTPS at the load balancer.
- Ensure only one set of environment secrets is used across instances.
- If you add a custom Dockerfile, use a multi-stage build and run `npm start`, not `next dev`.

## Verification after deploy

```bash
curl -I https://your-domain.example/login
```

Then verify in a browser:

1. Register or sign in.
2. Add a vocabulary word and confirm it appears after refresh.
3. Open Revision and submit one rating.
4. Open Explore, save a set, then copy it.
5. Sign in as the administrator and confirm `/admin` and `/admin/users` load.
6. Confirm sign-out clears the session and protected pages redirect to login.

Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm run test:e2e` in CI before promoting a release.

## Operational checklist

- [ ] HTTPS enabled and HTTP redirects.
- [ ] `AUTH_SECRET` rotated from the development value and stored as a secret.
- [ ] `AUTH_DEV_RESET_TOKEN` absent or false.
- [ ] Demo accounts removed or passwords changed.
- [ ] Production admin promoted intentionally.
- [ ] MongoDB backups, alerts, and restricted network access enabled.
- [ ] Email delivery implemented, or password reset UI hidden.
- [ ] Shared rate limiter configured for multiple instances.
- [ ] Logs/error monitoring collecting server-side failures.
- [ ] `npm audit` reviewed; current known findings are the two moderate `exceljs -> uuid` advisories.
