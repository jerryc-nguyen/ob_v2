# Polymorphic Comment System (Rails-Style) — Design Spec

**Date:** 2026-12-21  
**Branch:** `feat/redesign-frontend-medium`  
**Scope:** Go API (`api/`), PostgreSQL Migration + Backfill (`obook_prod_27_06_2022` → `ob_v2_dev`), and Next.js Frontend (`web/`)

---

## 1. Goals & Constraints

### Goals
- Keep the flexible **Rails polymorphic comment design** (`commentable_type`, `commentable_id`, `parent_id`) so comments can be attached to Reviews (`Post`) today and reused for `Book`, `Collection`, `Article`, etc. in the future with zero schema changes.
- Migrate all existing **review comments** from legacy PostgreSQL DB `obook_prod_27_06_2022` into `ob_v2_dev` (including the 1,667 comments attached via `activities.trackable_type = 'Post'` plus 3 direct `Post` comments) and sync `reviews.comments_count` + `comments_id_seq`.
- Build full-featured comment APIs & Medium-style Responses UI/UX: list with sorting & pagination, create, **1-level reply**, inline edit, delete with confirmation dialog, and like/vote per comment.

### Constraints
- **1-level reply depth maximum:** Top-level comments have `parent_id = NULL`; replies have `parent_id = <root_comment_id>`. Replying to a reply attaches to the root parent comment.
- **Migration scope:** Copy **only review comments** from `obook_prod_27_06_2022` (skip `Request` borrow messages, null-trackable `Activity`, and `Collection` comments). Keep `obook_prod_27_06_2022` 100% read-only.
- **No regressions:** Existing Go unit tests (`go test ./...`), Vitest suites (`npm test`), TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and Next.js build (`npm run build`) must all pass.

---

## 2. Database Schema & Data Backfill

### 2.1 Migration: `api/migrations/00007_polymorphic_comments.sql`
Evolves `comments` from review-only (`review_id`) to polymorphic (`commentable_type`, `commentable_id`) with cascading 1-level replies:
- Add `commentable_type TEXT NOT NULL DEFAULT 'Post'` and `commentable_id BIGINT`.
- Backfill `commentable_id = review_id` for any existing rows, then set `commentable_id NOT NULL`.
- Drop `idx_comments_review_created`, drop FK & column `review_id`.
- Add FK constraint `fk_comments_parent FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE` (after nullifying any orphan `parent_id`).
- Add indexes:
  - `idx_comments_target_top ON comments (commentable_type, commentable_id, created_at DESC, id DESC) WHERE parent_id IS NULL`
  - `idx_comments_target_votes ON comments (commentable_type, commentable_id, cached_votes_up DESC, created_at DESC) WHERE parent_id IS NULL`
  - `idx_comments_parent_created ON comments (parent_id, created_at ASC, id ASC) WHERE parent_id IS NOT NULL`

### 2.2 Backfill (`api/internal/backfill/runner.go` + One-Time Sync)
Update `migrateComments` to read review comments from `obook_prod_27_06_2022` via two sources in one unified query:
1. Direct: `c.commentable_type IN ('Post', 'ProductReview') AND c.commentable_id IS NOT NULL` → `(commentable_type = 'Post', commentable_id = c.commentable_id)`.
2. Via Activity: `c.commentable_type = 'Activity'` joined to `activities a ON a.id = c.commentable_id WHERE a.trackable_type = 'Post' AND a.trackable_id IS NOT NULL` → `(commentable_type = 'Post', commentable_id = a.trackable_id)`.

Safety & post-steps:
- Filter to `commentable_id` present in `reviews` (`reviewIDs`) and non-empty `comment`.
- Insert with `OVERRIDING SYSTEM VALUE ... ON CONFLICT (id) DO NOTHING`.
- Reset `comments_id_seq` to `COALESCE((SELECT MAX(id) FROM comments), 1)`.
- Sync `reviews.comments_count` from `comments WHERE commentable_type = 'Post'`.

---

## 3. Dedicated Polymorphic `comments` Module (`api/internal/modules/comments/`)

Comments live in their own first-class Go module alongside `auth`, `books`, `collections`, `reviews`, and `search`:
- **Package layout:** `api/internal/modules/comments/{module.go, store/queries/comments.sql, store/gen/, service/, handler/}` + dedicated entry in `api/sqlc.yaml` + wired in `api/internal/app/api.go`.
- **Decoupled target hooks (`contracts.CommentTargetHook`):** `comments` never imports `reviews` (or `books`/`collections`). Instead, each domain registers a tiny hook for its `commentable_type` (`Exists(ctx, targetID)` + `OnCountChanged(ctx, tx, targetID)`). `reviews` registers the `"Post"` hook (checking active review existence and syncing `reviews.comments_count`); future domains plug in with 1 line.
- **Route ownership:** Move `POST /api/v1/comments` and `DELETE /api/v1/comments/:id` from `reviews` into `comments`, and add `GET /api/v1/comments` and `PATCH /api/v1/comments/:id`.

### 3.1 Endpoints
- **`GET /api/v1/comments`** *(Public + Optional Auth)*
  - Query params: `commentable_type` (required, e.g. `Post`), `commentable_id` (required, int64 > 0), `sort` (`newest` | `oldest` | `top`, default `newest`), `page` (default `1`), `per_page` (default `10`, max `50`).
  - Returns `PaginatedData<CommentThreadDTO>`:
    - `items`: top-level comments (`parent_id IS NULL`), each with:
      - `id`, `commentable_type`, `commentable_id`, `parent_id`, `comment`, `cached_votes_up`, `voted_by_me`, `is_edited`, `created_at`, `updated_at`, `user`
      - `replies`: array of 1-level child `CommentDTO`s ordered `created_at ASC, id ASC` (each also carrying `voted_by_me` and `is_edited`)
      - `replies_count`: `len(replies)`
    - `meta`: `{ current_page, total_pages, total_count }` (where `total_count` is top-level count) plus `total_comments` (top-level + replies) or synced via review's `comments_count`.
- **`POST /api/v1/comments`** *(Auth required)*
  - Body: `{ commentable_type, commentable_id, comment, parent_id? }`.
  - Normalizes `ProductReview` → `Post`; validates target exists (for `Post`: active review exists).
  - Enforces **1-level reply**: if `parent_id` is provided, loads parent comment, verifies it belongs to the same `(commentable_type, commentable_id)`. If `parent.ParentID != nil`, attaches to `*parent.ParentID` (root).
  - Inserts comment + syncs `reviews.comments_count` in a single DB transaction.
- **`PATCH /api/v1/comments/:id`** *(Auth required, owner only)*
  - Body: `{ comment }`.
  - Trims & validates non-empty; verifies `c.UserID == actor.UserID`; updates `comment` & `updated_at = now()`; returns hydrated `CommentDTO` with `is_edited: true`.
- **`DELETE /api/v1/comments/:id`** *(Auth required, owner only)*
  - Verifies `c.UserID == actor.UserID`; deletes comment (cascades child replies via `ON DELETE CASCADE`) + syncs `reviews.comments_count` in a transaction.
- **`POST /api/v1/votes/toggle`** *(Existing, Auth required)*
  - `{ votable_type: "Comment", votable_id: id }` toggles vote and updates `comments.cached_votes_up`.

### 3.2 Existing Review Hydration Compatibility
- `ListCommentsByReviewIDs` in `comments.sql` updates to `WHERE commentable_type = 'Post' AND commentable_id = ANY($1::bigint[])` so `GET /feeds`, `GET /books/:slug/reviews`, and `GET /reviews/:id` continue working seamlessly.

---

## 4. Dedicated Frontend Domain (`web/src/app/_domains/comments/`) — Medium Responses UI/UX

Comments live in their own reusable frontend domain (`@domain/comments`):
- `types/index.ts` (`CommentItem`, `CommentThreadItem`, `CommentSort`)
- `apis/index.ts` (`commentsApi`: `list`, `create`, `update`, `remove`)
- `hooks/useComments.ts` (`useComments`, `useCreateComment`, `useUpdateComment`, `useDeleteComment`)
- `components/CommentThread.tsx` + `index.ts` + `__tests__/CommentThread.test.tsx`

### 4.1 Reusable `<CommentThread />` Interface
```tsx
<CommentThread
  commentableType="Post"
  commentableId={review.id}
  initialTotalCount={commentsCount}
/>
```
- Self-contained React Query data fetching via `useComments(commentableType, commentableId, sort, page)` (accumulates pages cleanly when clicking **"Xem thêm bình luận"**).
- Uses `CommentItem` & `CommentThreadItem` types in `web/src/app/_domains/reviews/types/index.ts`.

### 4.2 Visual & Interaction Design (Medium Warm Paper Editorial)
- **Expandable Medium Composer:**
  - Compact rounded input bar (`Chia sẻ suy nghĩ của bạn...`); clicking/focusing expands into a clean white card (`border-[#E6E6E6]`, subtle shadow) with current user Avatar, auto-focus `Textarea`, `Cmd/Ctrl + Enter` shortcut, **Hủy** (ghost), and **Phản hồi** (Medium green `#1A8917` pill). Unauthenticated click opens `LoginModal`.
- **Sort Bar:**
  - Header showing total responses + subtle sort pills/tabs (`Mới nhất` | `Cũ nhất` | `Hữu ích nhất`).
- **Comment Row:**
  - `32px` Avatar + author link (`/users/[slug]`) + Vietnamese relative timestamp (*vừa xong*, *5 phút trước*, *2 ngày trước*, or date) + subtle `(đã chỉnh sửa)` label when `is_edited`.
  - Clean body (`whitespace-pre-line break-words text-[15px] leading-relaxed text-[#242424]`).
  - Action bar:
    - **Like/Vote** button (`ThumbsUp` + count, active green `#1A8917` when `voted_by_me`, optimistic toggle).
    - **Trả lời** button: opens compact inline reply composer under the parent thread (replying to a child reply pre-fills `@Tên ` and posts with root `parent_id`).
    - Owner-only **Sửa** (switches comment body into inline edit textarea with `Lưu` / `Hủy`) and **Xóa** (opens Radix `Dialog` confirmation modal before calling `DELETE /comments/:id`).
- **1-Level Replies Thread:**
  - Left hairline rail `border-l-2 border-[#F2F2F2] pl-4 ml-4 mt-3 space-y-4`.
  - When a comment has `> 2` replies, collapses behind a clean `"Xem N phản hồi"` toggle button (auto-expands right after user posts a new reply).
- **Pagination:** `"Xem thêm bình luận"` outline pill button when `hasMore`.

---

## 5. Verification Plan

1. **DB Migration & Backfill Verification:**
   - Apply `00007_polymorphic_comments.sql` on `ob_v2_dev` and `ob_v2_test`.
   - Run comment backfill from `obook_prod_27_06_2022` → `ob_v2_dev`, verify row count (~1,670 review comments matched against existing `reviews`), `reviews.comments_count` accuracy, and `comments_id_seq` >= `MAX(id)`.
2. **Backend Tests:** `cd api && go test -race -count=1 ./internal/modules/reviews/... && go build ./...` (covering list/sort/pagination, 1-level reply normalization, edit, delete cascade, and `voted_by_me`).
3. **Frontend Tests & Build:** `cd web && npm test && npm run typecheck && npm run lint && npm run build` (including unit tests for `CommentThread` rendering replies, posting reply, inline edit, and delete confirmation).
