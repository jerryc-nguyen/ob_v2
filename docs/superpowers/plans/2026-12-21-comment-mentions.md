# Comment @Mentions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add full-stack `@mention` tagging to the polymorphic `comments` module (DB table `comment_mentions`, Go mention search + extraction API, and React 19 `react-mentions-ts` UI with clickable `/users/[slug]` links).

**Spec:** `docs/superpowers/specs/2026-12-21-comment-mentions-design.md`

---

### Task 1: Migration `00008_create_comment_mentions.sql` & sqlc Codegen
- Create `api/migrations/00008_create_comment_mentions.sql` and apply to `ob_v2_dev` & `ob_v2_test`.
- Add `SearchUsersByQuery` and `GetUsersBySlugs` to `api/internal/modules/auth/store/queries/users.sql`.
- Add `ListThreadParticipantUserIDs`, `ListMentionsByCommentIDs`, `DeleteMentionsByCommentID`, `InsertCommentMention` to `api/internal/modules/comments/store/queries/comments.sql`.
- Run `sqlc vet && sqlc generate`.

### Task 2: Go Mention Search, Extraction & Persistence (`auth` + `comments`)
- Extend `contracts.UserReader` with `SearchByQuery` and `GetBySlugs`; implement in `auth/public.go`.
- Add `SearchMentions` and mention parsing/syncing in `comments/service/` (`mentions.go` + `comments.go`).
- Expose `GET /api/v1/comments/mentions` in `comments/handler/` and include `mentions` on `CommentDTO`.
- Update unit tests in `comments/service/service_test.go`, `comments/handler/comment_handler_test.go`, and any `UserReader` mocks across modules; verify `go test -race ./... && go build ./...`.

### Task 3: Frontend `react-mentions-ts` UI (`@domain/comments`)
- Install `react-mentions-ts` in `web/`.
- Add `commentsApi.searchMentions` and `mentions?: CommentUser[]` type.
- Build `CommentBody.tsx` (safe regex mention renderer) and `MentionTextarea.tsx` (`react-mentions-ts` styled in Medium Warm Paper).
- Wire into `CommentThread.tsx` (composer, 1-level reply with `@[Name](slug) ` pre-fill, inline edit).
- Add unit tests in `CommentBody.test.tsx` and update `CommentThread.test.tsx`; verify `npm test && npm run typecheck && npm run lint && npm run build`.
