# OBook Frontend Redesign — Medium Warm Paper Editorial Spec

**Date:** 2026-12-21  
**Branch:** `feat/redesign-frontend-medium`  
**Scope:** `web/` (Next.js 16, React 19, Tailwind CSS v4, shadcn/ui + Radix UI, MobX, TanStack Query)

---

## 1. Goals & Constraints

### Goals
- Redesign all 6 pages, shared layout/navigation, domain components, and UI primitives in `web/` to follow the editorial aesthetic, reading ergonomics, and writing tone of **Medium** (`medium.com/blog` + Medium's warm paper landing tone).
- Reframe OBook as a calm, content-first book review & reading blog platform where reviews read like editorial stories and writing feels distraction-free.
- Upgrade `src/components/ui/*` to **shadcn/ui + Radix UI** primitives tailored 100% to the Medium Warm Paper visual language.

### Constraints & Non-Goals
- **No backend / API contract changes:** Keep all existing routes, Axios endpoints, MobX stores, and TanStack Query hooks intact.
- **No forced dark mode:** Use a consistent light editorial reading surface (`#FFFFFF` + `#F7F4ED` Warm Paper headers) so prose contrast and paper feel remain faithful to Medium.
- **Preserve Vietnamese UI copy & existing tests:** All Vitest suites (`ReviewBookPage`, `BookCoverImage`, `SafeReviewContent`, `VoteButton`, `authStore`, `RootStore`) must pass, along with `npm run typecheck`, `npm run lint`, and `npm run build`.
- **Keep working tree clean:** Do not stage or modify unrelated files outside `web/` and `docs/superpowers/`.

---

## 2. Design System — Medium Warm Paper

### 2.1 Color Tokens (`web/src/app/globals.css`)
Defined as CSS custom properties in `:root` and mapped via Tailwind CSS v4 `@theme inline`:

| Token | Hex | Usage |
|---|---|---|
| `--surface-paper` | `#F7F4ED` | Warm paper bands: Home hero, Book Detail header, Collection header |
| `--surface-base` | `#FFFFFF` | Primary reading surface, feeds, writing canvas, modals |
| `--surface-subtle` | `#F9F9F9` | Pill search input, comment blocks, subtle reading list cards |
| `--surface-pill` | `#F2F2F2` | Topic/collection pills, hover backgrounds |
| `--ink-primary` | `#242424` | Headlines, body prose, active tab text |
| `--ink-secondary` | `#6B6B6B` | Author metadata, dates, subtitles, secondary actions |
| `--ink-muted` | `#999999` | Input placeholders, subtle dividers/icons |
| `--border-hairline` | `#F2F2F2` | Horizontal story separators, navbar bottom border, sidebar rail |
| `--border-subtle` | `#E6E6E6` | Input borders, dropdown menus, Warm Paper section border |
| `--border-strong` | `#242424` | Active underline tab indicator, Hero masthead rule |
| `--accent-green` | `#1A8917` | Primary publishing/save actions (Publish review, Add book, Vote active) |
| `--accent-green-hover` | `#156D12` | Hover state for primary green CTAs |
| `--accent-dark` | `#191919` | Editorial CTA pills (Sign in / Start reading / Add to library) |
| `--accent-dark-hover` | `#000000` | Hover state for dark CTAs |

### 2.2 Typography (`web/src/app/layout.tsx`)
Loaded via `next/font/google` with `subsets: ["latin", "vietnamese"]`:
- **Editorial Serif (`Lora`, `--font-lora` → `--font-serif`):**
  - Brand wordmark (`OBook`), Hero headline, page titles, review headlines (`20px–22px`, bold, tight tracking), Book/Collection/Profile display titles (`30px–40px`), and long-form review body prose (`17px–18px`, `line-height: 1.75`, `#242424`).
- **UI Sans (`Inter`, `--font-inter` → `--font-sans`):**
  - Navbar links, search bar, tabs, buttons, form labels, author bylines, timestamps, badges, and sidebar metadata.

### 2.3 UI Primitives (`web/src/components/ui/*`) — shadcn/ui + Radix UI
Install the required Radix primitives (`radix-ui` unified package or `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-avatar`, `@radix-ui/react-slot`, `@radix-ui/react-separator`) and configure `components.json` for Tailwind v4 + React 19. Customize every primitive directly to match Medium:
- **`button.tsx`:** `rounded-full` Medium pill silhouette by default; variants: `default` (`#1A8917` green), `dark` (`#191919` charcoal), `outline` (subtle `#E6E6E6` border), `secondary` (`#F2F2F2`), `ghost`, `destructive`, `link`. Supports `asChild` via Radix `Slot`.
- **`tabs.tsx`:** Built on Radix `Tabs` (`Root`, `List`, `Trigger`, `Content`). Styled as **Medium Underline Tabs**: transparent horizontal bar with `border-b border-[#F2F2F2]`, `TabsTrigger` uses `value` prop with `data-[state=active]:text-[#242424] data-[state=active]:border-b data-[state=active]:border-[#242424]`.
- **`dialog.tsx`:** Built on Radix `Dialog` (`Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogClose`). Clean white editorial modal (`rounded-xl`, `p-8`, subtle backdrop `bg-black/40`, native Escape/focus trap/scroll lock).
- **`badge.tsx`:** Medium Topic Pill (`rounded-full bg-[#F2F2F2] text-[#242424] px-3 py-1 text-xs font-normal`).
- **`card.tsx`:** Flat editorial container (`bg-white border border-[#F2F2F2] rounded-lg`, no heavy drop shadows).
- **`input.tsx` & `textarea.tsx`:** Clean `#242424` focus ring, `#E6E6E6` border, optional borderless editorial styling via `className`.
- **`avatar.tsx`:** Radix `Avatar` (`Avatar`, `AvatarImage`, `AvatarFallback`) with clean wrapper compatibility for existing `{ src, fallback, className }` usage.
- **`skeleton.tsx` & `separator.tsx`:** Hairline `#F2F2F2` separator and soft `#F2F2F2` pulse skeleton.

---

## 3. Navigation, Layout & Shared Domain Components

### 3.1 `Navbar` & `FrontendLayout`
- **`Navbar` (`web/src/app/(frontend)/_components/Navbar/Navbar.tsx`):**
  - Sticky `h-16` bar, `bg-white/95 backdrop-blur`, `border-b border-[#F2F2F2]`.
  - Left: Serif wordmark **OBook** (`font-serif text-2xl font-bold tracking-tight text-[#242424]`) + pill `SearchBar` (`rounded-full bg-[#F9F9F9]`).
  - Right: Minimal links (`Khám phá` → `/`, `Bảng tin` → `/feeds`).
    - Authenticated: Clean user avatar + name pill linking to `/users/[slug]` + subtle logout icon button.
    - Guest: Text button `Đăng nhập` + dark pill CTA `Bắt đầu đọc` (both open `LoginModal`).
- **`FrontendLayout` (`web/src/app/(frontend)/layout.tsx`):**
  - White page canvas (`bg-white text-[#242424]`).
  - Removes the rigid `max-w-6xl px-4 py-8` wrapper around `{children}` so pages can render full-bleed `#F7F4ED` Warm Paper headers while constraining reading content to `max-w-[1192px]` or `max-w-[680px]` internally.
  - Adds a minimal Medium-style footer (`border-t border-[#F2F2F2]`, `py-6`, muted links).

### 3.2 Domain Components
- **`ReviewCard` (`web/src/app/_domains/reviews/components/ReviewCard.tsx`) — Medium Story Row:**
  - Borderless article row separated by `border-b border-[#F2F2F2] py-7 last:border-b-0`.
  - **Byline:** `24px` Avatar + author name (`#242424`) + `·` + formatted Vietnamese date (`#6B6B6B`) + optional `trong <Book Name>` link.
  - **Body (flex row with optional right thumbnail):**
    - Left: Serif title (`font-serif text-xl sm:text-[22px] font-bold leading-snug text-[#242424]`), followed by `SafeReviewContent` (editorial serif prose).
    - Right (when `review.book` exists): Compact book cover thumbnail (`w-20 sm:w-24 shrink-0`) linking to the book page.
  - **Footer action bar:** Subtle star rating (`★ 5/5` in muted ink/warm amber star), minimal `VoteButton`, and comments toggle button expanding `CommentThread`.
- **`SafeReviewContent` (`web/src/app/_domains/reviews/components/SafeReviewContent.tsx`):**
  - Preserves exact `DOMPurify` allowlist and SSR fallback; updates default typography to editorial serif prose (`font-serif text-[16px] leading-[1.75] text-[#242424]`).
- **`BookCard` (`web/src/app/_domains/books/components/BookCard.tsx`):**
  - Supports `variant?: "grid" | "compact"` (default `"grid"`).
  - `"grid"`: Clean cover image (`aspect-[2/3]`, crisp subtle border), serif title, muted author, `★ rating · readers` footer — no SaaS hover lift.
  - `"compact"`: Horizontal Medium *Staff Picks* row (mini cover `w-11` + serif title + author + rating) for sidebars.
- **`CollectionCard` (`web/src/app/_domains/collections/components/CollectionCard.tsx`):**
  - Curated Reading List style: subtle `#F9F9F9` surface or hairline card, serif collection name, 2-line muted description, book count pill.
- **`SearchBar` (`web/src/app/_domains/search/components/SearchBar.tsx`):**
  - Rounded pill input (`rounded-full bg-[#F9F9F9] border-transparent focus:border-[#E6E6E6] focus:bg-white`), clean dropdown with book title + author.
- **`VoteButton`, `CommentThread`, `LoginModal`, `AddToLibraryModal`, `ShelfSelector`:**
  - Styled to match Medium Warm Paper: borderless/subtle clap-like `VoteButton` (preserving existing props and `VoteButton.test.tsx`), clean Medium Responses `CommentThread`, centered serif-titled `LoginModal` & `AddToLibraryModal` using Radix `DialogContent`, and refined pill `ShelfSelector`.

---

## 4. Page-by-Page Redesign

### 4.1 `HomePage` (`/`)
- **Warm Paper Hero (`bg-[#F7F4ED] border-b border-[#242424]`):**
  - Compact vertical padding (`py-12 sm:py-16`), `max-w-[1192px] mx-auto px-6`.
  - Display `Lora` headline (*"Nơi những trang sách hóa thành câu chuyện."*), concise subtitle, dark pill CTA `Khám phá bảng tin` (`/feeds`), and secondary sign-in CTA for guests.
- **2-Column Medium Body (`max-w-[1192px] mx-auto px-6 py-10`):**
  - **Left Reading Column (`flex-1 max-w-[680px]`):**
    - Sticky underline tabs for feed sorting (`Mới nhất` | `Yêu thích nhất`) backed by `useFeeds(feedSort)`.
    - Stream of `ReviewCard` Medium Story Rows + `Xem tất cả bài viết →` link to `/feeds`.
  - **Mobile Book Discovery (`lg:hidden`):** Clean horizontal scrollable strip of featured books above or interleaved so mobile users still browse books effortlessly.
  - **Right Sticky Sidebar (`hidden lg:block w-[320px] xl:w-[360px] shrink-0 border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-10`):**
    - **Sách nổi bật (Staff Picks):** Compact underline tabs (`Mới` | `Phổ biến` | `Thịnh hành` via `useBooksList(filter)`) rendering up to 5 `BookCard variant="compact"` items.
    - **Bộ sưu tập đề xuất:** Curated topic pills / links from `useCollections()`.

### 4.2 `FeedPage` (`/feeds`)
- White reading canvas, 2-column Medium layout (`max-w-[1192px] mx-auto px-6 py-10`):
  - **Left (`flex-1 max-w-[680px]`):** Serif heading *"Bảng tin cộng đồng"* + underline tabs (`Mới nhất` | `Yêu thích nhất`) + full `ReviewCard` story stream.
  - **Right Sticky Sidebar (`hidden lg:block w-[320px] border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-8`):** Trending books (`useBooksList("trending")`) + featured collections (`useCollections()`).

### 4.3 `BookDetailPage` (`/books/[slug]`)
- **Warm Paper Editorial Header (`bg-[#F7F4ED] border-b border-[#E6E6E6]`):**
  - `max-w-[1000px] mx-auto px-6 py-10 sm:py-12`, grid `md:grid-cols-[200px_1fr] gap-8 sm:gap-10`.
  - Crisp book cover on left; right column has serif title (`text-3xl sm:text-4xl font-serif font-bold`), author, clean rating/reader stats, readable book description, pill action bar (`Viết Review` green pill, `Thêm vào thư viện` dark pill, `ShelfSelector`), and collection topic pills.
- **Reviews Reading Section (`max-w-[680px] mx-auto px-6 py-10`):**
  - Serif section heading *"Bài viết & Đánh giá ({count})"* + `ReviewCard` story rows + refined editorial empty state with link to write the first review.

### 4.4 `ReviewBookPage` (`/books/[slug]/review`)
- **Distraction-Free Medium Writing Canvas (`max-w-[740px] mx-auto px-6 py-10`):**
  - Top bar: back link to book (`/books/[slug]`), editorial state label (`Chỉnh sửa bài viết` / `Viết review mới`), and Medium Green pill submit button (`Đăng review` / `Cập nhật review`).
  - Subtle book context chip (`Đang viết về: <Book Name>`) + minimal 5-star interactive rating selector (preserving `aria-label="${star} sao"`).
  - Borderless `Lora` serif title input (`text-3xl sm:text-4xl font-serif font-bold placeholder:text-[#B3B3B3]`).
  - Borderless `Lora` serif content textarea (`text-lg leading-[1.8] min-h-[320px] placeholder:text-[#B3B3B3]`, `required`).
  - Preserves all form state, edit hydration, validation, and `ReviewBookPage.test.tsx` assertions.

### 4.5 `CollectionDetailPage` (`/collections/[slug]`)
- **Warm Paper Editorial Header (`bg-[#F7F4ED] border-b border-[#E6E6E6]`):**
  - `max-w-[1000px] mx-auto px-6 py-10`: uppercase tracking label *"BỘ SƯU TẬP SÁCH"*, serif title, description, book count pill.
- **Book List (`max-w-[1000px] mx-auto px-6 py-10`):**
  - Clean 2–5 column responsive grid of editorial book items with `VoteButton` footer.

### 4.6 `ProfilePage` (`/users/[slug]`)
- **2-Column Medium Author Profile (`max-w-[1192px] mx-auto px-6 py-10`):**
  - **Mobile Author Bio (`lg:hidden`):** Clean compact header with Avatar, name, bio, and owner CTA above tabs.
  - **Left (`flex-1 max-w-[680px]`):** Large serif author name (`hidden lg:block`), Medium underline tabs (`Thư viện cá nhân`, `Bộ sưu tập & Kệ`, `Reviews`) with counts, and corresponding content views (`BookCard` grid, `CollectionCard` list, `ReviewCard` story stream).
  - **Right Sticky Author Bio Rail (`hidden lg:block w-[320px] border-l border-[#F2F2F2] pl-10 sticky top-24 self-start space-y-5`):** `88px` Avatar, author name, bio (`about`), subtle stats line, and green pill `Thêm sách vào thư viện` button when `isOwner`.

---

## 5. Verification Plan

1. **Automated Unit Tests:** Run `cd web && npm test` — all 6 existing test suites must pass (updating any test helper only if required by Radix `Dialog`/`Tabs` portal/ARIA semantics, without weakening assertions).
2. **Static Verification:** Run `cd web && npm run typecheck && npm run lint && npm run build` — zero TypeScript, ESLint, or Next.js build errors.
3. **Visual / Responsive Review:** Verify Warm Paper headers, 2-column desktop sticky sidebars, mobile fallbacks, underline tabs, Medium Story Rows, and distraction-free editor layout.
