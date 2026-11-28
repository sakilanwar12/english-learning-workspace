# Database schema

Database name (local default): `english_learning_workspace`.

Mongoose uses its default pluralized collection names. All models use `versionKey: false`; most have timestamps. The schema is designed around one invariant: **personal records always carry the owning `userId`**.

## Entity relationships

```text
User 1 ── 1 UserPreference
User 1 ── * VocabularyWord 1 ── 1 ReviewSchedule
User 1 ── * GrammarCategory 1 ── * GrammarNote
User 1 ── * Collection 1 ── * CollectionItem
User 1 ── * ReviewRecord
User 1 ── * UserDailyStats
User 1 ── * ImportJob
User 1 ── * SavedContent * ── 1 LearningContent
LearningContent 1 ── * LearningContentItem
User (admin) 1 ── * LearningContent
```

`CollectionItem.itemId` is polymorphic: it references a `VocabularyWord` or `GrammarNote` depending on `itemType`. Ownership and type are validated by the service/API layer rather than a Mongo foreign key.

## Collections

### users

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | 2–80 chars, trimmed. |
| `email` | String | Lowercase, trimmed, unique, max 254. |
| `passwordHash` | String | bcrypt cost 12, `select: false`. |
| `role` | `"user" \| "admin"` | Indexed; default `user`. |
| `avatar` | String | HTTP(S) URL, max 500. |
| `status` | `"active" \| "disabled"` | Indexed; default active. |
| `sessionVersion` | Number | Default 0; invalidates old JWTs when incremented. |
| `resetTokenHash` | String | SHA-256 hash, `select: false`. |
| `resetTokenExpiresAt` | Date | One-hour expiry for password reset. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: unique `email`, `createdAt` descending, role, status.

### userpreferences

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Unique, required. |
| `theme` | `"system" \| "light" \| "dark"` | Default system. |
| `dailyReviewGoal` | Number | 1–200, default 10. |
| `interests` | String[] | Up to 20 entries, each max 80 chars. |
| `defaultVocabularyView` | `"list" \| "spreadsheet"` | Default list. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Index: unique `userId`.

### vocabularywords

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required, indexed. |
| `word` | String | Required, max 120. |
| `normalizedWord` | String | Lowercased search key; indexed. |
| `meaning`, `pronunciation`, `partOfSpeech` | String | Display metadata. |
| `synonyms`, `antonyms`, `examples`, `tags` | String[] | Capped arrays via validation. |
| `personalNote` | String | Max 4000. |
| `status` | `"active" \| "archived"` | Default active; indexed. |
| `sourceType` | `"manual" \| "admin_import"` | Default manual. |
| `sourceContentId` | ObjectId → LearningContent | Set for copied Explore sets. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: `(userId, updatedAt)`, `(userId, status)`, `(userId, normalizedWord)`, `(userId, tags)`, and `(userId, word, meaning, tags)` for list/search work.

### reviewschedules

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `vocabularyWordId` | ObjectId → VocabularyWord | Required. |
| `nextReviewAt` | Date | Required, indexed. |
| `intervalDays` | Number | Minimum 0. |
| `easeFactor` | Number | 1.3–5.0, default 2.5. |
| `repetitions` | Number | Minimum 0. |
| `reviewState` | `"new" \| "learning" \| "review"` | Default new. |
| `lastReviewedAt` | Date | Last rating time. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: `(userId, nextReviewAt)` for the due queue; unique `(userId, vocabularyWordId)` so every word has exactly one schedule per learner.

### reviewrecords

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `vocabularyWordId` | ObjectId → VocabularyWord | Required. |
| `rating` | `"again" \| "hard" \| "good" \| "easy"` | Required. |
| `reviewedAt` | Date | Default now. |
| `previousInterval`, `nextInterval` | Number | Audit of the scheduling change. |
| `createdAt` | Date | Append-only review log (no updatedAt). |

Indexes: `(userId, reviewedAt)` and `(userId, vocabularyWordId)`.

### grammarcategories

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `name` | String | Required, max 80. |
| `slug` | String | Lowercase, required. |
| `isDefault` | Boolean | Identifies bootstrap categories. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Index: unique `(userId, slug)`. Categories are per-user so two learners can both have "Tenses".

### grammarnotes

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `categoryId` | ObjectId → GrammarCategory | Required, indexed. |
| `title` | String | Required, max 200. |
| `content` | Mixed | Sanitized Tiptap JSON document. |
| `personalSummary` | String | Max 5000. |
| `examples`, `commonMistakes` | String[] | Up to 30 each. |
| `tags` | String[] | Up to 30. |
| `status` | `"active" \| "archived"` | Default active. |
| `sourceType` | `"manual" \| "admin_import"` | Default manual. |
| `sourceContentId` | ObjectId → LearningContent | Set for Explore copies. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: `(userId, updatedAt)` and `(userId, status)`.

### collections

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `name` | String | Required, max 100. |
| `description` | String | Max 800. |
| `icon` | String | Icon key, default `BookOpen`. |
| `collectionType` | `"vocabulary" \| "grammar" \| "mixed"` | Default vocabulary. |
| `visibility` | `"private" \| "public"` | Stored for future sharing; current APIs force private. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Index: `(userId, updatedAt)`.

### collectionitems

| Field | Type | Notes |
| --- | --- | --- |
| `collectionId` | ObjectId → Collection | Required, indexed. |
| `userId` | ObjectId → User | Required; enables user-scoped cleanup. |
| `itemType` | `"vocabulary" \| "grammar"` | Required. |
| `itemId` | ObjectId | Polymorphic target. |
| `sortOrder` | Number | Default 0. |
| `createdAt` | Date | Creation time. |

Indexes: unique `(collectionId, itemType, itemId)`, `(userId, itemType, itemId)`, `(collectionId, sortOrder)`.

### learningcontents

| Field | Type | Notes |
| --- | --- | --- |
| `adminId` | ObjectId → User | Authoring administrator. |
| `title` | String | Required, max 200. |
| `slug` | String | Required, globally unique, lowercase. |
| `contentType` | `"vocabulary" \| "grammar"` | Required, indexed. |
| `description` | String | Max 2000. |
| `difficulty` | `"beginner" \| "intermediate" \| "advanced"` | Default intermediate. |
| `category` | String | Required, max 100. |
| `tags` | String[] | Indexed. |
| `content` | Mixed | Optional sanitized Tiptap document for grammar sets. |
| `status` | `"draft" \| "published"` | Default draft. |
| `publishedAt` | Date | Set/cleared by publish workflow. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: unique `slug`; `(status, contentType, category)`; `(status, publishedAt)`; compound search-support index on `(title, description, tags)`. Search still uses escaped case-insensitive regexes rather than a Mongo text index.

### learningcontentitems

| Field | Type | Notes |
| --- | --- | --- |
| `contentId` | ObjectId → LearningContent | Required, indexed. |
| `word`, `meaning`, `pronunciation`, `partOfSpeech` | String | Vocabulary metadata. |
| `synonyms`, `antonyms`, `examples`, `tags` | String[] | Capped by admin validation. |
| `sortOrder` | Number | Display order. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Indexes: `(contentId, sortOrder)` and `(contentId, word)`.

### savedcontents

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `contentId` | ObjectId → LearningContent | Required. |
| `createdAt` | Date | Save time. |

Index: unique `(userId, contentId)`. Save toggles this reference without duplicating content.

### userdailystats

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `dateKey` | String | `yyyy-MM-dd` bucket. |
| `wordsAdded` | Number | Increment-only daily counter. |
| `grammarNotesAdded` | Number | Increment-only daily counter. |
| `reviewsCompleted` | Number | Increment-only daily counter. |
| `correctReviews` | Number | Good/Easy ratings. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Index: unique `(userId, dateKey)`.

### importjobs

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId → User | Required. |
| `fileName` | String | Uploaded file name. |
| `format` | `"csv" \| "xlsx"` | Required. |
| `status` | `"completed" \| "partial" \| "failed"` | Default completed. |
| `totalRows`, `importedRows`, `invalidRows` | Number | Import summary. |
| `mapping` | Mixed | Header-to-field map used. |
| `errors` | String[] | Row-level errors. |
| `createdAt`, `updatedAt` | Date | Timestamps. |

Index: `(userId, createdAt)`.

## Ownership invariants

1. Personal reads/writes always include the authenticated `userId`.
2. A vocabulary word has at most one review schedule per user.
3. Collection membership is unique for a given collection/type/item.
4. A learner can save a published content set once and copy it once, enforced by lookup before create.
5. Deleting a collection item or vocabulary word removes related membership/schedule data through the service layer.
6. Admin content mutations require `role === "admin"` at the API boundary; content can never be published by a learner.

## Account deletion cleanup

`deleteUserAccountData` removes, in parallel:

- collection items and collections
- saved content
- review records and schedules
- vocabulary words
- grammar notes and categories
- import jobs
- daily stats and preferences

Then it deletes the user document. Admin accounts are blocked from self-deletion by design.

## Index and query notes

- All list endpoints use pagination with a hard cap (`limit` up to 2000) and user-prefixed indexes.
- Search uses escaped regular expressions against word, meaning, note, and tags so user input cannot inject regex syntax.
- The due queue sorts by `nextReviewAt` and limits the returned cards to 30 while reporting the full due count.
- Learning-content search indexes are declared but rely on Mongo's normal index behavior; a production deployment should ensure indexes are built before traffic.
