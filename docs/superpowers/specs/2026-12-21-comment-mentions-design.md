# Comment @Mentions (Tagging) — Design Spec

**Date:** 2026-12-21  
**Branch:** `feat/redesign-frontend-medium`  
**Scope:** Go API (`api/migrations/00008`, `auth` `UserReader`, `comments` module) & Next.js Frontend (`@domain/comments` with `react-mentions-ts`)

---

## 1. Goals & Constraints

- Enable `@mention` tagging inside comments (composer, 1-level replies, inline edit) using **`react-mentions-ts`** (React 19 + TypeScript compatible).
- Store canonical markup `@[Display Name](user_slug)` directly inside `comments.comment` and persist verified user mentions in a structured `comment_mentions` table (ready for future notifications).
- Provide a dedicated mention search API inside `api/internal/modules/comments/` that prioritizes current thread participants when query `q` is empty.
- Render mentions safely without `dangerouslySetInnerHTML` as clickable links to `/users/[slug]` styled in Medium Warm Paper.

---

## 2. Database & Go API

### 2.1 Migration: `api/migrations/00008_create_comment_mentions.sql`
- Table `comment_mentions`: `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `comment_id BIGINT NOT NULL REFERENCES comments(id) ON DELETE CASCADE`, `mentioned_user_id BIGINT NOT NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `CONSTRAINT uq_comment_mentions UNIQUE (comment_id, mentioned_user_id)`.
- Index `idx_comment_mentions_user ON comment_mentions (mentioned_user_id, created_at DESC)`.

### 2.2 Cross-Module User Search (`contracts.UserReader`)
- Add `SearchByQuery(ctx context.Context, query string, limit int32) ([]UserSummary, error)` and `GetBySlugs(ctx context.Context, slugs []string) (map[string]UserSummary, error)` to `contracts.UserReader` and implement in `api/internal/modules/auth/`.

### 2.3 Mention API in `api/internal/modules/comments/`
- **`GET /api/v1/comments/mentions?q=<query>&commentable_type=Post&commentable_id=<id>&limit=8`**
  - When `q` is empty and `commentable_type`/`commentable_id` are provided, fetches distinct participant `user_id`s from that thread first, then fills remaining slots from `UserReader.SearchByQuery`.
  - Returns `{ items: [{ id, name, slug, avatar_url }] }`.
- **Mention Extraction & Persistence on `CreateComment` / `UpdateComment`:**
  - Parse unique slugs matching `@\[[^\]]+\]\(([a-zA-Z0-9_-]+)\)` (cap at 10 per comment).
  - Resolve valid users via `UserReader.GetBySlugs`.
  - Inside the DB transaction, replace `comment_mentions` for `comment_id` with resolved `mentioned_user_id`s.
- **Hydration:** Include `mentions: CommentUserDTO[]` on `CommentDTO` in `GET /comments`, `POST /comments`, and `PATCH /comments/:id`.

---

## 3. Frontend (`web/src/app/_domains/comments/`)

- Install `react-mentions-ts`.
- Add `commentsApi.searchMentions(params)` and `mentions?: CommentUser[]` on `CommentItem`.
- Create `MentionTextarea.tsx` wrapping `MentionsInput` + `Mention` (`markup="@[__display__](__id__)"`, `displayTransform={(_id, display) => \`@${display}\`}`) styled in Medium Warm Paper with avatar + name + `@slug` suggestion items and `Cmd/Ctrl + Enter` submit.
- Create `CommentBody.tsx` safely parsing `@[Display](slug)` into `<Link href="/users/{slug}">@{Display}</Link>` with `#1A8917` editorial highlight.
- Integrate into `CommentThread.tsx` for top composer, reply composer (pre-filling `@[Name](slug) ` when replying to a child reply), and inline edit.
