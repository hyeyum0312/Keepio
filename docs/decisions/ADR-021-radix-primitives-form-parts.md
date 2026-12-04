# ADR-021: 폼 부품은 Radix Primitives 위에 만든다 (입력칸·선택·스위치)

- Status: accepted (2026-12-04)
- Context / problem: 입력칸·카테고리 고르기·스위치를 화면마다 직접 만들어 모양이 조금씩 달랐고(저장 폼 칸 크기 통일 요청), 고르기 부품의 열고 닫기·바깥 누름·포커스 되돌리기·위치 계산을 손으로 관리했다. 사용자가 "input·select는 되도록 Radix headless UI로" 만들자고 요청(2026-12-04). `docs/standards/FRONTEND.md`에는 "shadcn/ui + Radix"가 설치 전 확인할 후보로 있었다.
- Options:
  - (a) **Radix Primitives를 직접 설치하고 우리 토큰으로 감싼 부품을 `shared/ui`에 둔다.** 필요한 것만 버전 고정으로 설치. 스타일은 지금 Tailwind 토큰 그대로.
  - (b) shadcn/ui: Radix 위의 복사형 부품. 복사해 오는 코드·스타일 규칙이 많아 지금 토큰 체계(`--save-field` 등)와 겹친다.
  - (c) 카테고리 고르기에 `cmdk`(Radix 기반 콤보박스)까지: 자체 필터링·줄 구조가 지금의 느슨한 찾기(공백·대소문자 무시)와 줄 안 고정(핀) 버튼과 맞지 않는다.
  - (d) 그대로 직접 만든 부품 유지.
- Decision: (a). 2026-12-04 사용자 승인("추천안대로, 커밋 한 번에").
  1. 설치: `@radix-ui/react-popover` 1.3.1, `@radix-ui/react-switch` 1.4.1, `@radix-ui/react-label` 2.1.17(정확한 버전 고정).
  2. **선택(카테고리 고르기)**: Radix `Popover`가 열고 닫기·위치(아래, 넘치면 뒤집기)·포커스 되돌리기·바깥 누름·Esc를 맡는다. 검색·목록·만들기·고정은 `CategoryPicker`가 그대로 한다. Radix `Select`는 검색·입력을 지원하지 않아 쓰지 않는다. Portal은 쓰지 않는다(저장 시트·링크 수정 모달의 포커스 가두기·Esc 처리와 같은 DOM 안에 둔다). 모바일 아래 시트 모양은 없어지고 고르기 버튼 아래로 열린다.
  3. **스위치**: `shared/ui/Switch`(Radix Switch + Label). 폼 안에 있어도 폼 reset에 묶이지 않게 없는 폼 id를 준다(화면을 펼치는 스위치라 폼 값이 아니다).
  4. **입력칸**: Radix에 입력칸 부품이 없어 `shared/ui/Input`(variant `save`·`search`·`muted`)을 직접 만들고, 이름은 `shared/ui/Label`(Radix Label). 저장 폼 링크·제목 칸, 위쪽 막대 검색, 고르기 안 검색이 쓴다. 로그인·가입 폼의 `FormParts.TextField`는 이번에 바꾸지 않는다.
  5. 다음 후보(이번 범위 밖): 체크박스(`react-checkbox`), ⋯·계정 메뉴(`react-dropdown-menu`), 확인 모달(`react-dialog`). 바꿀 때 이 ADR에 덧붙인다.
  6. **토스트(2026-12-04 추가, 사용자 요청 "radix꺼 써도 좋아")**: `@radix-ui/react-toast` 1.3.1. `shared/ui/Toast`(`ToastProvider`·`useToast`)를 `app/providers.tsx`에서 앱 전체에 한 번 둔다. 화면 아래 가운데, 3초, 아래로 밀어 닫기, F8로 이동, 종류 성공·경고(노랑)·실패, 성공·경고 polite·실패 assertive. Provider 밖에서는 아무것도 안 한다(단위 테스트). 첫 사용처는 링크 저장 폼(저장·이미 있음·복구·실패).
- Consequences / side effects: 화면 코드에 Radix와 하위 패키지(`@floating-ui/*`, `react-remove-scroll` 등 69개 lock 항목)가 들어온다. 서버 자산·비용 영향 없음. 고르기 버튼의 `aria-haspopup`이 `listbox`에서 `dialog`로 바뀐다(실제로 여는 것이 검색칸 + 목록이 든 대화상자). jsdom에는 ResizeObserver가 없어 `vitest.setup.ts`에 빈 대역을 둔다.
- Verification: apps/web 테스트 144건(고르기·저장 폼·스위치·홈) 그대로 통과, `tsc`·eslint·`next build` 통과(리눅스 VM 사본). `npm audit --omit=dev`에서 Radix로 새로 생긴 경고 없음(기존 prisma `effect`·`cross-spawn` 경고만).
- Rollback / migration: 이 변경 커밋 revert 후 `npm install`. 데이터 영향 없음.
