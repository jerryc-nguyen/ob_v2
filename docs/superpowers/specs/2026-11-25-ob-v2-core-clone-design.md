# OB_V2 Core Clone Design Document

**Date:** 2026-11-25  
**Workspace:** `/Users/nhan2015/learning/ob_v2` (`api/` and `web/`)  
**Reference Codebases:**
- Legacy source & DB schema: `/Users/nhan2015/learning/obook_v1`
- Backend architecture reference: `/Users/nhan2015/learning/api` (`docs/architecture/backend-architecture.md`)
- Frontend architecture reference: `/Users/nhan2015/learning/web` (`docs/feature-driven-development.md`)

---

## 1. Intent & Why

Rebuild the core social book-sharing experience from `obook_v1` (a legacy Rails 5.2 monolith) into a modern monorepo `ob_v2` split into a modular Ruby/Rails Grape API (`ob_v2/api`) and a Next.js App Router frontend (`ob_v2/web`). The primary goal is to reuse the existing `obook_v1` PostgreSQL database dump while upgrading the codebase to clean, maintainable, modern architectures on both backend and frontend.

---

## 2. Scope: Goals, Non-Goals & Anti-Goals

### Goals
1. **Core Backend Modules (`ob_v2/api`)** — Implement 5 bounded contexts following `backend-architecture.md`:
   - **Auth**: Sign-in/session via JWT, preserving login compatibility for existing `obook_v1` users (OAuth `provider` + `uid` / `email`).
   - **Books & Personal Library**: Book catalog & details (`shoppe_products`, `product_details`, `book_details`, `ar_ratings`) and personal library CRUD (user's own books).
   - **Reviews, Feeds, Comments & Votes**: Social feed (`posts` / `ProductReview`), creating/editing book reviews with star ratings, nested comments (`comments`), and upvotes/likes (`votes`).
   - **Collections**: Default reading shelves (`favorited`, `read`, `reading`, `will-read`) and user-created collections (`collections`, `product_collections`), including adding/removing books and voting books in collections.
   - **Search**: Searching and autocompleting books (by name, author, tags, `searchable_text`) and collections.
2. **Core Frontend Pages (`ob_v2/web`)** — Implement 6 main user-facing experiences following `feature-driven-development.md` with **MobX** replacing Jotai:
   - **Home Page**: Book discovery lists (trending/popular/recent) + social feeds entry point.
   - **Feeds Page**: Community book reviews and posts feed with likes/votes and comments.
   - **Book Detail Page**: Book metadata, aggregated ratings, owner count, collections containing the book, and list of reviews/comments.
   - **Review Book Page / Flow**: Writing and editing book reviews with star ratings (enforcing 1 review per user per book).
   - **Profile Page**: User profile showing personal library (`my_books`), collections/shelves, and written reviews.
   - **Collection Detail Page**: Viewing books inside a collection/shelf and voting on books in public/vote collections.

### Non-Goals (Explicitly Excluded from `obook_v1`)
- Book lending, swapping, selling, and giveaway request workflows (`requests` table).
- Real-time chat (`chats`, `chat_rooms`, `chat_room_users`).
- Events, rewards, badges, and affiliate links (`events`, `rewards`, `badges`, `affiliates`).
- Google Maps / owner geolocation discovery.
- Legacy ActiveAdmin backoffice & Shoppe e-commerce engine.

### Anti-Goals
- Do not introduce upward imports in `@domain/*` or `@components/ui/*` on the frontend.
- Do not put business logic, direct ActiveRecord queries, or direct Service calls inside Grape API endpoints.
- Do not mutate or break existing `obook_v1` table structures needed by the dump.

---

## 3. Constraints

1. **Legacy Database Dump Compatibility**:
   - `ob_v2/api` connects directly to a PostgreSQL database restored from the `obook_v1` dump.
   - Existing table names and STI/polymorphic conventions must be respected:
     - `shoppe_products` (`type = 'Book'`), `product_details`, `book_details` (linked via `product_key`).
     - `posts` (`type = 'ProductReview'`).
     - `comments` (`commentable_type` / `commentable_id`, `parent_id`).
     - `votes` (`votable_type` / `votable_id`, `voter_type` / `voter_id`, `vote_flag`).
     - `collections` (`collection_type` enum, `is_default`, `slug`) & `product_collections`.
     - `users` (`provider`, `uid`, `email`, `oauth_name`, `oauth_avatar`, `role` — note: no `encrypted_password` column in v1).
2. **Backend Architecture (`backend-architecture.md`)**:
   - Ruby & Rails latest (Ruby 3.3+ / Rails 7.2+ or 8.0), Grape + `grape-entity`.
   - `app/modules/<module>/` bounded contexts with `api.rb`, `operations/`, `services/` (shared across 2+ operations only), `queries/` (pure `ActiveRecord::Relation` only, no pagination or response hashes), `serializers/`.
   - ActiveRecord models stay in `app/models/`.
   - Standardized operation response envelope: `{ status: Boolean, code: Integer, data: Any, message: String }`.
3. **Frontend Architecture (`feature-driven-development.md` + MobX)**:
   - Next.js 15+ (App Router), TypeScript, Tailwind CSS, shadcn/ui.
   - 4-tier FDD hierarchy: `@frontend/*` (Tier 1), `@dashboard/*` (Tier 2 - reserved/minimal), `@domain/*` (Tier 3), `@components/ui/*` & `@common/*` (Tier 4).
   - **MobX** (`mobx`, `mobx-react-lite`) used for global and domain client state instead of Jotai.
   - Thin Server Component `page.tsx` routes.

---

## 4. Approaches Considered

### Approach 1: Direct Schema Compatibility + Clean Modular Models (Selected)
- **Description**: Restore the `obook_v1` PostgreSQL dump as-is and write fresh, clean ActiveRecord models in `ob_v2/api/app/models/` targeting only the tables required for the 5 core modules. Replace obsolete Rails 5.2 gems (`acts_as_votable`, `shoppe`, `activeadmin`, `mechanize`) with plain Rails associations/concerns or Rails-8-compatible gems (`kaminari`, `pg_search`, `jwt`, `grape`). Add only minimal additive migrations if needed (e.g., `password_digest` if email/password auth is added later).
- **Trade-offs**:
  - *Pros*: Zero ETL risk, immediate compatibility with real production data from the dump, fast path to building clean modular APIs.
  - *Cons*: Table and STI names remain tied to v1 (`shoppe_products`, `posts.type = 'ProductReview'`), and small helper concerns (like voting/rating updates) must be re-implemented cleanly in Rails without relying on unmaintained gems.

### Approach 2: Schema Normalization + ETL Migration (Rejected)
- **Description**: Design a brand-new normalized database schema (`books`, `reviews`, etc.) and write ETL scripts to migrate data from the `obook_v1` dump.
- **Trade-offs**:
  - *Pros*: Cleaner table/column naming long-term.
  - *Cons*: High effort for ETL development and validation, risk of breaking polymorphic/STI references (`votes`, `comments`, `product_key`), and contradicts the goal of reusing the existing database dump directly.

**Decision:** **Approach 1** was selected because it directly satisfies reusing the `obook_v1` dump with minimal friction while allowing full architectural cleanliness above the persistence layer.

---

## 5. Architecture & Module Design

### 5.1 Backend (`ob_v2/api`)

#### Models (`app/models/`)
- `User`: OAuth fields (`provider`, `uid`, `email`, `oauth_name`, `oauth_avatar`, `slug`, `role`), associations (`my_books`, `collections`, `product_reviews`, `comments`, `votes`).
- `Shoppe::Product` & `Book < Shoppe::Product`: STI on `shoppe_products`, linked to `owner` (`User`), `product_detail` (via `product_key` / `product_detail_id`), `book_detail` (via `product_key`), `product_collections`.
- `ProductDetail` & `BookDetail`: Aggregated book metadata, ratings (`obook_rating_average`, `obook_rating_count`), tags (`taggings`/`tags`).
- `Post` & `ProductReview < Post`: STI on `posts` (`deleted_at` soft-delete scope), belongs to `user` and `reviewed_book` (`Book`, `foreign_key: :product_id`), `has_many :comments` (polymorphic), `has_many :votes` (polymorphic).
- `Comment`: Polymorphic `commentable`, nested replies via `parent_id`.
- `Vote`: Polymorphic `votable` & `voter`, `vote_flag` boolean, updates cached counters (`cached_votes_up` on `posts`/`comments`, `votes_count` on `product_collections`).
- `Collection` & `ProductCollection`: `collection_type` enum (`collection`, `shelf`, `vote`, `obook_data`), `DEFAULT_SLUGS` (`favorited`, `read`, `reading`, `will-read`).
- `ArRating`: Polymorphic `resource` for user star ratings on books.

#### Bounded Context Modules (`app/modules/`)
1. `app/modules/auth/`
   - `api.rb`: `POST /api/v1/auth/oauth` (Google/Facebook token or OAuth payload -> find or create `User` by `provider` + `uid` or fallback `email` to preserve v1 accounts -> issue JWT), `GET /api/v1/auth/profile`.
   - `operations/`: `OauthLoginOperation`, `ProfileOperation`.
   - `services/`: `JwtService` (encode/decode `Authorization: Bearer <token>` or `X-Api-Token`).
2. `app/modules/books/`
   - `api.rb`: Book listing (trending, popular, recent), book detail by `slug` or `product_key` or `id`, user personal library CRUD (`GET /users/:id/books`, `POST /my_books`, `PATCH /my_books/:id`, `DELETE /my_books/:id`).
   - `operations/`, `queries/` (pure `ActiveRecord::Relation` scopes for `uniq_item`, `trending`, `popular`, `recent`), `serializers/`.
3. `app/modules/reviews/`
   - `api.rb`: Feeds (`GET /feeds`), book reviews (`GET /books/:key/reviews`), create/update/delete review (`POST /reviews`, `PATCH /reviews/:id`, `DELETE /reviews/:id`), comments CRUD (`POST /comments`, `DELETE /comments/:id`), vote/unvote (`POST /votes/toggle` for `Post`, `Comment`, `ProductCollection`).
   - `services/`: `VoteToggleService` (shared across post/comment/collection-book voting), `RatingRecalculatorService` (shared across review create/update/delete).
4. `app/modules/collections/`
   - `api.rb`: List user collections/shelves, collection detail with books, create/update/delete collection, add/remove book to/from collection.
   - `operations/`, `serializers/`.
5. `app/modules/search/`
   - `api.rb`: `GET /api/v1/search/books` and `GET /api/v1/search/autocomplete` using PostgreSQL `ILIKE` / `pg_search` on `searchable_text`, `name`, `author`, and tags.

---

### 5.2 Frontend (`ob_v2/web`)

#### Tier 4: Generic Primitives & Infrastructure
- `src/components/ui/`: shadcn/ui components (`Button`, `Card`, `Dialog`, `Input`, `Textarea`, `Tabs`, `Avatar`, `Badge`, `Skeleton`, `DropdownMenu`, `Sonner`).
- `src/common/`:
  - `api/axiosClient.ts`: Axios instance configured with `NEXT_PUBLIC_API_URL`, JWT auth header interceptor, and standardized response handling.
  - `stores/RootStore.ts` & `StoreProvider.tsx`: MobX root store context provider (`authStore`, `uiStore`, etc.).
  - `types/api.ts`: Generic `ApiResponse<T>` and pagination types.

#### Tier 3: Cross-Feature Domain Layer (`src/app/_domains/`)
Each domain folder follows: `index.ts`, `types/`, `schemas/`, `stores/` (MobX observable stores), `apis/`, `hooks/`, `components/`:
- `@domain/auth`: `AuthStore` (MobX: `currentUser`, `token`, `isAuthenticated`, `loginWithOAuth`, `logout`), login modal/trigger.
- `@domain/books`: `BookCard`, `BookRatingBadge`, `AddToLibraryButton`, `booksApi`, `BookStore` (MobX for active library/book state).
- `@domain/reviews`: `ReviewCard`, `CommentThread`, `VoteButton`, `reviewsApi`, `ReviewFormModal`/`ReviewEditor`.
- `@domain/collections`: `ShelfSelector` (favorited/read/reading/will-read), `CollectionCard`, `collectionsApi`, `CollectionStore`.
- `@domain/search`: `SearchBar` with autocomplete dropdown, `searchApi`.

#### Tier 1: Frontend Feature Modules (`src/app/(frontend)/_components/`)
- `HomePage`: Hero + search bar + curated book sections (Trending, Popular, Recent) + recent community reviews preview.
- `FeedPage`: Community review & post feed with sorting (`latest`, `most_favorited`), inline voting, and expandable comments.
- `BookDetailPage`: Book cover, metadata, rating breakdown, "Add to My Library" / "Add to Shelf" actions, and full reviews + comments section.
- `ReviewBookPage`: Dedicated review composer/editor with star rating and Markdown/plain-text content (opens existing review for editing if the user already reviewed the book).
- `ProfilePage`: User header + tabs for **Personal Library** (`my_books`), **Collections & Shelves**, and **Reviews**.
- `CollectionDetailPage`: Collection header, book list, and upvote/vote actions for books in the collection.

#### Thin App Router Pages (`src/app/(frontend)/`)
- `page.tsx` -> `<HomePage />`
- `feeds/page.tsx` -> `<FeedPage />`
- `books/[slug]/page.tsx` -> `<BookDetailPage slug={slug} />`
- `books/[slug]/review/page.tsx` -> `<ReviewBookPage slug={slug} />`
- `users/[slug]/page.tsx` -> `<ProfilePage slug={slug} />`
- `collections/[slug]/page.tsx` -> `<CollectionDetailPage slug={slug} />`

---

## 6. Calls Made & What's Left to the Builder

### Calls Made (Best-Option Defaults)
- **Database dump & Media**: `ob_v2/api` connects via `DATABASE_URL` to a local PostgreSQL instance restored from the `obook_v1` dump (with minimal `db/seeds.rb` fallback for empty local testing). New image upload infrastructure (S3/ActiveStorage) is **out of scope** for this phase; the app reads legacy `shoppe_attachments` / `images_str` / `oauth_avatar` URLs with clean placeholder fallbacks if a legacy URL is unreachable.
- **Auth for v1 users & Dev Login**: Support Google/Facebook OAuth matching `provider` + `uid` (with email fallback) and issuing JWTs, plus a dev-only login endpoint (`Rails.env.development?`) by email/user ID so authenticated flows can be tested locally without live OAuth app secrets.
- **Personal Library (`my_books`)**: Primary flow is adding an existing catalog book (search -> link `product_key` & `product_detail_id` into user's `Book`), with a minimal fallback form to create a new catalog book (`ProductDetail` + `Book` with generated `product_key`) when not found.
- **Collections (`/collections/[slug]`)**: Include a dedicated `CollectionDetailPage` so users can browse and vote on books in public/user-created collections, while default reading shelves (`favorited`, `read`, `reading`, `will-read`) are managed on Book Detail and Profile.
- **Reviews Format & Uniqueness**: Preserve `obook_v1`'s 1-review-per-user-per-book constraint (`confirmed_origin: true`, opening edit mode if already reviewed). New reviews use Markdown/plain text; legacy `content_html` from v1 is sanitized on render.
- **Search & State Management**: Start with PostgreSQL `pg_search` / `ILIKE` on `searchable_text`. Use MobX (`@domain/*/stores/`) for client/global state and TanStack Query + Axios for server data fetching/caching.

### Left to the Builder
- Exact Ruby (3.3+) and Rails (7.2 / 8.0) patch versions and `Gemfile` dependency resolution.
- Exact Next.js 15+, Tailwind v4/v3, and shadcn/ui component installation.
- Exact API endpoint paths, request/response field names inside `data`, and pagination defaults (e.g. `per_page = 20`).
- Local Docker / PostgreSQL dump restore setup and environment variables.
