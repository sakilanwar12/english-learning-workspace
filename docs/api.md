# API reference

Base path: `/api/v1`. All endpoints return JSON unless noted. Authenticated requests use the `lingua_session` HTTP-only cookie; browser clients should send `credentials: "same-origin"`.

## Conventions

### Success

```json
{ "success": true, "data": { } }
```

Paginated lists add metadata:

```json
{
  "success": true,
  "data": [],
  "meta": { "total": 0, "page": 1, "limit": 20, "pages": 0 }
}
```

### Errors

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields and try again.",
    "details": [{ "path": "word", "message": "A word is required" }]
  }
}
```

Common status codes: `400` malformed request, `401` not signed in, `403` forbidden/disabled account, `404` not found or not owned, `409` duplicate, `413` upload too large, `422` validation, `429` rate limited, `500` unexpected.

Mutating requests must be same-origin. A mismatched `Origin` returns `403 INVALID_ORIGIN`.

IDs are Mongo ObjectId strings. Date values are ISO-8601. Protected resources are always scoped to the authenticated user; another user's resource returns `404`.

## Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create an account and session. Body: `name`, `email`, `password`, `confirmPassword`. Bootstraps preferences, default collections, and default grammar categories. |
| POST | `/auth/login` | Body: `email`, `password`, optional `remember`. Sets a 7-day or 30-day session. |
| POST | `/auth/logout` | Clears the session cookie. |
| GET | `/auth/session` | Returns the current session user, or `401`. |
| POST | `/auth/forgot-password` | Body: `email`. Always returns a generic message. Local dev may include `devResetToken` when enabled. |
| POST | `/auth/reset-password` | Body: `token`, `password`, `confirmPassword`. Consumes a one-hour reset token. |

Login is limited to 8 attempts per 15 minutes per IP + email. Registration and forgot-password are limited to 5 requests per hour per IP.

## Dashboard and progress

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/dashboard` | Real counts, due words, streak, accuracy, recent activity, continue-learning items, and today's goal. |
| GET | `/progress` | Daily activity series, vocabulary/grammar totals, review accuracy, streak, and rating breakdown for the selected range. |

## Vocabulary

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/vocabulary` | Paginated list. Query: `page`, `limit` (max 2000), `search`, `status` (`active`/`archived`), `partOfSpeech`, `tag`, `collectionId`, `ids` (comma-separated), `sortBy` (`word`/`createdAt`/`updatedAt`), `order` (`asc`/`desc`). |
| POST | `/vocabulary` | Create a word. Body: `word`, optional `meaning`, `pronunciation`, `partOfSpeech`, `synonyms[]`, `antonyms[]`, `examples[]`, `personalNote`, `tags[]`, `status`, `collectionIds[]`. A review schedule is created immediately. |
| GET | `/vocabulary/{id}` | Return one word plus its `collectionIds`. |
| PUT | `/vocabulary/{id}` | Partial update; supports `collectionIds` replacement. |
| DELETE | `/vocabulary/{id}` | Delete the word and its schedule, review records, and collection memberships. |
| POST | `/vocabulary/bulk` | Bulk actions. Body: `{ ids, action: "delete" \| "archive" \| "assignCollection", collectionId? }`. Add `?mode=create` with `{ words: [...] }` to bulk-create up to 2000 words. |
| GET | `/vocabulary/suggest` | Duplicate/similar-word suggestions. Query: `word` (and optional `excludeId`). Suggestions never block a save. |
| GET | `/vocabulary/export` | Download CSV/XLSX. Query: `format=csv\|xlsx`, `scope=all\|selected\|collection`, plus `ids` or `collectionId`. Returns an attachment with `Cache-Control: no-store`. |
| POST | `/vocabulary/import/parse` | Multipart upload (`file`) of CSV/XLSX, max 5 MB and 2000 data rows. Returns `fileName`, `format`, `headers`, `rows`, `totalRows`, `truncated`. |
| POST | `/vocabulary/import/confirm` | Body: `fileName`, `format`, `headers`, `rows`, `mapping`. Requires a column mapped to `word`. Validates every row, creates valid words, and records an import job. |
| GET | `/vocabulary/imports` | Paginated import history. Query: `page`, `limit`. |

Import mapping keys are the uploaded headers; values are `word`, `meaning`, `pronunciation`, `partOfSpeech`, `synonyms`, `antonyms`, `examples`, `personalNote`, or `tags`. Comma-separated fields are split for synonyms/antonyms/tags; example cells may separate entries with newlines or `|`.

## Grammar

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/grammar-notes` | Paginated/searchable notes with category/tag/status filters. |
| POST | `/grammar-notes` | Body: `title`, `categoryId`, optional `content` (Tiptap JSON), `personalSummary`, `examples[]`, `commonMistakes[]`, `tags[]`, `status`. Content is sanitized. |
| GET | `/grammar-notes/{id}` | Return a note. |
| PUT | `/grammar-notes/{id}` | Update a note; partial schema, sanitized content. |
| DELETE | `/grammar-notes/{id}` | Delete a note and its collection memberships. |
| GET | `/grammar-categories` | List the user's categories. |
| POST | `/grammar-categories` | Body: `name`. Creates a unique per-user slug. |
| PUT | `/grammar-categories/{id}` | Body: `name`. Re-slugs the category and rejects duplicate names for the user. |
| DELETE | `/grammar-categories/{id}` | Delete a category only when it contains no notes; otherwise returns `409 CATEGORY_IN_USE`. |

## Collections

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/collections` | List collections with `itemCount`, `vocabularyCount`, and `grammarCount`. |
| POST | `/collections` | Body: `name`, optional `description`, `icon`, `collectionType`, `visibility`. Visibility is forced to private. |
| GET | `/collections/{id}` | Get a collection with ordered items and their content. |
| PUT | `/collections/{id}` | Update collection metadata. |
| DELETE | `/collections/{id}` | Delete a collection and its membership rows. |
| POST | `/collections/{id}/items` | Add an item. Body: `itemType` (`vocabulary`/`grammar`), `itemId`. |
| PUT | `/collections/{id}/items` | Reorder items. Body: `itemIds` (1–500 ids). |
| DELETE | `/collections/{id}/items/{itemId}` | Remove an item from the collection. |

## Explore

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/learning-contents` | Published sets with pagination. Query: `search`, `contentType`, `category`, `difficulty`, `page`, `limit`. Each result includes `saved` and `itemCount`; meta includes available categories. |
| GET | `/learning-contents/{id}` | Published set detail with items/saved state. Drafts are not readable by learners. |
| POST | `/learning-contents/{id}/save` | Toggle a saved reference. Returns `{ saved: true \| false }`. |
| POST | `/learning-contents/{id}/import` | Copy a published set into the learner's library. Vocabulary creates personal words; grammar creates a note in the "Others" category. A set can be copied once per learner. |

## Revision

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/revision/due` | Due cards (max 30 returned), total due count, reviews completed today, and daily goal. Archived/deleted words are excluded. |
| POST | `/revision/submit` | Body: `vocabularyWordId`, `rating` (`again`/`hard`/`good`/`easy`). Updates the schedule, writes a review record, and updates daily stats. Returns the next interval/date. |
| GET | `/revision/history` | Paginated review history and accuracy summary. Query: `page`, `limit`. |

## Settings

| Method | Endpoint | Description |
| --- | --- | --- |
| PUT | `/settings/profile` | Body: `name`, `email`, optional `avatar`. Avatar must be http(s). Changing email checks uniqueness. |
| GET | `/settings/preferences` | Return theme, daily goal, interests, and default vocabulary view. |
| PUT | `/settings/preferences` | Update preferences (`theme`, `dailyReviewGoal` 1–200, `interests`, `defaultVocabularyView`). |
| POST | `/settings/password` | Body: `currentPassword`, `newPassword`, `confirmPassword`. Invalidates other sessions. |
| DELETE | `/settings/account` | Body: `password`. Permanently deletes the learner's data. Admin self-deletion is blocked. |

## Admin

All admin endpoints require an active `admin` role and return `403` otherwise. Mutations are same-origin checked.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/admin/overview` | Platform counts, recent users, content status, and activity. |
| GET | `/admin/reports` | Aggregate user/content/review reporting. |
| GET | `/admin/content` | Admin content list with filters and pagination. |
| POST | `/admin/content` | Create a content set. Body includes `title`, `contentType`, `category`, optional `description`, `difficulty`, `tags`, `status`, `content`, and vocabulary `items[]`. |
| GET | `/admin/content/{id}` | Content detail with items. |
| PUT | `/admin/content/{id}` | Replace/update a set and its items. Handles publish state and `publishedAt`. |
| DELETE | `/admin/content/{id}` | Delete a set and its items. |
| GET | `/admin/categories` | Distinct content categories with counts. |
| PATCH | `/admin/categories` | Rename a category. Body: `oldName`, `newName`. |
| GET | `/admin/tags` | Distinct tags with counts. |
| PATCH | `/admin/tags` | Rename a tag. Body: `oldTag`, `newTag`. |
| GET | `/admin/users` | List/search users with pagination. |
| PATCH | `/admin/users/{id}` | Body: `role`, optional `status`. Protects self-demotion, self-disablement, and the last active admin. |

## Examples

Create a vocabulary word:

```bash
curl -X POST http://localhost:3000/api/v1/vocabulary \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3000' \
  --cookie 'lingua_session=...' \
  -d '{
    "word": "serendipity",
    "meaning": "A fortunate discovery made by chance.",
    "partOfSpeech": "noun",
    "tags": ["daily", "c1"]
  }'
```

Submit a review:

```bash
curl -X POST http://localhost:3000/api/v1/revision/submit \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3000' \
  --cookie 'lingua_session=...' \
  -d '{"vocabularyWordId":"65f...","rating":"good"}'
```

Create a collection:

```bash
curl -X POST http://localhost:3000/api/v1/collections \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3000' \
  --cookie 'lingua_session=...' \
  -d '{"name":"Interview words","icon":"Briefcase","collectionType":"vocabulary"}'
```
