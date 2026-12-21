# OBook Frontend Redesign (Medium Warm Paper) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign all 6 pages, shared layout/navigation, domain components, and shadcn/ui + Radix UI primitives in `web/` to deliver a Medium Warm Paper (`#F7F4ED` / `#FFFFFF`) editorial reading and writing experience.

**Architecture:** Establish Medium Warm Paper CSS custom properties and Vietnamese-ready `Lora` + `Inter` typography in `web/src/app/layout.tsx` and `globals.css`, upgrade `src/components/ui/*` to shadcn/ui backed by Radix UI primitives, redesign shared domain components around the Medium Story Row (`ReviewCard`), and rebuild all 6 pages around Medium's `max-w-[1192px]` 2-column reading/sidebar grid and `max-w-[740px]` distraction-free writing canvas.

**Tech Stack:** Next.js 16.4, React 19.3, Tailwind CSS v4, shadcn/ui, Radix UI (`radix-ui`), Lucide React, MobX, TanStack Query, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-medium-frontend-redesign-design.md`

## Global Constraints

- Scope strictly to `web/` (and `docs/superpowers/`); do not modify backend files or API contracts.
- Preserve all existing routes, Axios APIs, MobX stores, and TanStack Query hooks.
- Use light editorial palette only (`#F7F4ED` Warm Paper headers, `#FFFFFF` reading surfaces, `#242424` ink, `#6B6B6B` secondary, `#F2F2F2` hairlines, `#1A8917` Medium green, `#191919` dark pill) — no forced dark mode override.
- Load `Lora` (serif) and `Inter` (sans) via `next/font/google` with `subsets: ["latin", "vietnamese"]`.
- All Vitest tests (`npm test`), `npm run typecheck`, `npm run lint`, and `npm run build` must pass with zero errors.

## Review Focus

- Radix `Dialog` portal & backdrop close: `LoginModal` and `AddToLibraryModal` must open, close via Escape/backdrop/X button, and keep form submission working without breaking MobX `rootStore.isLoginModalOpen`.
- Radix `Tabs` controlled state: `HomePage`, `FeedPage`, and `ProfilePage` must switch active tabs via `value` + `onValueChange` (no legacy `active` prop left behind).
- `ReviewBookPage` accessibility & pre-fill: borderless Medium editor must still pre-fill existing review title/content/stars and match `getByRole("button", { name: /Cập nhật review/i })` and `getByDisplayValue(...)`.
- Mobile responsiveness on 2-column pages: `HomePage` and `ProfilePage` hide desktop right rail on `< lg` screens, so featured books and author bio must remain accessible on mobile viewports.
- Safe HTML prose rendering: `SafeReviewContent` must preserve `DOMPurify` sanitization and SSR stripping while applying editorial serif prose styling.

---

### Task 1: Medium Warm Paper Design Tokens, Typography & shadcn/ui + Radix Primitives

**Files:**
- Modify: `web/package.json` (install `radix-ui`)
- Create: `web/components.json`
- Modify: `web/src/app/layout.tsx`
- Modify: `web/src/app/globals.css`
- Modify: `web/src/components/ui/button.tsx`
- Modify: `web/src/components/ui/tabs.tsx`
- Modify: `web/src/components/ui/dialog.tsx`
- Modify: `web/src/components/ui/badge.tsx`
- Modify: `web/src/components/ui/card.tsx`
- Modify: `web/src/components/ui/input.tsx`
- Modify: `web/src/components/ui/textarea.tsx`
- Modify: `web/src/components/ui/avatar.tsx`
- Modify: `web/src/components/ui/skeleton.tsx`
- Create: `web/src/components/ui/separator.tsx`
- Test: `web/src/components/ui/__tests__/primitives.test.tsx`

**Interfaces:**
- Produces:
  - `Button` with variants `default | dark | destructive | outline | secondary | ghost | link` and `asChild?: boolean`
  - `Tabs`, `TabsList`, `TabsTrigger` (Radix `value` prop), `TabsContent`
  - `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogClose`
  - `Avatar` (preserving `{ src?, alt?, fallback, className? }` API backed by Radix Avatar)
  - `Badge`, `Card`, `CardHeader`, `CardTitle`, `CardContent`, `Input`, `Textarea`, `Skeleton`, `Separator`

- [ ] **Step 1: Install `radix-ui` in `web/`**
  Run: `cd web && npm install radix-ui`
  Expected: `radix-ui` added to `web/package.json` dependencies without peer errors.

- [ ] **Step 2: Write `web/src/components/ui/__tests__/primitives.test.tsx`**
  Test Radix `Tabs` switching (`onValueChange` called with new value), Radix `Dialog` rendering content when `open={true}` and calling `onOpenChange(false)` on Escape, and `Button` rendering `dark` and `default` Medium pill classes.

- [ ] **Step 3: Configure `web/components.json`, `web/src/app/layout.tsx`, and `web/src/app/globals.css`**
  Load `Lora` (`--font-lora`) and `Inter` (`--font-inter`) with `["latin", "vietnamese"]`; define all Medium Warm Paper CSS variables and `@theme inline` font/color tokens; set light editorial body defaults (`bg-white text-[#242424]`).

- [ ] **Step 4: Upgrade all shadcn/ui + Radix primitives in `web/src/components/ui/`**
  Implement Medium-styled `button.tsx`, `tabs.tsx`, `dialog.tsx`, `badge.tsx`, `card.tsx`, `input.tsx`, `textarea.tsx`, `avatar.tsx`, `skeleton.tsx`, and `separator.tsx`.

- [ ] **Step 5: Run primitive tests & commit**
  Run: `cd web && npx vitest run src/components/ui/__tests__/primitives.test.tsx`
  Expected: PASS. Commit changes cleanly.

---

### Task 2: Navigation, Editorial Shell & Shared Domain Components

**Files:**
- Modify: `web/src/app/(frontend)/layout.tsx`
- Modify: `web/src/app/(frontend)/_components/Navbar/Navbar.tsx`
- Modify: `web/src/app/_domains/search/components/SearchBar.tsx`
- Modify: `web/src/app/_domains/auth/components/LoginModal.tsx`
- Modify: `web/src/app/_domains/books/components/AddToLibraryModal.tsx`
- Modify: `web/src/app/_domains/books/components/BookCard.tsx`
- Modify: `web/src/app/_domains/books/components/BookCoverImage.tsx`
- Modify: `web/src/app/_domains/collections/components/CollectionCard.tsx`
- Modify: `web/src/app/_domains/collections/components/ShelfSelector.tsx`
- Modify: `web/src/app/_domains/reviews/components/SafeReviewContent.tsx`
- Modify: `web/src/app/_domains/reviews/components/VoteButton.tsx`
- Modify: `web/src/app/_domains/reviews/components/CommentThread.tsx`
- Modify: `web/src/app/_domains/reviews/components/ReviewCard.tsx`
- Test: `web/src/app/_domains/reviews/__tests__/ReviewCard.test.tsx`

**Interfaces:**
- Consumes: Task 1 UI primitives (`Button`, `Dialog`/`DialogContent`, `Badge`, `Avatar`, `Input`, `Textarea`, `Separator`).
- Produces:
  - `BookCard({ book, variant = "grid" }: { book: BookItem; variant?: "grid" | "compact" })`
  - `ReviewCard({ review }: { review: ReviewItem })` (Medium Story Row)
  - `Navbar`, `FrontendLayout`, `SearchBar`, `LoginModal`, `AddToLibraryModal`, `CollectionCard`, `ShelfSelector`, `VoteButton`, `CommentThread`, `SafeReviewContent`

- [ ] **Step 1: Write `web/src/app/_domains/reviews/__tests__/ReviewCard.test.tsx`**
  Test that `ReviewCard` renders author name, serif review title, sanitized content, book link/thumbnail when `review.book` is provided, and toggles `CommentThread` when clicking the comments button.

- [ ] **Step 2: Redesign `FrontendLayout`, `Navbar`, `SearchBar`, `LoginModal`, `AddToLibraryModal`**
  Full-bleed capable white shell with minimal editorial footer; sticky Medium navbar with serif **OBook** wordmark, pill search bar, and dark CTA; Radix `DialogContent` inside both modals.

- [ ] **Step 3: Redesign `ReviewCard`, `SafeReviewContent`, `VoteButton`, `CommentThread`, `BookCard`, `BookCoverImage`, `CollectionCard`, `ShelfSelector`**
  Implement Medium Story Row layout in `ReviewCard`, editorial serif prose in `SafeReviewContent`, clap-style flat `VoteButton`, clean Responses `CommentThread`, `grid`/`compact` variants on `BookCard`, and Medium Reading List `CollectionCard`.

- [ ] **Step 4: Run domain tests & commit**
  Run: `cd web && npx vitest run src/app/_domains`
  Expected: All domain tests (`ReviewCard`, `VoteButton`, `SafeReviewContent`, `BookCoverImage`, `authStore`) PASS. Commit changes cleanly.

---

### Task 3: HomePage & FeedPage (2-Column Medium Editorial Streams)

**Files:**
- Modify: `web/src/app/(frontend)/_components/HomePage/HomePage.tsx`
- Modify: `web/src/app/(frontend)/_components/FeedPage/FeedPage.tsx`

**Interfaces:**
- Consumes: Task 1 `Tabs`/`TabsList`/`TabsTrigger` (`value` prop), `Button`, `Badge`, `Skeleton`; Task 2 `ReviewCard`, `BookCard` (`variant="compact"` & `"grid"`), `CollectionCard`.

- [ ] **Step 1: Redesign `HomePage.tsx`**
  Full-width Warm Paper Hero (`#F7F4ED`, `border-b border-[#242424]`) with Lora headline and dark pill CTA; below it, `max-w-[1192px]` 2-column layout with 680px story feed (`useFeeds` + Radix underline tabs) on left, sticky 320px right sidebar with Staff Picks books (`useBooksList` + compact underline tabs) & Recommended Collections (`useCollections`), plus mobile horizontal book strip (`lg:hidden`).

- [ ] **Step 2: Redesign `FeedPage.tsx`**
  White reading canvas in `max-w-[1192px]` 2-column layout: 680px editorial feed with sticky underline tabs (`latest` | `most_favorited`) + sticky right discovery sidebar (trending books + featured collections).

- [ ] **Step 3: Verify & commit**
  Run: `cd web && npm run typecheck`
  Expected: No errors in `HomePage.tsx` or `FeedPage.tsx`. Commit changes cleanly.

---

### Task 4: BookDetailPage & ReviewBookPage (Editorial Book Page & Distraction-Free Editor)

**Files:**
- Modify: `web/src/app/(frontend)/_components/BookDetailPage/BookDetailPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewBookPage/ReviewBookPage.tsx`
- Test: `web/src/app/(frontend)/_components/ReviewBookPage/__tests__/ReviewBookPage.test.tsx`

**Interfaces:**
- Consumes: Task 1 `Button`, `Badge`, `Skeleton`, `Separator`; Task 2 `BookCoverImage`, `ReviewCard`, `ShelfSelector`.

- [ ] **Step 1: Redesign `BookDetailPage.tsx`**
  Full-width Warm Paper editorial header (`#F7F4ED`, `max-w-[1000px]` inner container) with book cover, Lora title, author, rating/reader stats, description, pill action bar (`Viết Review` green, `Thêm vào thư viện` dark, `ShelfSelector`), and collection pills; below it, centered `max-w-[680px]` community review story stream.

- [ ] **Step 2: Redesign `ReviewBookPage.tsx`**
  Distraction-free Medium writing canvas (`max-w-[740px]`): minimal top bar with back link, status label, and Medium green submit pill (`Đăng review` / `Cập nhật review`), interactive 5-star selector (`aria-label="${star} sao"`), borderless Lora title input, and borderless Lora prose textarea.

- [ ] **Step 3: Run `ReviewBookPage` test & commit**
  Run: `cd web && npx vitest run src/app/(frontend)/_components/ReviewBookPage/__tests__/ReviewBookPage.test.tsx`
  Expected: PASS. Commit changes cleanly.

---

### Task 5: CollectionDetailPage, ProfilePage & Full Verification

**Files:**
- Modify: `web/src/app/(frontend)/_components/CollectionDetailPage/CollectionDetailPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ProfilePage/ProfilePage.tsx`

**Interfaces:**
- Consumes: Task 1 `Tabs`/`TabsList`/`TabsTrigger`, `Avatar`, `Button`, `Badge`, `Skeleton`; Task 2 `BookCard`, `BookCoverImage`, `CollectionCard`, `ReviewCard`, `VoteButton`, `AddToLibraryModal`.

- [ ] **Step 1: Redesign `CollectionDetailPage.tsx`**
  Warm Paper editorial header (`#F7F4ED`) with uppercase label, Lora title, description, and count pill; clean editorial book grid below with minimal `VoteButton` footer.

- [ ] **Step 2: Redesign `ProfilePage.tsx`**
  Medium 2-column Author Profile (`max-w-[1192px]`): left 680px column with Lora author heading + Radix underline tabs (`library` | `collections` | `reviews`) + content; right sticky 320px author bio rail with `88px` avatar, bio, stats, and owner green pill CTA; compact mobile bio header (`lg:hidden`).

- [ ] **Step 3: Commit pages & run full verification suite**
  Run: `cd web && npm test && npm run typecheck && npm run lint && npm run build`
  Expected: All Vitest tests pass, zero TypeScript errors, zero ESLint errors, clean production Next.js build.
