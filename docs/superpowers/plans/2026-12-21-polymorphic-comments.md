# Polymorphic Comment System (Rails-Style) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the Go DB `comments` table to Rails-style polymorphic (`commentable_type`, `commentable_id`, `parent_id`), backfill all review comments from `obook_prod_27_06_2022` into `ob_v2_dev`, build full polymorphic comment APIs (list/sort/paginate, create, 1-level reply, edit, delete, vote), and upgrade `CommentThread.tsx` to a reusable Medium Responses UI.

**Architecture:** Apply goose migration `00007_polymorphic_comments.sql` and regenerate sqlc queries for polymorphic comment CRUD, batch reply loading, and per-user vote lookup; update `api/internal/backfill/runner.go` and sync the ~1,670 review comments from `obook_prod_27_06_2022` into `ob_v2_dev`; expose `GET /api/v1/comments`, `POST /api/v1/comments`, `PATCH /api/v1/comments/:id`, and `DELETE /api/v1/comments/:id` with 1-level reply enforcement; and build a self-contained, reusable `<CommentThread commentableType commentableId />` React component styled in Medium Warm Paper.

**Tech Stack:** Go 1.24+, Gin, pgx/v5, sqlc, Goose, PostgreSQL (`obook_prod_27_06_2022` & `ob_v2_dev`), Next.js 16.4, React 19, TanStack Query, MobX, shadcn/ui + Radix UI, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-polymorphic-comments-design.md`

## Global Constraints

- Keep `obook_prod_27_06_2022` 100% read-only; copy **only review comments** (`Activity` with `trackable_type = 'Post'` + direct `Post`/`ProductReview`, normalized to `commentable_type = 'Post'`), skipping `Request`, null-trackable `Activity`, and `Collection`.
- Enforce **1-level reply depth maximum**: replying to a child reply attaches to its root `parent_id` and validates matching `(commentable_type, commentable_id)`.
- Keep `comments` table, Go API endpoints, and `<CommentThread />` polymorphic (`commentable_type`, `commentable_id`) so future models (`Book`, `Collection`, `Article`) can reuse them with zero schema changes.
- Do not modify or commit `api/config/settings/development.yml` or any `.env` files.
- All Go tests (`go test -race -count=1 ./internal/modules/reviews/...`), Go build (`go build ./...`), Vitest (`npm test`), TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and Next.js build (`npm run build`) must pass.

## Review Focus

- **Replying to a child reply (2nd-level attempt):** Backend must normalize `parent_id` to the root comment ID and reject cross-target `parent_id` with 400/404 so thread depth never exceeds 1 level.
- **Deleting a parent comment with replies:** `ON DELETE CASCADE` on `parent_id` must remove all child replies and `SyncReviewCommentsCount` must reflect the exact remaining count (parent + children decremented).
- **`voted_by_me` for unauthenticated vs authenticated callers:** `GET /api/v1/comments` using `OptionalAuth` must return `voted_by_me: false` for guests and accurate `true/false` for logged-in users on both parent comments and child replies.
- **Post-backfill sequence & counter integrity:** After copying legacy IDs with `OVERRIDING SYSTEM VALUE`, `comments_id_seq` must be reset above `MAX(id)` so the very next `POST /api/v1/comments` succeeds without a primary-key collision, and `reviews.comments_count` must match actual rows.
- **Optimistic/invalidated UI state in `CommentThread`:** Creating a top-level comment, posting a reply (auto-expanding collapsed replies), editing inline, deleting via Radix confirmation `Dialog`, and toggling likes must keep counts and list state consistent without full-page reload.

---

### Task 1: Polymorphic Comments Migration (`00007`) & sqlc Codegen

**Files:**
- Create: `api/migrations/00007_polymorphic_comments.sql`
- Modify: `api/internal/modules/reviews/store/queries/comments.sql`
- Modify: `api/internal/modules/reviews/store/queries/reviews.sql`
- Modify: `api/internal/modules/reviews/store/queries/votes.sql`
- Regenerate: `api/internal/modules/reviews/store/gen/*`

**Interfaces:**
- Produces sqlc queries:
  - `ListCommentsByReviewIDs(ctx, reviewIDs []int64)` (`WHERE commentable_type = 'Post' AND commentable_id = ANY($1)`)
  - `ListTopCommentsNewest / ListTopCommentsOldest / ListTopCommentsTop(ctx, { CommentableType, CommentableID, Limit, Offset })`
  - `CountTopComments(ctx, { CommentableType, CommentableID })`
  - `CountAllComments(ctx, { CommentableType, CommentableID })`
  - `ListRepliesByParentIDs(ctx, parentIDs []int64)`
  - `CreateComment(ctx, { CommentableType, CommentableID, UserID, ParentID, Comment })`
  - `UpdateCommentBody(ctx, { ID, Comment })`
  - `GetCommentByID(ctx, id int64)`
  - `DeleteCommentByID(ctx, id int64)`
  - `ListUserVotedTargetIDs(ctx, { UserID, TargetType, TargetIDs })`
  - `SyncReviewCommentsCount(ctx, reviewID int64)` (counting `commentable_type = 'Post' AND commentable_id = $1`)

- [ ] **Step 1: Write `api/migrations/00007_polymorphic_comments.sql`**
  Add `commentable_type TEXT NOT NULL DEFAULT 'Post'`, `commentable_id BIGINT`, backfill from `review_id`, drop `review_id`, add `fk_comments_parent` (`ON DELETE CASCADE`), and create the 3 polymorphic/reply indexes (plus clean `-- +goose Down`).

- [ ] **Step 2: Apply migration `00007` to `ob_v2_dev` and `ob_v2_test`**
  Run goose up on both local databases and verify `\d comments` shows `commentable_type`, `commentable_id`, `parent_id` FK, and indexes.

- [ ] **Step 3: Update `comments.sql`, `reviews.sql`, `votes.sql` and run `sqlc generate`**
  Run: `cd api && go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.28.0 vet && go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.28.0 generate`
  Expected: Zero sqlc errors; updated `gen/comments.sql.go`, `gen/reviews.sql.go`, `gen/votes.sql.go`, `gen/querier.go`, `gen/models.go`.

- [ ] **Step 4: Commit migration & sqlc codegen**

---

### Task 2: Backfill Review Comments from `obook_prod_27_06_2022` → `ob_v2_dev`

**Files:**
- Modify: `api/internal/backfill/runner.go` (`migrateComments`)

**Interfaces:**
- Consumes: Task 1 polymorphic `comments` schema (`commentable_type`, `commentable_id`, `parent_id`).
- Produces: Idempotent `migrateComments` copying review comments from `Activity(trackable_type='Post')` and `Post`/`ProductReview`, synced `reviews.comments_count`, and reset `comments_id_seq` in `ob_v2_dev`.

- [ ] **Step 1: Update `migrateComments` in `api/internal/backfill/runner.go`**
  Query both direct `Post`/`ProductReview` comments and `Activity` comments joined with `activities WHERE trackable_type = 'Post'`, insert with `commentable_type = 'Post', commentable_id = review_id` using `OVERRIDING SYSTEM VALUE ... ON CONFLICT (id) DO NOTHING`, and sync `reviews.comments_count` + `comments_id_seq`.

- [ ] **Step 2: Run read-only dry-run check & execute comment backfill into `ob_v2_dev`**
  Copy matching review comments from `obook_prod_27_06_2022` into `ob_v2_dev`, sync `reviews.comments_count`, and reset `comments_id_seq`.

- [ ] **Step 3: Verify `ob_v2_dev` row counts & sequence**
  Run read-only `psql` check on `ob_v2_dev`: verify `COUNT(*) FROM comments` (> 0, matching valid reviews), `reviews.comments_count` sum matches `COUNT(*)`, and `last_value` of `comments_id_seq` >= `MAX(id)`.

- [ ] **Step 4: Verify `go build ./internal/backfill/...` & commit**

---

### Task 3: Polymorphic Go API (List/Sort/Paginate, 1-Level Reply, Edit, Delete, `voted_by_me`)

**Files:**
- Modify: `api/internal/modules/reviews/service/service.go`
- Modify: `api/internal/modules/reviews/service/comments.go`
- Modify: `api/internal/modules/reviews/service/feeds.go` (update `CommentableID` reference if needed)
- Modify: `api/internal/modules/reviews/handler/dto.go`
- Modify: `api/internal/modules/reviews/handler/review_handler.go`
- Modify: `api/internal/modules/reviews/handler/routes.go`
- Modify: `api/internal/modules/reviews/service/service_test.go`
- Modify: `api/internal/modules/reviews/handler/review_handler_test.go`

**Interfaces:**
- Consumes: Task 1 sqlc `gen.Querier` methods & `middleware.OptionalAuth`.
- Produces HTTP endpoints:
  - `GET /api/v1/comments?commentable_type=Post&commentable_id=<id>&sort=newest|oldest|top&page=1&per_page=10` (OptionalAuth)
  - `POST /api/v1/comments` (RequireAuth, 1-level reply enforcement)
  - `PATCH /api/v1/comments/:id` (RequireAuth, owner only)
  - `DELETE /api/v1/comments/:id` (RequireAuth, owner only, cascades replies + syncs count)

- [ ] **Step 1: Implement `ListComments`, 1-level `CreateComment`, `UpdateComment`, and updated `DeleteComment` in `service/comments.go`**
  Include `CommentThreadHydrated` (`CommentHydrated` + `Replies []CommentHydrated` + `VotedByMe bool` + `IsEdited bool`), batch reply hydration, batch user hydration, and batch `ListUserVotedTargetIDs` when `ActorFromContext` is present.

- [ ] **Step 2: Wire DTOs, handlers, and routes (`GET /comments`, `PATCH /comments/:id`)**
  Register `v1.GET("/comments", middleware.OptionalAuth(verifier), h.ListComments)` and `authed.PATCH("/comments/:id", h.UpdateComment)`.

- [ ] **Step 3: Add unit tests in `service_test.go` and `review_handler_test.go`**
  Cover: `ListComments` with sort + nested replies + `voted_by_me`, `CreateComment` 1-level normalization (replying to a reply attaches to root), `UpdateComment` owner vs forbidden, and `DeleteComment` owner vs forbidden.

- [ ] **Step 4: Run `cd api && go test -race -count=1 ./internal/modules/reviews/... && go build ./...` & commit**

---

### Task 4: Reusable Medium Responses UI (`CommentThread.tsx`) & Frontend Integration

**Files:**
- Modify: `web/src/app/_domains/reviews/types/index.ts`
- Modify: `web/src/app/_domains/reviews/apis/index.ts`
- Modify: `web/src/app/_domains/reviews/hooks/useReviews.ts`
- Modify: `web/src/app/_domains/reviews/components/CommentThread.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewDetailPage/ReviewDetailPage.tsx`
- Modify: `web/src/app/_domains/reviews/components/ReviewCard.tsx`
- Create: `web/src/app/_domains/reviews/__tests__/CommentThread.test.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewDetailPage/__tests__/ReviewDetailPage.test.tsx`
- Modify: `web/src/app/_domains/reviews/__tests__/ReviewCard.test.tsx`

**Interfaces:**
- Consumes: Task 3 endpoints (`GET /comments`, `POST /comments`, `PATCH /comments/:id`, `DELETE /comments/:id`, `POST /votes/toggle`) and shadcn/ui Radix `Dialog`, `Button`, `Avatar`, `Textarea`, `Skeleton`.
- Produces:
  - `CommentThread({ commentableType = "Post", commentableId, initialTotalCount, postId? })` (polymorphic reusable component with optional `postId` fallback for convenience).

- [ ] **Step 1: Update review types, `reviewsApi` (`getComments`, `updateComment`, `deleteComment`), and `useComments` hook**

- [ ] **Step 2: Build full Medium Responses `CommentThread.tsx`**
  - Expandable composer card (`Cmd/Ctrl + Enter`, Hủy / Phản hồi)
  - Sort selector (`Mới nhất` | `Cũ nhất` | `Hữu ích nhất`)
  - Comment row with relative Vietnamese timestamp, `(đã chỉnh sửa)` badge, optimistic Like/Vote button, Reply button (1-level, pre-fills `@Tên ` when replying to a reply), inline Edit mode, and Radix `Dialog` Delete confirmation
  - Collapsible 1-level replies rail (`border-l-2 border-[#F2F2F2]`, auto-collapses when > 2 replies)
  - `"Xem thêm bình luận"` pagination button

- [ ] **Step 3: Wire `<CommentThread commentableType="Post" commentableId={review.id} />` in `ReviewDetailPage.tsx` and `ReviewCard.tsx`**

- [ ] **Step 4: Write `CommentThread.test.tsx` and update `ReviewDetailPage.test.tsx` / `ReviewCard.test.tsx`**
  Test: listing comments + 1-level replies, creating a comment, replying to a reply (sends root `parent_id`), inline editing (`PATCH`), deleting via confirmation dialog (`DELETE`), and liking (`POST /votes/toggle`).

- [ ] **Step 5: Run full verification suite & commit**
  Run: `cd web && npm test && npm run typecheck && npm run lint && npm run build`
  Expected: All Vitest suites pass, zero TypeScript/ESLint errors, clean Next.js production build.
