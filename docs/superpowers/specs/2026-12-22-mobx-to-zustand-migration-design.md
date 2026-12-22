# Design Spec: Migrate `web` Global Store from MobX to Zustand (+ `common` → `shared` Refactor)

**Date:** 2026-12-22  
**Target Workspace:** `web/` (`/Users/nhan/learning/ob_v2/web`)  
**Status:** Draft for User Review

---

## 1. Goal & Scope

Replace `mobx` and `mobx-react-lite` with `zustand` in `web/` while preserving all existing runtime behavior (including `TOKEN_STORAGE_KEY` in `localStorage` and client-side `hydrate()`).

At the same time, standardize the shared-code directory convention by renaming `web/src/common/` to `web/src/shared/` (`@common/*` → `@shared/*`) so the codebase follows two clear tiers:
- **Feature-level stores:** `web/src/app/_domains/<feature>/stores/` (each feature owns its own Zustand store).
- **App-wide shared stores & utilities:** `web/src/shared/` (app-wide UI state, API client, shared types/utils).

### Non-Goals
- No Zustand `persist` or `devtools` middleware (keep current `localStorage` + `TOKEN_STORAGE_KEY` behavior).
- No changes to backend APIs, TanStack Query setup, or UI/UX behavior.

---

## 2. Architecture & Directory Structure

### Phase 1: Rename `common` → `shared`
- Move `web/src/common/` → `web/src/shared/` (`__tests__/`, `api/`, `stores/`, `types/`, `utils/`).
- Update path alias in `web/tsconfig.json`: `"@common/*": ["./src/common/*"]` → `"@shared/*": ["./src/shared/*"]`.
- Update path alias in `web/vitest.config.ts`: `"@common": path.resolve(__dirname, "./src/common")` → `"@shared": path.resolve(__dirname, "./src/shared")`.
- Replace all `@common/` imports across `web/src/` (~44 import lines) with `@shared/`.
- Verify with `npm run typecheck && npm test` and commit independently before Phase 2.

### Phase 2: Store Architecture (MobX → Zustand)

#### 2.1 App-Wide Store (`web/src/shared/stores/appStore.ts`)
Replaces `RootStore.ts` (`RootStore` class + `rootStore` singleton).

```ts
import { create } from "zustand";

export interface AppState {
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

export const useAppStore = create<AppState>()((set) => ({
  isLoginModalOpen: false,
  openLoginModal: () => set({ isLoginModalOpen: true }),
  closeLoginModal: () => set({ isLoginModalOpen: false }),
}));
```

#### 2.2 Provider Cleanup (`web/src/shared/stores/StoreProvider.tsx`)
- Remove `StoreContext` and `useRootStore()`.
- Keep `StoreProvider` solely as the client wrapper for `QueryClientProvider` and `Toaster`.

#### 2.3 Auth Feature Store (`web/src/app/_domains/auth/stores/authStore.ts`)
Replaces `AuthStore` class + `authStore` singleton with `useAuthStore`:

- **State fields:**
  - `currentUser: UserProfile | null` (initial `null`)
  - `token: string | null` (initial `null`)
  - `loading: boolean` (initial `false`)
  - `isAuthenticated: boolean` (initial `false`; updated synchronously inside `setSession`, `hydrate`, and `logout` so both React selectors and `useAuthStore.getState().isAuthenticated` work identically without relying on JS getters with shallow `set()`)
- **Actions:**
  - `setSession(token: string, user: UserProfile): void` — sets `token`, `currentUser`, `isAuthenticated: Boolean(token && user)`, and writes `TOKEN_STORAGE_KEY` to `localStorage` when `typeof window !== "undefined"`.
  - `hydrate(): Promise<void>` — guards `typeof window === "undefined"`, reads `localStorage.getItem(TOKEN_STORAGE_KEY)`, sets `token`, calls `authApi.getProfile()`. On `res.status && res.data`, sets `currentUser` and `isAuthenticated: true`; otherwise or on error calls `get().logout()`.
  - `devLogin(email: string, name?: string)` — sets `loading: true`, calls `authApi.devLogin(email, name)`, calls `get().setSession(...)` on success, resets `loading: false` in `finally`, returns `res`.
  - `oauthLogin(payload)` — sets `loading: true`, calls `authApi.oauthLogin(payload)`, calls `get().setSession(...)` on success, resets `loading: false` in `finally`, returns `res`.
  - `logout(): void` — resets `{ token: null, currentUser: null, isAuthenticated: false }` and removes `TOKEN_STORAGE_KEY` from `localStorage` when `typeof window !== "undefined"`.
- Re-exported from `web/src/app/_domains/auth/index.ts`.

---

## 3. Consumer Migration Rules

All components currently wrapped with `observer(...)` from `mobx-react-lite` will be converted to plain React function components:

1. **Remove `observer(...)` and `mobx-react-lite` imports.**
2. **Reactive reads (render output):** subscribe via granular selectors:
   - `const currentUser = useAuthStore((s) => s.currentUser);`
   - `const isAuthenticated = useAuthStore((s) => s.isAuthenticated);`
   - `const loading = useAuthStore((s) => s.loading);`
   - `const isLoginModalOpen = useAppStore((s) => s.isLoginModalOpen);`
3. **Non-reactive reads / actions (event handlers, `useEffect`):** read/call via `.getState()` to avoid unnecessary component subscriptions:
   - `useAppStore.getState().openLoginModal()`
   - `useAppStore.getState().closeLoginModal()`
   - `useAuthStore.getState().isAuthenticated`
   - `useAuthStore.getState().hydrate()`

### Affected Consumer Files
- `web/src/app/(frontend)/_components/Navbar/Navbar.tsx`
- `web/src/app/(frontend)/_components/HomePage/HomePage.tsx`
- `web/src/app/(frontend)/_components/BookDetailPage/BookDetailPage.tsx`
- `web/src/app/(frontend)/_components/ReviewBookPage/ReviewBookPage.tsx`
- `web/src/app/(frontend)/_components/ReviewDetailPage/ReviewDetailPage.tsx`
- `web/src/app/(frontend)/_components/ProfilePage/ProfilePage.tsx`
- `web/src/app/_domains/auth/components/LoginModal.tsx`
- `web/src/app/_domains/comments/components/CommentThread.tsx`
- `web/src/app/_domains/collections/components/ShelfSelector.tsx`
- `web/src/app/_domains/reviews/components/VoteButton.tsx`

---

## 4. Dependencies & Verification

### Dependencies (`web/package.json`)
- Install `zustand`.
- Uninstall `mobx` and `mobx-react-lite` once all consumers and tests are migrated.

### Testing (`vitest`)
- `web/src/app/_domains/auth/__tests__/authStore.test.ts`: reset `useAuthStore.getState().logout()` in `beforeEach`; test `setSession`, `logout`, `hydrate` (no token / valid token / failed profile), and `devLogin` (`loading` + session).
- `web/src/shared/__tests__/appStore.test.ts` (new): test `openLoginModal` and `closeLoginModal`.
- `web/src/app/_domains/reviews/__tests__/VoteButton.test.tsx`: reset `useAuthStore.getState().logout()` and `useAppStore.getState().closeLoginModal()`, assert `useAppStore.getState().isLoginModalOpen` becomes `true`.
- `web/src/app/(frontend)/_components/ReviewBookPage/__tests__/ReviewBookPage.test.tsx`: use `useAuthStore.getState().setSession(...)`.

### Final Verification Gate
After Phase 2 completion (all from `web/`):
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`
- Confirm zero remaining references to `mobx`, `mobx-react-lite`, `RootStore`, `useRootStore`, or `@common`.
