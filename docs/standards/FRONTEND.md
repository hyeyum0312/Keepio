# Frontend Rules

## Stack (apps/web)

- Installed (exact versions: `apps/web/package.json`): Next.js 16 (App Router only), React 19, TypeScript strict, Tailwind CSS v4, ESLint 9, Vitest 4 + Testing Library (jsdom). API client: `@keepio/api-client` (Orval-generated TanStack Query 5 hooks + fetch, ADR-005). UI primitives: Radix (`@radix-ui/react-popover`·`react-switch`·`react-label`·`react-toast`, ADR-021). Form parts live in `src/shared/ui` (`Input`, `Label`, `Switch`) wrapping Radix with our tokens; add another Radix primitive only with an ADR-021 note. Candidates, confirm before installing: Zustand (only for state shared across screens). shadcn/ui and `cmdk` were considered and not adopted (ADR-021).
- Next.js 16 may differ from training data: read the relevant guide in `node_modules/next/dist/docs/` before writing framework code.
- Short results (saved, failed) go through `useToast()` from `src/shared/ui/Toast.tsx` (`toast(message)` / `toast(serverMessage, "error")`, ADR-021 §6). Failure text is the server `message` (ADR-009). Keep field errors next to the field; the toast is in addition, not a replacement (2026-12-04).
- Modals, dialogs and bottom sheets call `useScrollLock` (`src/shared/lib/useScrollLock.ts`) while open so the page behind does not scroll (2026-12-04).
- Server components by default; add `"use client"` only for interaction/state. Tests are colocated as `*.test.ts(x)`.

## Structure (ADR-002)

```
apps/web/src/
├── app/                 routing/layout only; composes features, no logic
├── features/<domain>/   bookmarks, categories, buckets, publications …
│   ├── ui/ model/ api/ lib/   create only what is needed
│   └── index.ts         the only import surface for other features
└── shared/{ui,lib,api,config}   moved here only on the second real consumer
```

## Boundaries

- Enforced by ESLint (`apps/web/eslint.config.mjs`, `import/no-restricted-paths` on resolved paths, so relative and `@/` imports alike): code outside a feature imports it only via its `index.ts`, `shared` must not import `features`, file/folder naming. Relative imports inside one feature are free.

- Feature-first: `features/bookmarks/{ui,model,api,lib}`; `shared/ui`, `shared/lib` for proven cross-feature code. `ui` renders props, `model` owns UI state/domain orchestration, `api` owns transport. Keep public exports explicit.
- Server is source of truth for category membership, classification status, quotas, ordering, permissions, publish status and totals. Do not guess or reconstruct from incomplete pages. Client derives presentation-only state (selection count, expanded/collapsed, input validity).
- Typed API client generated from OpenAPI (`npm run openapi:generate`; never edit `packages/api-client/src/generated`). `npm run openapi:check` in verify fails when code and spec drift. Normalize error and pagination handling; no duplicate fetch wrappers per component.
- Errors (ADR-009): show the server's `message` as-is; never write, replace or compose error wording in the client. Branch behavior (buttons, navigation) on `code` only. Only when there is no server response (offline, timeout), or a redirect-based flow failed (e.g. social login `?oauth=failed`, ADR-012), use the fixed fallback wording in `shared`; never take wording from the URL.

## Network / state

- App-wide defaults live in `apps/web/src/app/query-client.ts` (no window-focus refetch, query retry 1, mutation retry 0; staleTime/gcTime stay library defaults until measured). Override per query only with a documented reason. API base URL: `NEXT_PUBLIC_API_BASE_URL` (required for production builds).

- Each query has documented key, owner, stale policy, invalidation triggers, loading/error states. Prefer request deduplication via query library; no polling unless product requirement and interval documented.
- Mutations invalidate only affected keys; no speculative refetch storms. Avoid optimistic updates for destructive/complex relationships without rollback plan.
- Avoid effect-driven fetch loops; stable dependency arrays; abort in-flight requests on unmount/navigation; clean up listeners/timers/observers. Never retain large API payloads in redundant global stores.
- Memoization/caching only after measured rerender/network/CPU bottleneck; document baseline, TTL/invalidation, memory ceiling and rollback. React framework defaults are not a license for arbitrary caches.
- Rendering: stable keys, virtualize large lists only when needed, paginate from server, image size/lazy loading, avoid re-creating heavy editors on every keystroke.

## Styling

- Follow `DESIGN.md`; reuse tokens and library variants. No inline arbitrary colors. Class ordering enforced by formatter/plugin if installed.
- Separate view from logic: API/schema change should normally touch `api/model` and tests, not every `ui` component. Prefer adapters/selectors at boundary.
