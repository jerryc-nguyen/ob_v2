# MobX to Zustand Migration (+ `common` → `shared`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `web/` global state management from `mobx` / `mobx-react-lite` to `zustand` while renaming `web/src/common/` to `web/src/shared/` (`@common/*` → `@shared/*`) to separate feature stores (`_domains/<feature>/stores/`) from app-wide shared stores (`shared/stores/`).

**Architecture:** Rename `src/common/` to `src/shared/` first in an isolated commit so all path aliases are settled before store migration. Then replace `RootStore` + `StoreContext` with `useAppStore` (Zustand) in `src/shared/stores/appStore.ts`, replace `AuthStore` with `useAuthStore` (Zustand) in `src/app/_domains/auth/stores/authStore.ts`, update all `observer(...)` components to use granular selectors for render and `.getState()` for handlers/effects, and uninstall MobX packages.

**Tech Stack:** Next.js 16, React 19, TypeScript 5, Zustand, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-22-mobx-to-zustand-migration-design.md`

## Global Constraints

- Preserve all existing runtime behavior: `TOKEN_STORAGE_KEY` (`"ob_v2_jwt_token"`) in `localStorage` and client-side `hydrate()` via `useEffect`.
- Do NOT add Zustand `persist` or `devtools` middleware.
- Keep `StoreProvider` in `web/src/shared/stores/StoreProvider.tsx` solely for `QueryClientProvider` and `Toaster`.
- All verification commands (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`) run from `web/`.

## Review Focus

- `hydrate()` with an invalid/expired token or rejected `authApi.getProfile()` must clear `token`, `currentUser`, `isAuthenticated: false`, and remove `TOKEN_STORAGE_KEY` from `localStorage`.
- `devLogin()` / `oauthLogin()` must reset `loading: false` even when the API call throws (`try ... finally`).
- Calling `useAuthStore.getState().setSession()` or `logout()` in SSR/Node (`typeof window === "undefined"`) must not throw on `localStorage`.
- Components calling `useAppStore.getState().openLoginModal()` inside click/submit handlers must not subscribe to `isLoginModalOpen` (avoiding unnecessary re-renders), while `LoginModal` subscribes via `useAppStore((s) => s.isLoginModalOpen)`.
- Zero leftover imports or references to `mobx`, `mobx-react-lite`, `RootStore`, `useRootStore`, or `@common/`.

---

### Task 1: Rename `web/src/common/` to `web/src/shared/` and update `@shared/*` aliases

**Files:**
- Move: `web/src/common/**` → `web/src/shared/**`
- Modify: `web/tsconfig.json:26`
- Modify: `web/vitest.config.ts:17`
- Modify: all files in `web/src/` importing `@common/` (~35 files, 44 lines)

**Interfaces:**
- Produces: `@shared/*` path alias pointing to `web/src/shared/*` in both TypeScript and Vitest.

- [ ] **Step 1: Move `web/src/common` to `web/src/shared`**

Run:
```bash
git mv web/src/common web/src/shared
```

- [ ] **Step 2: Update path aliases in `web/tsconfig.json` and `web/vitest.config.ts`**

In `web/tsconfig.json`, replace `"@common/*": ["./src/common/*"]` with `"@shared/*": ["./src/shared/*"]`.
In `web/vitest.config.ts`, replace `"@common": path.resolve(__dirname, "./src/common")` with `"@shared": path.resolve(__dirname, "./src/shared")`.

- [ ] **Step 3: Replace all `@common/` imports with `@shared/` across `web/src/`**

Update every `@common/` import in `web/src/` to `@shared/`, then verify none remain:
```bash
grep -rn "@common" web/src web/tsconfig.json web/vitest.config.ts
```
Expected: no matches (exit code 1).

- [ ] **Step 4: Run typecheck and existing tests**

Run:
```bash
cd web && npm run typecheck && npm test
```
Expected: `tsc --noEmit` exits 0 and all Vitest suites pass.

- [ ] **Step 5: Commit**

```bash
git add -A web/
git commit -m "refactor(web): rename src/common to src/shared and update @shared alias"
```

---

### Task 2: Install `zustand`, replace `RootStore` with `useAppStore`, and simplify `StoreProvider`

**Files:**
- Modify: `web/package.json` (add `zustand`)
- Create: `web/src/shared/stores/appStore.ts`
- Delete: `web/src/shared/stores/RootStore.ts`
- Modify: `web/src/shared/stores/StoreProvider.tsx`
- Create: `web/src/shared/__tests__/appStore.test.ts`
- Delete: `web/src/shared/__tests__/RootStore.test.ts`

**Interfaces:**
- Produces:
  - `export interface AppState { isLoginModalOpen: boolean; openLoginModal: () => void; closeLoginModal: () => void; }`
  - `export const useAppStore: UseBoundStore<StoreApi<AppState>>` in `@shared/stores/appStore`
  - `export function StoreProvider({ children }: { children: React.ReactNode })` in `@shared/stores/StoreProvider` (no `useRootStore`, no `StoreContext`)

- [ ] **Step 1: Install `zustand`**

Run:
```bash
cd web && npm install zustand
```

- [ ] **Step 2: Write the failing test in `web/src/shared/__tests__/appStore.test.ts`**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../stores/appStore";

describe("useAppStore", () => {
  beforeEach(() => {
    useAppStore.getState().closeLoginModal();
  });

  it("toggles login modal state", () => {
    expect(useAppStore.getState().isLoginModalOpen).toBe(false);
    useAppStore.getState().openLoginModal();
    expect(useAppStore.getState().isLoginModalOpen).toBe(true);
    useAppStore.getState().closeLoginModal();
    expect(useAppStore.getState().isLoginModalOpen).toBe(false);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run:
```bash
cd web && npx vitest run src/shared/__tests__/appStore.test.ts
```
Expected: FAIL because `../stores/appStore` does not exist yet.

- [ ] **Step 4: Create `web/src/shared/stores/appStore.ts` and update `StoreProvider.tsx`**

Implement `useAppStore` in `web/src/shared/stores/appStore.ts` with `isLoginModalOpen: false`, `openLoginModal`, and `closeLoginModal`.
In `web/src/shared/stores/StoreProvider.tsx`, remove `StoreContext`, `useRootStore`, and the `RootStore` import; return `<QueryClientProvider client={queryClient}>{children}<Toaster position="top-right" richColors /></QueryClientProvider>`.
Remove `web/src/shared/stores/RootStore.ts` and `web/src/shared/__tests__/RootStore.test.ts`.

- [ ] **Step 5: Run `appStore.test.ts` to verify it passes**

Run:
```bash
cd web && npx vitest run src/shared/__tests__/appStore.test.ts
```
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/package.json web/package-lock.json web/src/shared/
git commit -m "feat(web): replace RootStore with Zustand useAppStore"
```

---

### Task 3: Migrate `AuthStore` to Zustand `useAuthStore`

**Files:**
- Modify: `web/src/app/_domains/auth/stores/authStore.ts`
- Modify: `web/src/app/_domains/auth/index.ts` (verify `export * from "./stores/authStore";` exports `useAuthStore` & `AuthState`)
- Modify: `web/src/app/_domains/auth/__tests__/authStore.test.ts`

**Interfaces:**
- Consumes: `TOKEN_STORAGE_KEY` from `@shared/api/axiosClient`, `authApi` from `../apis`, `UserProfile` from `../types`.
- Produces:
  - `export interface AuthState { currentUser: UserProfile | null; token: string | null; loading: boolean; isAuthenticated: boolean; setSession: (token: string, user: UserProfile) => void; hydrate: () => Promise<void>; devLogin: (email: string, name?: string) => Promise<ApiResponse<AuthResponse>>; oauthLogin: (payload: { provider: string; uid: string; email?: string; name?: string; avatar?: string }) => Promise<ApiResponse<AuthResponse>>; logout: () => void; }`
  - `export const useAuthStore: UseBoundStore<StoreApi<AuthState>>`

- [ ] **Step 1: Update `web/src/app/_domains/auth/__tests__/authStore.test.ts` with failing tests**

Cover:
- `setSession` sets `isAuthenticated: true`, `currentUser`, `token`, and persists `TOKEN_STORAGE_KEY` in `localStorage`; `logout` clears state and `localStorage`.
- `hydrate()` does nothing when `TOKEN_STORAGE_KEY` is absent.
- `hydrate()` restores `currentUser` and `isAuthenticated: true` when `authApi.getProfile()` succeeds.
- `hydrate()` calls `logout()` when `authApi.getProfile()` returns `status: false` or rejects.
- `devLogin()` sets `loading: true` during request, calls `setSession` on success, and resets `loading: false` even if `authApi.devLogin` rejects.

- [ ] **Step 2: Run `authStore.test.ts` to verify it fails**

Run:
```bash
cd web && npx vitest run src/app/_domains/auth/__tests__/authStore.test.ts
```
Expected: FAIL (`useAuthStore` is not exported from `../stores/authStore`).

- [ ] **Step 3: Implement `useAuthStore` in `web/src/app/_domains/auth/stores/authStore.ts`**

Replace `AuthStore` class and `mobx` imports with `create<AuthState>()((set, get) => ({ ... }))`. Ensure `isAuthenticated` is updated synchronously in `setSession`, `hydrate`, and `logout`, `typeof window !== "undefined"` guards `localStorage` calls, and `loading` is reset in `finally` for `devLogin` and `oauthLogin`.

- [ ] **Step 4: Run `authStore.test.ts` to verify it passes**

Run:
```bash
cd web && npx vitest run src/app/_domains/auth/__tests__/authStore.test.ts
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/app/_domains/auth/stores/authStore.ts web/src/app/_domains/auth/index.ts web/src/app/_domains/auth/__tests__/authStore.test.ts
git commit -m "feat(auth): migrate AuthStore from MobX to Zustand useAuthStore"
```

---

### Task 4: Migrate `_domains` components and tests to Zustand

**Files:**
- Modify: `web/src/app/_domains/auth/components/LoginModal.tsx`
- Modify: `web/src/app/_domains/reviews/components/VoteButton.tsx`
- Modify: `web/src/app/_domains/collections/components/ShelfSelector.tsx`
- Modify: `web/src/app/_domains/comments/components/CommentThread.tsx`
- Modify: `web/src/app/_domains/reviews/__tests__/VoteButton.test.tsx`

**Interfaces:**
- Consumes: `useAppStore` (`@shared/stores/appStore`), `useAuthStore` (`@domain/auth` / `../stores/authStore`).

- [ ] **Step 1: Update `VoteButton.test.tsx` first (TDD)**

Replace `rootStore` / `authStore` imports and calls with `useAppStore.getState()` and `useAuthStore.getState()`.

- [ ] **Step 2: Run `VoteButton.test.tsx` to verify it fails**

Run:
```bash
cd web && npx vitest run src/app/_domains/reviews/__tests__/VoteButton.test.tsx
```
Expected: FAIL (`VoteButton.tsx` still imports `useRootStore` / `authStore`).

- [ ] **Step 3: Migrate `LoginModal.tsx`, `VoteButton.tsx`, `ShelfSelector.tsx`, `CommentThread.tsx`**

For each file:
- Remove `observer` from `mobx-react-lite` and `useRootStore` from `@shared/stores/StoreProvider`.
- In `LoginModal.tsx`: subscribe to `useAppStore((s) => s.isLoginModalOpen)` and `useAuthStore((s) => s.loading)`; call `useAppStore.getState().closeLoginModal()` and `useAuthStore.getState().devLogin(...)` in handlers.
- In `VoteButton.tsx`, `ShelfSelector.tsx`, `CommentThread.tsx`: use `useAuthStore((s) => s.currentUser?.slug)` (where needed in render/query) and `useAuthStore.getState().isAuthenticated` + `useAppStore.getState().openLoginModal()` inside click/submit handlers.

- [ ] **Step 4: Run `_domains` tests**

Run:
```bash
cd web && npx vitest run src/app/_domains/
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/app/_domains/
git commit -m "refactor(domains): migrate domain components and tests to Zustand"
```

---

### Task 5: Migrate `(frontend)` page components and tests to Zustand

**Files:**
- Modify: `web/src/app/(frontend)/_components/Navbar/Navbar.tsx`
- Modify: `web/src/app/(frontend)/_components/HomePage/HomePage.tsx`
- Modify: `web/src/app/(frontend)/_components/BookDetailPage/BookDetailPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewBookPage/ReviewBookPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewDetailPage/ReviewDetailPage.tsx`
- Modify: `web/src/app/(frontend)/_components/ProfilePage/ProfilePage.tsx`
- Modify: `web/src/app/(frontend)/_components/ReviewBookPage/__tests__/ReviewBookPage.test.tsx`

**Interfaces:**
- Consumes: `useAppStore` (`@shared/stores/appStore`), `useAuthStore` (`@domain/auth`).

- [ ] **Step 1: Update `ReviewBookPage.test.tsx`**

Replace `authStore.setSession(...)` with `useAuthStore.getState().setSession(...)` (and reset in `beforeEach` if needed).

- [ ] **Step 2: Migrate all 6 `(frontend)` components**

For each file:
- Remove `observer(...)` wrapper and `mobx-react-lite` / `useRootStore` imports.
- In `Navbar.tsx`: subscribe to `isAuthenticated` and `currentUser` via `useAuthStore((s) => s.isAuthenticated)` / `useAuthStore((s) => s.currentUser)`; call `useAuthStore.getState().hydrate()` in `useEffect`; pass `() => useAuthStore.getState().logout()` and `() => useAppStore.getState().openLoginModal()` to `onClick`.
- In `HomePage.tsx`, `BookDetailPage.tsx`, `ReviewBookPage.tsx`, `ReviewDetailPage.tsx`, `ProfilePage.tsx`: subscribe to reactive `currentUser` / `isAuthenticated` fields via `useAuthStore((s) => ...)` where rendered, and use `useAuthStore.getState().isAuthenticated` + `useAppStore.getState().openLoginModal()` in event handlers.

- [ ] **Step 3: Run `(frontend)` tests and typecheck**

Run:
```bash
cd web && npm run typecheck && npx vitest run src/app/\(frontend\)/
```
Expected: `tsc --noEmit` exits 0 and all `(frontend)` tests pass.

- [ ] **Step 4: Commit**

```bash
git add web/src/app/\(frontend\)/
git commit -m "refactor(frontend): migrate page components and tests to Zustand"
```

---

### Task 6: Remove MobX dependencies and run full verification gate

**Files:**
- Modify: `web/package.json`
- Modify: `web/package-lock.json`

- [ ] **Step 1: Uninstall `mobx` and `mobx-react-lite`**

Run:
```bash
cd web && npm uninstall mobx mobx-react-lite
```

- [ ] **Step 2: Verify zero remaining MobX / RootStore / `@common` references**

Run:
```bash
grep -rnE "mobx|RootStore|useRootStore|@common" web/src web/package.json web/tsconfig.json web/vitest.config.ts
```
Expected: no matches (exit code 1).

- [ ] **Step 3: Run full verification suite (`lint`, `typecheck`, `test`, `build`)**

Run:
```bash
cd web && npm run lint && npm run typecheck && npm test && npm run build
```
Expected: all four commands exit 0 with zero errors.

- [ ] **Step 4: Commit**

```bash
git add web/package.json web/package-lock.json
git commit -m "chore(web): remove mobx and mobx-react-lite dependencies"
```
