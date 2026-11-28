# Architecture

## Context

Lingua is a single-tenant-per-user learning workspace. Each account owns its vocabulary, grammar notes, collections, review history, and preferences. Published learning content is shared and managed by administrators. There is no public social graph, no OTP flow, and no third-party content API.

The design prioritizes:

1. Real, user-scoped data rather than seeded UI placeholders.
2. A small, explicit API surface instead of exposing Mongoose directly to client components.
3. Secure defaults for sessions, mutation requests, and administrative actions.
4. A responsive HeroUI workspace with a consistent purple brand system.

## System shape

```text
Browser
  ├─ Server-rendered App Router pages (session-aware)
  ├─ Client components (forms, AG Grid, Tiptap, charts)
  └─ fetch("/api/v1/...", credentials: "same-origin")
            │
            ▼
Next.js Route Handlers
  ├─ same-origin check on mutations
  ├─ requireApiUser() / requireApiAdmin()
  ├─ Zod request validation
  ├─ user-scoped Mongoose queries and services
  └─ consistent JSON envelopes and error mapping
            │
            ▼
MongoDB (Mongoose models with compound indexes)
```

Next.js route groups separate the public/auth shell (`app/(auth)`), the authenticated learner workspace (`app/(workspace)`), and the admin console (`app/admin`). APIs live under `src/app/api/v1`.

## Rendering and caching

All workspace pages require a session cookie. The workspace and admin layouts call `requirePageUser` / `requirePageAdmin` on the server before rendering.

`cacheComponents` and `partialPrefetching` are disabled in `next.config.ts`. This app must not prerender personal data or defer authenticated UI behind cache boundaries. Dynamic rendering is the intended behavior, not an oversight.

## Authentication and sessions

- Passwords are hashed with bcrypt at cost 12.
- Login/register issues a JWT signed with HS256 using `AUTH_SECRET`.
- The JWT contains `sub` (user id), `ver` (session version), and `role`.
- The token is stored in the `lingua_session` cookie: `httpOnly`, `sameSite=lax`, `secure` in production, 7-day default lifetime, 30 days when "Keep me signed in" is selected.
- `getCurrentUser()` verifies the JWT, loads the user from MongoDB, rejects disabled users, and rejects tokens whose `ver` no longer matches the database `sessionVersion`.
- Password changes and account deletion invalidate existing sessions by changing/deleting the version source of truth.
- Pages redirect unauthenticated users to `/login?next=...`; admin pages redirect non-admins to `/dashboard`.
- APIs never rely on page redirects: each protected handler calls `requireApiUser()` or `requireApiAdmin()`.

There is intentionally no OTP step. Forgot-password creates a random 32-byte token, stores only its SHA-256 hash with a one-hour expiry, and returns the same generic message whether or not the email exists. Email delivery is provider-ready but not configured; local development can expose the raw token when `AUTH_DEV_RESET_TOKEN=true`.

## Authorization and data isolation

Every user-owned model includes `userId`. Reads and writes filter by the authenticated user id, including:

- vocabulary CRUD, bulk actions, import/export, and duplicate suggestions
- grammar notes and categories
- collections and collection items
- review schedules and records
- saved Explore content
- settings and daily statistics

Cross-user access resolves as not found rather than leaking existence. Admin authorization is checked server-side for both pages and APIs. Admin role updates protect against self-demotion, self-disablement, and removing the last active administrator.

## Mutation security

Every state-changing API handler calls `assertSameOrigin(request)` before reading the body. The check compares the request `Origin` host with `x-forwarded-host`/`Host`. Requests without an `Origin` header are allowed for same-origin tooling; browsers send `Origin` on these fetches.

Rate limits are applied in-process for:

- login: 8 attempts / 15 minutes per IP + email
- registration: 5 / hour per IP
- forgot-password: 5 / hour per IP
- reset-password and account deletion: bounded per IP/user

The limiter is explicitly an MVP implementation. A multi-instance deployment should replace it with a shared store such as Redis.

Additional controls:

- Zod validates every request body; Mongoose validators enforce model-level constraints.
- Tiptap documents are normalized/sanitized before storage and again before read-only rendering. Unsafe link protocols and non-http(s) images are removed.
- Avatar URLs must be http(s).
- Password hashes and reset-token fields are `select: false` in the User model.
- No secrets are committed in `.env.local`/`.env.example`.

## Content and Explore model

Admin learning content is split into:

- `LearningContent`: set metadata, publication state, optional grammar document.
- `LearningContentItem`: ordered vocabulary items for a set.

Learners interact with a published set in two distinct ways:

- **Save** creates/toggles a `SavedContent` reference. It does not duplicate the content and always reflects the published source.
- **Copy** creates personal `VocabularyWord` or `GrammarNote` documents with `sourceType: "admin_import"` and `sourceContentId`. A learner cannot copy the same source set twice. Personal copies remain editable and independent of later admin updates.

This distinction is surfaced in the Explore UI so users understand what "Save" and "Copy" mean.

## Revision scheduler

`src/lib/sm2.ts` is a small SM-2-inspired scheduler. Each vocabulary word gets one `ReviewSchedule` per user.

- New words are scheduled immediately and appear in the due queue.
- `again` resets repetitions and interval to one day, and lowers ease.
- `hard` grows the interval slowly (1 day, then ×1.2), lowers ease, and reaches review state after two repetitions.
- `good` follows 1 day → 6 days → interval × ease.
- `easy` starts at 3 days → 7 days → interval × ease × 1.3 and raises ease.
- Ease is clamped to 1.3–5.0.
- Every rating creates an immutable `ReviewRecord` and updates daily stats.

Deleting or archiving a word removes it from the active review queue; the due endpoint also self-heals orphan schedules.

## Frontend architecture

- Server components handle auth, initial page composition, and metadata.
- Interactive screens are client components that call the versioned API.
- `src/lib/client-api.ts` centralizes fetch behavior, JSON envelopes, and user-facing errors.
- HeroUI supplies buttons, inputs, modals, dropdowns, tabs, toasts, avatars, chips, and skeletons. Tailwind tokens in `globals.css` encode the brand palette and dark mode.
- Lucide supplies icons. Recharts renders progress charts.
- AG Grid and Tiptap are isolated to the screens that need them; the spreadsheet route is a separate lazy-loaded page.
- `AppShell` owns desktop sidebar, mobile drawer, bottom navigation, theme switcher, and account menu. Auth pages use their own split layout.

## Validation and errors

API responses use one of two envelopes:

```json
{ "success": true, "data": ... }
{ "success": true, "data": ..., "meta": ... }
{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }
```

`handleApiError` maps `AppError`, Zod errors, Mongoose validation errors, duplicate keys, and unknown failures to consistent status codes. It logs unexpected errors without exposing internals to the client.

## Testing strategy

- **Vitest**: SM-2 behavior, stats aggregation helpers, validation rules, and Tiptap sanitization.
- **Manual API smoke matrix**: authentication, duplicate registration, account deletion, vocabulary CRUD, imports, exports, grammar, collections, Explore save/copy, revision, preferences, admin publishing, self-demotion protection, admin/learner authorization, and cross-user isolation.
- **Playwright**: learner sign-in and vocabulary add/search/delete, review flow, Explore detail, mobile navigation, and admin taxonomy/editor navigation.

The E2E suite runs against a real MongoDB and the seeded accounts. It alters review history, so reseed to restore the pristine demo state.

## Key decisions and tradeoffs

| Decision | Why | Cost |
| --- | --- | --- |
| Custom JWT session instead of Auth.js | Full control over the cookie, session versioning, and no OTP requirement. | Password reset email delivery is our responsibility. |
| Dynamic rendering everywhere | Personal data and auth are cookie-dependent. | No static caching for workspace pages. |
| Route-handler API plus service layer | Testable boundaries and consistent validation/authorization. | More files than calling Mongoose in server components. |
| In-process rate limiting | Zero infrastructure for a single-instance MVP. | Not shared across instances. |
| Separate content and content-item models | Efficient admin set management and Explore copying. | Two collections to keep consistent in admin writes. |
| Save references, Copy snapshots | Clear semantics and independent personal libraries. | Two mental models for learners, explained in the UI. |
| AG Grid on a separate route | Keeps the primary list responsive and the heavy grid lazy. | One more navigation target. |

## Future scaling work

- Shared rate limiting (Redis/Upstash).
- Transactional email provider and reset-link UI hardening.
- Index synchronization/migration job in deployment.
- Optional structured logging/error monitoring.
- More granular admin audit history.
