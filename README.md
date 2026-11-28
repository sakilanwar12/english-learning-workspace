# Lingua — Personal English Learning Workspace

Lingua is a private English-learning workspace. It combines a personal vocabulary library, a Tiptap grammar notebook, collections, an admin-published Explore library, and an SM-2-inspired revision queue in one responsive application.

The app is built as a real CRUD product: statistics come from MongoDB, list and spreadsheet actions hit authenticated APIs, and every user-owned query is scoped by the signed-in user.

## Feature overview

- **Accounts without OTP** — register, sign in, sign out, forgot/reset password architecture, HTTP-only signed session cookies, bcrypt password hashing, and account deletion.
- **Dashboard** — real vocabulary, grammar, due-review, streak, accuracy, recent activity, and continue-learning data.
- **Personal vocabulary** — quick add, search/filter/sort/pagination, duplicate suggestions, inline edit, archive/delete, bulk actions, and collection assignment.
- **Spreadsheet mode** — lazy-loaded AG Grid spreadsheet with inline edits, autosave, row insertion, selection, bulk delete, column visibility, paste rows, and CSV/XLSX export.
- **CSV/XLSX import** — upload, column mapping, row-level validation, and import history.
- **Grammar notebook** — Tiptap rich-text editor with autosave, categories, tags, summaries, examples, common mistakes, and safe read-only rendering.
- **Collections** — private vocabulary/grammar/mixed collections, add/remove items, ordering, search, and per-collection counts.
- **Explore** — browse published admin learning sets. **Save** keeps a reference to the original; **Copy** creates personal vocabulary or grammar content with source tracking.
- **Revision** — daily due queue, keyboard-friendly flashcards, Again/Hard/Good/Easy ratings, interval scheduling, history, and today's review goal.
- **Progress** — real daily activity, streaks, accuracy, review volume, and vocabulary growth charts.
- **Settings** — profile, avatar URL, theme, daily review goal, interests, default vocabulary view, password change, and password-confirmed account deletion.
- **Admin console** — content CRUD and publishing, spreadsheet-style vocabulary item entry, grammar content, taxonomy management, users/roles/status, reports, and admin settings.
- **Responsive UI** — desktop sidebar, mobile drawer, mobile bottom navigation, light/dark themes, and accessible HeroUI controls.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript |
| UI | HeroUI v3, Tailwind CSS v4, Lucide icons |
| Database | MongoDB with Mongoose 9 |
| Auth | `jose` HS256 JWT in an HTTP-only cookie, bcryptjs |
| Forms | React Hook Form, Zod |
| Editor | Tiptap 3 |
| Spreadsheet | AG Grid Community 36 |
| Import/export | ExcelJS, CSV parsing/serialization in shared utilities |
| Charts | Recharts |
| Tests | Vitest, Testing Library, Playwright |

## Requirements

- Node.js 20.9 or newer (verified locally on Node 24).
- A MongoDB database. Local MongoDB or a MongoDB Atlas connection string both work.
- Google Chrome for the Playwright suite (`channel: "chrome"`).

## Local setup

```bash
npm install
cp .env.example .env.local
# Edit .env.local and set MONGODB_URI and AUTH_SECRET.
npm run seed
npm run dev
```

Open <http://localhost:3000>.

If you need a disposable local MongoDB:

```bash
docker run -d --name elw-mongo -p 27017:27017 mongo:7
```

Then use:

```dotenv
MONGODB_URI="mongodb://127.0.0.1:27017/english_learning_workspace"
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `AUTH_SECRET` | Yes | Session signing secret, at least 24 characters. Use at least 32 random bytes. |
| `AUTH_DEV_RESET_TOKEN` | No | Set `true` only in local development to expose a reset token in the forgot-password response. Ignored in production. |
| `NEXT_PUBLIC_APP_NAME` | No | Public application name; defaults to Lingua. |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Seed only | Admin account created by `npm run seed`. |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` | Seed only | Demo learner account created by `npm run seed`. |
| `SEED_DEMO_DATA` | Seed only | `false` skips the demo learner library. |

The seed script refuses to run when `NODE_ENV=production`.

### Demo accounts

After `npm run seed`:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@lingua.local` | `Admin@12345` |
| Learner | `learner@lingua.local` | `Learner@12345` |

The seed creates two users, six published content sets, and, unless disabled, a small private learner library with reviews and collections. Change or remove these credentials anywhere other than local development.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create the production build. |
| `npm run start` | Serve the production build. |
| `npm run seed` | Seed the development database from `.env.local`. |
| `npm test` | Run Vitest unit tests. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run test:e2e` | Run Playwright browser tests (starts/reuses a dev server on port 3100). |
| `npm run lint` | Run ESLint. |
| `npx tsc --noEmit` | Type-check without emitting. |

## Project structure

```text
src/
  app/
    (auth)/              Login, register, forgot/reset password
    (workspace)/         Dashboard, vocabulary, grammar, collections, explore, revision, progress, settings
    admin/               Admin console
    api/v1/              Authenticated JSON APIs
  components/            Feature UI, layout, and shared primitives
  lib/                   Auth, DB, API helpers, validations, SM-2, stats, import/export utilities
  models/                 Mongoose models
  services/               User-scoped business logic
scripts/seed.ts           Development seed
e2e/                      Playwright tests
docs/                     Architecture, schema, API, and deployment notes
```

## Testing and verification

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
npm run test:e2e
```

The suite includes SM-2 scheduler tests, validation tests, Tiptap sanitization tests, daily stats tests, and browser flows for learner sign-in/vocabulary/revision, Explore, mobile navigation, and the admin console. Unit tests do not require MongoDB; the Playwright suite expects a running MongoDB and the seeded demo accounts.

The E2E tests add and remove a temporary vocabulary word. They also complete one real review, so run `npm run seed` again if you want the demo learner's review data reset.

## Documentation

- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [API reference](docs/api.md)
- [Deployment](docs/deployment.md)

## Known limitations

- **No production email provider is wired up.** Forgot-password securely creates and stores a one-hour token, but delivery must be implemented before relying on self-service resets in production. In local development, `AUTH_DEV_RESET_TOKEN=true` exposes the token.
- **Rate limiting is in-process.** It is suitable for a single instance. Use Redis/Upstash or an edge rate limiter for multi-instance deployments.
- **Admin accounts cannot self-delete.** This is intentional so the last administrator cannot be lost accidentally.
- **Two moderate npm audit findings** come from `exceljs -> uuid < 11.1.1`. The suggested forced fix downgrades ExcelJS to 3.4.0, a breaking change, so it has not been applied.
- Personal data is rendered dynamically. Next.js cache components and partial prefetching are disabled deliberately for this cookie-authenticated app.
