# Design System / UX Rules

1. Start from API response shape and actual states, not placeholder visuals. Any UI-only derivation must be documented.
2. Prefer existing accessible component library (candidate: shadcn/ui + Radix); extend through wrappers/variants. Avoid editing vendor primitives or copying components repeatedly.
3. Token source of truth: CSS variables for semantic tokens, mapped into Tailwind theme utilities. Search tokens and existing variants before adding colors. Never mix `#hex`, `rgb()`, `hsl()`, Tailwind palette utilities and semantic tokens for the same role. No ad-hoc inline colors, arbitrary spacing/radius or magic z-index without documented exception.
4. Semantic tokens: `background`, `foreground`, `surface`, `muted`, `border`, `primary`, `primary-foreground`, `destructive`, `success`, `warning`, `focus-ring` (define light/dark states if supported). Token names describe role, not a particular hue.
5. New token requires usage rationale, accessibility contrast check, impact search, and design-system update. ESLint blocks hex/rgb/hsl/oklch literals and Tailwind arbitrary colors (`bg-[#fff]`) in `src/**/*.{ts,tsx}`. Not covered: Tailwind palette utilities (`text-red-500`), spacing/radius/z-index, CSS files — manual review still required.
6. Component contract: variants, size, loading/empty/error/disabled, keyboard focus, screen reader labels, mobile touch target, responsive behavior.
   - Text inputs: focus and error **replace the border color** (`focus-ring`, `destructive`) instead of adding an outer focus ring; error wins over focus and always comes with an error message linked by `aria-describedby`. Values and details: `docs/spec/07-BRAND.md` §6 "입력창 상태".
7. Screens: library (all/unclassified/classified), categories N:M, bucket, template, editor, public page. AI recommendation must be distinguishable from applied state.
8. Publication preview and published page must share rendering primitives; editor state must not leak into public renderer.
9. Change visual tokens/components only if requested or required by acceptance criteria; do not redesign UI for domain-logic changes.

## Keepio token status

Defined in `apps/web/src/app/globals.css` (`:root` CSS variables → `@theme inline`). The CSS variables are the only source.

| Token                                                                                                                                                                                                    | Status                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `background`, `foreground`, `surface`, `muted`, `muted-foreground`, `border`, `input`, `primary`, `primary-foreground`, `accent`, `destructive`, `success`, `warning`, `focus-ring`, `ai` (light + dark) | defined (D-09 partially confirmed for auth screens, FEAT-007, 2026-11-13) |
| Brand/asset vars: `stage-*`, `symbol-*`, `glass-*`, provider colors `kakao*`, `google*`                                                                                                                  | defined; provider colors follow provider guides, not this system          |
| Text sizes `text-caption` (13px), `text-title` (28px), `text-display` (40px)                                                                                                                             | defined (07-BRAND 5장)                                                    |
| App headings: page title `text-lg` (18px), section title `text-base` (16px), both bold (auth screens keep `text-title`)                                                                                  | decided (2026-11-21, user)                                                |
| Input shapes by role (07-BRAND §6): write = bottom border only (`kp-field`), search = muted fill + pill, tags = chip row, no box, with a chip-shaped input pinned first (dashed → ink on focus)          | decided (2026-11-22, user)                                                |

즐겨찾기 ★는 켜지면 `--favorite-fill` 노랑으로 채우고 윤곽도 같은 노랑, 굵은 둥근 선(2.4px)으로 모서리를 조금 둥글게 한다(2026-12-04 사용자 요청, 이전에는 `--favorite` 윤곽). 꺼지면 보조 글자색 윤곽만. 상태는 `aria-pressed`로도 알린다(라이트·다크 값: FEAT-015).

라이트 바탕(`--background`)은 `#F8F8F8`(2026-12-04 사용자 지정). 카드·시트·모달(`--surface`)은 흰색이라 바탕 위로 뜬다. 바탕 위에 바로 놓이는 회색 면(`--muted` `#F6F6F8`, `--field-muted` `#F2F3F6`)은 바탕과 대비가 1.02~1.04라 거의 안 보이므로, 새로 둘 때는 흰 면 위에 두거나 따로 확인한다.

칩 줄에서 고른 칩은 검정이 아니라 파랑 `--chip-on`(라이트 `#2563EB` + 흰 글자 5.17:1, 다크 `#8AB4FF` + `#141722` 글자 8.55:1)을 쓴다(2026-12-04 사용자 요청).

다크 모드(2026-12-04, 다크 모드 가이드 반영):

- 순수 검정(`#000`)·순수 흰색(`#FFF`)을 쓰지 않는다. 바탕 `#141722`, 글자 `#F3F3F7`.
- 깊이는 그림자가 아니라 면 색으로 나눈다. 바탕 `#141722` → 면(`--surface`, 카드·시트·모달) `#1F2333` → 칸·칩(`--muted`·`--field-muted`) `#2A2F40`. 선은 `--border-subtle` `#313647`, `--border` `#3B4152`. 그림자는 남겨 두되 층 구분을 그림자에 기대지 않는다.
- 글자는 놓이는 모든 면에서 4.5:1 이상(보조 글자 `#9DA1B0`도 가장 밝은 칸 `#30364A`에서 4.66:1). 새 면 색을 더할 때 이 기준으로 확인한다.
- 링크 저장 카드는 `--save-card`(면)·`--save-field`(칸), 테두리 없이 그림자(최근 추가한 링크 카드와 같은 `--shadow-soft` 두 겹, 2026-12-04 사용자 요청). 라이트는 흰 면·`#F2F3F6` 칸, 다크는 그림자가 안 보이므로 일반 면보다 밝은 `#232838` 면·`#30364A` 칸으로 띄운다.

Candidate values, the 3-layer token structure (palette → semantic → brand) and three proposed additions (`muted-foreground`, `input`, `accent`; `primary` is a neutral ink, the brand red moves to `accent`) are in `docs/spec/07-BRAND.md`. Values and rationale are in `docs/spec/07-BRAND.md`; add new colors only through that document (D-09 remaining scope: confirm with the LINK-01 design).

## Design index (temporary, until the dev deploy)

- Every new planning or design artifact (wireflow, screen mockup, brand asset) is added to `apps/web/src/features/design-preview/model/items.ts` in the same task: group `기획` for planning/flows, `디자인` for screen and brand designs. Label = screen ID + short name (e.g. `LINK-02 상세시안`).
- claude.ai artifacts are linked (`embed: false`); only files copied into `docs/design/` are embedded. Re-copy a copied file when its artifact changes.
- Remove the whole index (see the 2026-11-19 HISTORY entry) when the docs repo replaces it.
