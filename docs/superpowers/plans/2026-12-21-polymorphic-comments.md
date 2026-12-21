# Polymorphic Comment System (Dedicated Module) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the Go DB `comments` table to Rails-style polymorphic (`commentable_type`, `commentable_id`, `parent_id`), backfill all review comments from `obook_prod_27_06_2022` into `ob_v2_dev`, extract a dedicated `api/internal/modules/comments/` Go module (list/sort/paginate, create, 1-level reply, edit, delete, `voted_by_me`), and build a dedicated `web/src/app/_domains/comments/` frontend domain with Medium Responses UI/UX.

**Architecture:** Apply goose migration `00007_polymorphic_comments.sql` and configure a dedicated `comments` entry in `api/sqlc.yaml`; create `api/internal/modules/comments/` decoupled via `contracts.CommentTargetHook` (with `reviews` plugging in the `"Post"` hook for existence checks & `comments_count` sync) and wire it in `api/internal/app/api.go`; update `api/internal/backfill/runner.go` and copy the ~1,670 review comments from `obook_prod_27_06_2022` into `ob_v2_dev`; and build a reusable `@domain/comments` (`CommentThread`, `commentsApi`, `useComments`) consumed by `ReviewDetailPage` and `ReviewCard`.

**Tech Stack:** Go 1.24+, Gin, pgx/v5, sqlc, Goose, PostgreSQL (`obook_prod_27_06_2022` & `ob_v2_dev`), Next.js 16.4, React 19, TanStack Query, MobX, shadcn/ui + Radix UI, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-polymorphic-comments-design.md`

## Global Constraints

- Keep `obook_prod_27_06_2022` 100% read-only; copy **only review comments** (`Activity` with `trackable_type = 'Post'` + direct `Post`/`ProductReview`, normalized to `commentable_type = 'Post'`), skipping `Request`, null-trackable `Activity`, and `Collection`.
- Enforce **1-level reply depth maximum**: replying to a child reply attaches to its root `parent_id` and validates matching `(commentable_type, commentable_id)`.
- Keep `api/internal/modules/comments/` decoupled from `reviews` (no cross-module package import — use `contracts.CommentTargetHook`) and keep `web/src/app/_domains/comments/` decoupled so any future feature (`Book`, `Collection`, `Article`) can drop in `<CommentThread commentableType="..." commentableId={...} />`.
- Do not modify or commit `api/config/settings/development.yml` or any `.env` files.
- All Go tests (`go test -race -count=1 ./internal/modules/comments/... ./internal/modules/reviews/...`), Go build (`go build ./...`), Vitest (`npm test`), TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and Next.js build (`npm run build`) must pass.

## Review Focus

- **Replying to a child reply (2nd-level attempt):** Backend must normalize `parent_id` to the root comment ID and reject cross-target `parent_id` so thread depth never exceeds 1 level.
- **Deleting a parent comment with replies:** `ON DELETE CASCADE` on `parent_id` must remove all child replies and the `"Post"` `OnCountChanged` hook must update `reviews.comments_count` accurately.
- **`voted_by_me` for unauthenticated vs authenticated callers:** `GET /api/v1/comments` using `OptionalAuth` must return `voted_by_me: false` for guests and accurate `true/false` for logged-in users on both parent comments and child replies.
- **Post-backfill sequence & counter integrity:** After copying legacy IDs with `OVERRIDING SYSTEM VALUE`, `comments_id_seq` must be reset above `MAX(id)` so the next `POST /api/v1/comments` succeeds cleanly, and `reviews.comments_count` matches actual rows.
- **Clean module boundaries:** Removing `POST /comments` and `DELETE /comments/:id` from `reviews` while registering them in `comments` must not cause duplicate Gin route panics or break `reviews` unit tests.

---

### Task 1: Polymorphic Comments Migration (`00007`) & `comments` sqlc Setup

**Files:**
- Create: `api/migrations/00007_polymorphic_comments.sql`
- Modify: `api/sqlc.yaml` (add `internal/modules/comments/store/queries` → `internal/modules/comments/store/gen`)
- Create: `api/internal/modules/comments/store/queries/comments.sql`
- Modify: `api/internal/modules/reviews/store/queries/comments.sql` (update `ListCommentsByReviewIDs` to query `commentable_type = 'Post' AND commentable_id = ANY($1)`)
- Modify: `api/internal/modules/reviews/store/queries/reviews.sql` (update `SyncReviewCommentsCount` to count `WHERE commentable_type = 'Post' AND commentable_id = $1`)
- Regenerate: `api/internal/modules/comments/store/gen/*` and `api/internal/modules/reviews/store/gen/*`

**Interfaces:**
- Produces `comments/store/gen` sqlc queries:
  - `ListTopCommentsNewest / ListTopCommentsOldest / ListTopCommentsTop(ctx, { CommentableType, CommentableID, Limit, Offset })`
  - `CountTopComments(ctx, { CommentableType, CommentableID })`
  - `CountAllComments(ctx, { CommentableType, CommentableID })`
  - `ListRepliesByParentIDs(ctx, parentIDs []int64)`
  - `CreateComment(ctx, { CommentableType, CommentableID, UserID, ParentID, Comment })`
  - `UpdateCommentBody(ctx, { ID, Comment })`
  - `GetCommentByID(ctx, id int64)`
  - `DeleteCommentByID(ctx, id int64)`
  - `ListUserVotedCommentIDs(ctx, { UserID, CommentIDs })`

- [ ] **Step 1: Write `api/migrations/00007_polymorphic_comments.sql` and apply to `ob_v2_dev` & `ob_v2_test`**
  Convert `review_id` → `commentable_type` + `commentable_id`, add `fk_comments_parent` (`ON DELETE CASCADE`), and create the 3 polymorphic/reply indexes.

- [ ] **Step 2: Configure `api/sqlc.yaml`, write `comments/store/queries/comments.sql`, update `reviews` SQL queries, and run `sqlc generate`**
  Run: `cd api && go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.28.0 vet && go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.28.0 generate`
  Expected: Zero sqlc errors; generated `comments/store/gen/` and updated `reviews/store/gen/`.

- [ ] **Step 3: Commit migration & sqlc codegen**

---

### Task 2: Backfill Review Comments from `obook_prod_27_06_2022` → `ob_v2_dev`

**Files:**
- Modify: `api/internal/backfill/runner.go` (`migrateComments`)

**Interfaces:**
- Consumes: Task 1 polymorphic `comments` schema (`commentable_type`, `commentable_id`, `parent_id`).
- Produces: Idempotent `migrateComments` copying review comments from `Activity(trackable_type='Post')` + `Post`/`ProductReview`, synced `reviews.comments_count`, and reset `comments_id_seq` in `ob_v2_dev`.

- [ ] **Step 1: Update `migrateComments` in `api/internal/backfill/runner.go`**
  Query both direct `Post`/`ProductReview` comments and `Activity` comments joined with `activities WHERE trackable_type = 'Post'`, insert with `commentable_type = 'Post', commentable_id = review_id` (`OVERRIDING SYSTEM VALUE ... ON CONFLICT (id) DO NOTHING`), and sync `reviews.comments_count` + `comments_id_seq`.

- [ ] **Step 2: Run comment backfill from `obook_prod_27_06_2022` → `ob_v2_dev` and verify counts & sequence**
  Verify `ob_v2_dev` has copied review comments, `reviews.comments_count` matches actual rows, and `comments_id_seq` >= `MAX(id)`.

- [ ] **Step 3: Verify `go build ./internal/backfill/...` & commit**

---

### Task 3: Dedicated Go Module `api/internal/modules/comments/` & `reviews` Cleanup

**Files:**
- Create: `api/internal/contracts/comments.go` (`CommentTargetHook` interface)
- Create: `api/internal/modules/comments/module.go`
- Create: `api/internal/modules/comments/service/service.go`
- Create: `api/internal/modules/comments/service/comments.go` (`ListComments`, `CreateComment` with 1-level enforcement, `UpdateComment`, `DeleteComment`)
- Create: `api/internal/modules/comments/service/service_test.go`
- Create: `api/internal/modules/comments/handler/dto.go`
- Create: `api/internal/modules/comments/handler/comment_handler.go`
- Create: `api/internal/modules/comments/handler/routes.go`
- Create: `api/internal/modules/comments/handler/comment_handler_test.go`
- Modify: `api/internal/modules/reviews/module.go` (expose `CommentTargetHook()` for `"Post"`)
- Modify: `api/internal/modules/reviews/handler/routes.go` & `review_handler.go` (remove moved `POST /comments` & `DELETE /comments/:id`)
- Modify: `api/internal/modules/reviews/service/feeds.go` (use `c.CommentableID` instead of `c.ReviewID`)
- Modify: `api/internal/modules/reviews/handler/dto.go` (use `c.Comment.CommentableType` / `c.Comment.CommentableID`)
- Modify: `api/internal/app/api.go` (wire `commentsMod` with `reviewsMod.CommentTargetHook()` and register `commentsMod.RegisterRoutes(v1, authMod.TokenVerifier())`)

**Interfaces:**
- Produces HTTP endpoints owned by `comments` module:
  - `GET /api/v1/comments?commentable_type=Post&commentable_id=<id>&sort=newest|oldest|top&page=1&per_page=10` (OptionalAuth)
  - `POST /api/v1/comments` (RequireAuth, 1-level reply enforcement)
  - `PATCH /api/v1/comments/:id` (RequireAuth, owner only)
  - `DELETE /api/v1/comments/:id` (RequireAuth, owner only, cascades replies + calls target hook)

- [ ] **Step 1: Define `contracts.CommentTargetHook` and implement `api/internal/modules/comments/` (`service`, `handler`, `module.go`)**

- [ ] **Step 2: Expose `reviewsMod.CommentTargetHook()`, remove old comment routes from `reviews`, and wire `commentsMod` in `api/internal/app/api.go`**

- [ ] **Step 3: Write unit tests in `comments/service/service_test.go` and `comments/handler/comment_handler_test.go`**
  Cover: `ListComments` (sort, nested 1-level replies, `voted_by_me`), `CreateComment` (1-level reply normalization + cross-target rejection), `UpdateComment` (owner vs forbidden), and `DeleteComment` (owner vs forbidden + hook call).

- [ ] **Step 4: Run `cd api && go test -race -count=1 ./internal/modules/comments/... ./internal/modules/reviews/... && go build ./...` & commit**

---

### Task 4: Dedicated Frontend Domain `web/src/app/_domains/comments/` (Medium Responses UI)

**Files:**
- Create: `web/src/app/_domains/comments/types/index.ts`
- Create: `web/src/app/_domains/comments/apis/index.ts`
- Create: `web/src/app/_domains/comments/hooks/useComments.ts`
- Create: `web/src/app/_domains/comments/components/CommentThread.tsx`
- Create: `web/src/app/_domains/comments/index.ts`
- Create: `web/src/app/_domains/comments/__tests__/CommentThread.test.tsx`
- Modify: `web/src/app/_domains/reviews/components/CommentThread.tsx` (re-export wrapper or remove and update callers)
- Modify: `web/src/app/_domains/reviews/components/ReviewCard.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewDetailPage/ReviewDetailPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewDetailPage/__tests__/ReviewDetailPage.test.tsx`
- Modify: `web/src/app/_domains/reviews/__tests__/ReviewCard.test.tsx`

**Interfaces:**
- Consumes: Task 3 `comments` module endpoints (`GET /comments`, `POST /comments`, `PATCH /comments/:id`, `DELETE /comments/:id`) + `POST /votes/toggle` + shadcn/ui Radix `Dialog`, `Button`, `Avatar`, `Textarea`, `Skeleton`.
- Produces `@domain/comments`:
  - `commentsApi` (`list`, `create`, `update`, `remove`)
  - `useComments(commentableType, commentableId, sort, page)`
  - `<CommentThread commentableType="Post" commentableId={id} initialTotalCount={count} />`

- [ ] **Step 1: Create `types/index.ts`, `apis/index.ts`, `hooks/useComments.ts`, and `index.ts` in `web/src/app/_domains/comments/`**

- [ ] **Step 2: Build full Medium Responses `web/src/app/_domains/comments/components/CommentThread.tsx`**
  Expandable composer (`Cmd/Ctrl + Enter`, Hủy / Phản hồi), sort selector (`Mới nhất` | `Cũ nhất` | `Hữu ích nhất`), relative Vietnamese timestamps, `(đã chỉnh sửa)` label, optimistic Like/Vote button, 1-level Reply composer (auto `@Tên` when replying to a reply, collapses when > 2 replies), inline Edit mode, Radix `Dialog` Delete confirmation, and `"Xem thêm bình luận"` pagination.

- [ ] **Step 3: Wire `@domain/comments` `CommentThread` into `ReviewDetailPage.tsx` and `ReviewCard.tsx`**

- [ ] **Step 4: Write `CommentThread.test.tsx` and update `ReviewDetailPage.test.tsx` / `ReviewCard.test.tsx`**
  Test: listing comments + 1-level replies, creating a comment, replying to a reply (sends root `parent_id`), inline editing (`PATCH`), deleting via confirmation dialog (`DELETE`), and liking (`POST /votes/toggle`).

- [ ] **Step 5: Run full verification suite & commit**
  Run: `cd web && npm test && npm run typecheck && npm run lint && npm run build`
  Expected: All Vitest suites pass, zero TypeScript/ESLint errors, clean Next.js production build.
