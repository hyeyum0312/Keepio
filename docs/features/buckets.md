# FEAT-016 — 버킷: 만들기·넣기·순서·버킷 메모·비교

- Status: Implemented
- Updated: 2026-12-07
- Related: ADR-014(워크스페이스 소유) / ADR-018(링크 원본 하나·버킷은 참조) / ADR-023(워크스페이스 테이블·버킷 연결 행) / 화면 BKT-01·BKT-02·BKT-03·LINK-01·HOME-02 / OPEN-QUESTIONS D-28·D-29
- 시안: 디자인 캔버스 "6. 버킷" 줄 — [BKT-01](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-BKT01-list-pc), [만들기 모달](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-BKT-create-modal), [BKT-02 v5](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-BKT02-v5-pc), [BKT-03 비교](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-BKT-compare-pc), [버킷에 추가](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-LINK-addToBucket-pc), [모바일 상세](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-BKT02-m)
- API: `/api/buckets`, `/api/buckets/:id`, `/api/buckets/:id/items`, `/api/buckets/:id/order`, `/api/buckets/:id/items/:bookmarkId`, `/api/bucket-items`
- 테스트(예정): `apps/api/src/buckets/*.int.test.ts`, `apps/web/src/features/buckets/ui/*.test.tsx`

## 목적 및 비범위

- 사용자 문제: 내 링크는 모든 링크가 다 모이는 곳이라, 주제 하나(리브랜딩, 여행 등)를 위해 고른 링크를 따로 모아 **먼저 볼 순서**를 정하고, 고른 이유를 적고, **나란히 비교하며 추려 낼** 자리가 없다. 발행(공유 페이지)과 MCP도 버킷 단위라 버킷이 먼저 있어야 한다.
- 이번 작업에서 하지 않는 것: 공유 페이지 만들기(PUB), AI에서 활용(MCP)·`mcp_enabled`, 버킷 표지 이미지 직접 올리기(D-28), 버킷 메모의 공개 여부(D-29), 팀 워크스페이스·멤버십, 버킷 안 카테고리 칩, 버킷 휴지통(버킷 삭제는 확인 후 영구), AI 요약 생성(비교 화면의 요약 칸은 요약 기능이 생기면 채운다).

## 검토한 대안

| 선택지                                              | 장점                                                    | 단점                                                 |
| --------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| A. 버킷 주인 = 워크스페이스(지금 `workspaces` 생성) | ADR-014 그대로, 팀 기능 때 데이터 이전 없음             | 표 하나·가입 흐름 하나가 늘어난다                    |
| B. 버킷 주인 = 사용자(`buckets.user_id`)            | 가장 단순                                               | 팀 기능 때 모든 버킷을 옮겨야 한다                   |
| 순서 A. 버킷 연결 행의 `position`(버킷마다 따로)    | 같은 링크도 버킷마다 다른 우선순위, 내 링크는 영향 없음 | 순서 바꾸기마다 연결 행 여러 개 갱신                 |
| 순서 B. 링크 자체에 순서                            | 단순                                                    | 버킷마다 다른 순서를 못 가진다(사용자 요구와 어긋남) |
| 메모 A. 연결 행의 `note`(버킷 안 링크마다)          | ADR-018 2번 자리 그대로, 원본·다른 버킷과 섞이지 않음   | 같은 링크의 메모가 버킷마다 따로라 한곳에서 못 본다  |
| 메모 B. 버킷 전체 메모 하나                         | 단순                                                    | "이 링크를 고른 이유" 같은 비교용 메모를 못 단다     |

- 추천 및 근거: 주인 A · 순서 A · 메모 A(사용자 결정 2026-12-07). 내 링크는 버킷과 상관없이 모두 모이는 곳이고, 우선순위는 **버킷 안에서만** 정한다(사용자 2026-12-07).
- 관련 ADR: [ADR-023](../decisions/ADR-023-workspace-and-bucket-items.md).

## 사용자 흐름 및 수용 기준

### 워크스페이스

- [x] AC-01 개인 워크스페이스: 가입(이메일·소셜)할 때 같은 트랜잭션에서 개인 워크스페이스 1개를 만든다. 기존 사용자는 마이그레이션이 하나씩 만든다. 사용자당 개인 워크스페이스는 하나(유일 제약). 버킷 API는 로그인한 사용자의 개인 워크스페이스로 소유를 확인한다(`workspaces.owner_user_id`).

### 버킷 목록·만들기·수정·삭제 (BKT-01)

- [x] AC-02 목록: `GET /api/buckets` → 내 버킷. 각 항목 `id · title · description · coverArt · itemCount · createdAt · updatedAt`. `itemCount`는 휴지통에 없는 링크만 센다. 정렬 `sort=updated`(기본, `updatedAt` 내림차순) · `created`(내림차순) · `name`(카테고리와 같은 한글 → 영문 → 숫자 순). 페이지 없이 전부(사용자당 최대 200개).
- [x] AC-03 만들기: `POST /api/buckets { title, description? }` → `201` 버킷. 제목은 앞뒤 공백을 지우고 1~40자, 설명은 0~200자(빈 문자열은 NULL). 같은 이름 허용. 사용자당 200개를 넘으면 `422 BUCKET_LIMIT`(카테고리 한도와 같은 상태 코드). 만든 뒤 화면은 그 버킷 상세로 간다.
- [x] AC-04 수정: `PATCH /api/buckets/:id { title?, description?, coverArt? }`. `coverArt`는 0~7(중성 아트 8장 중 하나) 또는 `null`(버킷 ID로 자동). 아무 항목도 없으면 400.
- [x] AC-05 삭제: `DELETE /api/buckets/:id` → `204`. 버킷과 연결 행(순서·버킷 메모)만 지운다. 링크는 내 링크에 그대로 있다. 화면은 "‘이름’ 버킷을 삭제할까요? 링크는 내 링크에 남아요. 순서와 버킷 메모는 사라져요." 확인 뒤 지운다.
- [x] AC-06 마지막 변경: 버킷의 `updatedAt`은 이름·설명·표지 수정, 링크 넣기·빼기, 순서 바꾸기, 버킷 메모 저장 때 바뀐다(목록의 "N일 전").

### 버킷에 링크 넣기·빼기 (BKT-02 · LINK-01)

- [x] AC-07 넣기: `POST /api/bucket-items { bucketIds: 1~20개, bookmarkIds: 1~100개 }` → `200 { results: [{ bucketId, addedCount, skippedCount }] }`. 한 트랜잭션. 이미 들어 있는 링크는 건너뛰고(`skipped`), 새로 넣은 링크는 **버킷 맨 뒤**에 고른 순서대로 붙는다. 링크 복사 없음(ADR-018). 버킷 상세 "+ 링크 추가"는 `bucketIds` 하나, 내 링크 "버킷에 추가"는 여러 개.
- [x] AC-08 버킷당 한도: 연결 행이 500개를 넘게 되면 아무것도 넣지 않고 `422 BUCKET_ITEM_LIMIT`.
- [x] AC-09 빼기: `POST /api/buckets/:id/items/remove { bookmarkIds: 1~100개 }` → `{ removedCount }`. 연결 행만 지운다(링크·다른 버킷은 그대로). 화면은 바로 빼고 "N개를 버킷에서 뺐어요 [되돌리기]" 토스트(5초). 되돌리기는 같은 링크를 넣고 순서를 빼기 전으로 되돌린다(`POST bucket-items` + `PUT order`).
- [x] AC-10 버킷에 추가 모달(LINK-01): `GET /api/buckets?bookmarkIds=a,b`(1~100개)면 각 버킷에 `containsCount`(고른 링크 중 이미 들어 있는 수)를 함께 준다. 모달은 "고른 링크 중 N개 들어 있음", 모두 들어 있으면 체크된 채 비활성 "모두 들어 있음". 모달 안 "새 버킷 만들고 넣기"는 만들기 모달 → 만들면 바로 넣고 닫는다. 넣은 뒤 "‘이름’에 N개 넣었어요 [버킷 보기]" 토스트.
- [x] AC-11 링크 응답의 버킷: `GET /api/bookmarks` 항목에 `buckets: [{ id, title }]`(이 링크가 들어 있는 버킷, 버킷 이름순). 내 링크 분류 줄의 버킷 알약(버킷 아이콘 + 테두리)으로 그리고, 누르면 그 버킷 상세로 간다.

### 버킷 상세·순서·버킷 메모 (BKT-02)

- [x] AC-12 상세: `GET /api/buckets/:id` → 버킷. `GET /api/buckets/:id/items?sort=manual|added_desc|added_asc|title&q=` → 링크 목록(내 링크와 같은 링크 응답) + `position · note · addedAt`. 휴지통 링크는 빠진다. 페이지 없이 전부(최대 500). `q`는 제목·주소·태그·버킷 메모에서 찾는다.
- [x] AC-13 직접 순서가 기본: 버킷 상세의 기본 정렬은 `manual`(`position` 오름차순). 줄 앞에 ⋮⋮ 손잡이와 순번(1, 2, 3…)을 보인다. 다른 정렬·검색 중에는 손잡이·순번을 숨기고 순서를 바꿀 수 없다.
- [x] AC-14 순서 바꾸기: `PUT /api/buckets/:id/order { bookmarkIds }` — 보이는(휴지통이 아닌) 링크 전부를 새 순서로 보낸다. 서버는 0부터 다시 매기고, 휴지통 링크의 연결 행은 그 뒤에 원래 상대 순서로 둔다. 보낸 목록이 지금 들어 있는 링크와 다르면 `409 BUCKET_ORDER_CONFLICT`("다른 곳에서 버킷이 바뀌었어요. 최신 목록을 불러왔어요.") → 화면은 목록을 다시 받는다.
  - PC: 손잡이를 끌어 놓으면 바로 저장(낙관적). 실패하면 원래 자리로 되돌리고 서버 문구 토스트. 키보드: 손잡이에서 Space로 잡고 ↑↓, Space로 놓기, Esc로 취소. 화면 읽기에 "N번째로 옮겼어요".
  - "맨 위로"(⋯ 메뉴·선택 막대): 고른 링크를 지금 순서대로 맨 위에 붙인다. 모바일 ⋯ 시트: 맨 위로 · 위로 · 아래로(맨 위·맨 아래면 해당 버튼 비활성).
- [x] AC-15 버킷 메모: `PATCH /api/buckets/:id/items/:bookmarkId { note }` — 0~500자, 빈 문자열·공백만이면 NULL. 이 버킷에서만 보이고 원본 링크·다른 버킷과 상관없다. 상세: 비어 있으면 "+ 메모" → 그 자리에서 입력칸([취소] [저장], ⌘Enter 저장, Esc 취소, 입력이 있으면 취소 전 확인 없음 — 원래 값으로 돌아갈 뿐). 저장된 메모는 회색 칸, 누르면 다시 수정.
- [x] AC-16 ⋯ 메뉴(버킷 안): 맨 위로 · 메모 쓰기(있으면 "메모 수정") · 링크 수정(LINK-03 모달, "내 링크와 다른 버킷, 공유 페이지에도 함께 바뀌어요" 안내) · 다른 버킷에도 넣기(버킷에 추가 모달, 지금 버킷은 "모두 들어 있음") · 버킷에서 빼기. 링크 삭제는 없다(ADR-018 3번).
- [x] AC-17 선택 막대(버킷 안): "N개 선택 · 비교 · 맨 위로 · 다른 버킷에도 넣기 · 카테고리 변경 · 버킷에서 빼기 · ✕". [비교]는 2~4개일 때만 누를 수 있고, 아니면 비활성 + 도움말 "2~4개를 골라 주세요". 카테고리 변경은 기존 일괄 변경(FEAT-008 AC-19)을 그대로 쓴다.
- [x] AC-18 + 링크 추가 패널: "저장한 링크에서 고르기" — 범위 탭(최근 저장 = 내 링크 첫 페이지 · 미분류 · 전체, [더 보기]로 이어 받기) · 찾기(받아 온 링크 안에서 제목·주소·태그, 링크 검색 서버가 생기면 바꾼다) · 체크 목록. 이미 들어 있는 링크는 체크된 채 비활성 "이미 들어 있음". [N개 넣기] = AC-07. 새 주소 저장 칸은 없다(ADR-018 4번).

### 비교 (BKT-03)

- [x] AC-19 진입: 상세 선택 막대 [비교](2~4개) 또는 머리 [비교하기](누르면 선택 모드 + "비교할 링크를 2~4개 골라 주세요"). 주소 `/buckets/:id/compare?ids=a,b,c`. 새 API 없음(AC-12 목록에서 고른다).
- [x] AC-20 열: 고른 링크를 **버킷 순서대로** 열로 놓는다(PC 최대 4열). 열 = "버킷 N번째" · 이미지(16:10) · 제목(2줄) · 주소 · 카테고리·태그 · 요약 · 이 버킷 메모. 같은 줄끼리 높이를 맞춘다. 요약은 요약 기능이 생기기 전까지 칸을 숨긴다.
- [x] AC-21 비교 중 메모: 입력을 멈추고 1초 뒤 자동 저장(AC-15 API). 위쪽에 "메모는 바로 저장돼요", 저장 실패 시 칸 아래 서버 문구 + 다시 시도.
- [x] AC-22 열 동작: 열기 ↗(새 탭) · 맨 위로(버킷 1번째로, 칩 갱신) · 빼기(버킷에서 빼기, 되돌리기 토스트) · ✕(비교에서만 닫기). "하나 더 고르기"(4개 미만일 때)는 이 버킷 링크에서 고르는 작은 목록. 열이 1개 이하가 되면 상세로 돌아간다. 주소의 `ids` 중 버킷에 없는 것은 무시한다.
- [x] AC-23 모바일: 한 번에 1열, 좌우로 넘기기, 위에 "1/3". 규칙은 같다.

### 홈·메뉴

- [x] AC-24 메뉴: 위쪽 막대·모바일 하단 탭의 "버킷"이 `/buckets`로 간다(준비 중 해제).
- [x] AC-25 홈 버킷 섹션: 최근 업데이트 버킷 3개 + "+ 새 버킷" 타일. 카드는 버킷 상세 링크. 버킷 0개면 점선 "+ 첫 버킷 만들기" 타일 하나와 한 줄 설명(HOME-02 빈 상태 규칙).

### 권한·삭제·복구

- [x] AC-26 권한: 남의 버킷·없는 버킷은 404 `NOT_FOUND`(다른 기능과 같은 코드, 문구 "버킷을 찾을 수 없어요."). 요청 하나에 문제가 있는 링크가 하나라도 섞이면 아무것도 바꾸지 않는다: 넣기에 남의·휴지통·없는 링크 → 404 `BOOKMARK_NOT_FOUND`, 빼기·메모에 이 버킷에 없는 링크 → 404 `BUCKET_ITEM_NOT_FOUND`, 순서 목록이 지금 들어 있는 링크와 다름 → 409 `BUCKET_ORDER_CONFLICT`.
- [x] AC-27 휴지통과 버킷: 링크를 휴지통으로 보내면 버킷 목록·개수·비교에서 빠지지만 연결 행(자리·메모)은 남는다. 복구하면 원래 자리·메모 그대로 돌아온다. 휴지통 비우기·영구 삭제는 연결 행도 지운다(FK `ON DELETE CASCADE`).

## 데이터 계약

- 서버 소유 값: 워크스페이스, 버킷 제목·설명·표지 번호, 버킷 안 순서(`position`), 버킷 메모, `itemCount`·`containsCount`, `updatedAt`, 한도(버킷 200개/사용자, 링크 500개/버킷).
- 프론트 전용 파생 값: 표지가 `null`일 때 버킷 ID로 고른 아트(기존 `bucket-art.ts`), 순번(목록 순서), 끌기 중 미리보기, 비교 열 구성(`ids`).
- API 응답(버킷): `{ id, title, description: string|null, coverArt: number|null, itemCount, createdAt, updatedAt, containsCount? }`.
- API 응답(버킷 안 링크): `{ bookmark: 링크 응답(GET /api/bookmarks 항목과 같음), position, note: string|null, addedAt }`.
- 오류 문구(ADR-009, 서버 `message` 그대로 표시):

  | status | code                  | 상황                         | 문구                                                   |
  | ------ | --------------------- | ---------------------------- | ------------------------------------------------------ |
  | 400    | VALIDATION_FAILED     | 제목 길이·개수 범위 등       | (공통 검증 문구)                                       |
  | 404    | NOT_FOUND             | 남의·없는 버킷               | 버킷을 찾을 수 없어요.                                 |
  | 404    | BOOKMARK_NOT_FOUND    | 넣을 링크가 남의·휴지통·없음 | 링크를 찾을 수 없어요. 목록을 새로고침해 주세요.       |
  | 404    | BUCKET_ITEM_NOT_FOUND | 버킷에 없는 링크를 빼기·메모 | 이 버킷에 없는 링크예요.                               |
  | 422    | BUCKET_LIMIT          | 버킷 200개 초과              | 버킷은 200개까지 만들 수 있어요.                       |
  | 422    | BUCKET_ITEM_LIMIT     | 버킷당 링크 500개 초과       | 버킷 하나에 링크는 500개까지 넣을 수 있어요.           |
  | 409    | BUCKET_ORDER_CONFLICT | 순서 목록이 지금 버킷과 다름 | 다른 곳에서 버킷이 바뀌었어요. 최신 목록을 불러왔어요. |

- DB 변경/마이그레이션(ADR-023):
  - `workspaces(id uuid PK, owner_user_id uuid FK users ON DELETE CASCADE(카테고리와 같다), kind workspace_kind('personal'), name varchar(60), created_at, updated_at)`, 유일 `(owner_user_id) WHERE kind = 'personal'`. 기존 사용자마다 1행 INSERT(이름 "내 워크스페이스").
  - `buckets(id uuid PK, workspace_id uuid FK workspaces ON DELETE CASCADE, title varchar(40), description varchar(200) NULL, cover_art smallint NULL CHECK 0~7, created_at, updated_at)`, 인덱스 `(workspace_id, updated_at DESC)`.
  - `bucket_items(bucket_id FK buckets ON DELETE CASCADE, bookmark_id FK bookmarks ON DELETE CASCADE, position int, note varchar(500) NULL, created_at, updated_at)`, PK `(bucket_id, bookmark_id)`, 인덱스 `(bucket_id, position)`, `(bookmark_id)`(링크 응답의 버킷 목록·FK).
  - `position`은 유일 제약을 두지 않는다(순서 전체 다시 매기기 중 충돌 방지). 같은 값이면 `created_at`·`bookmark_id`로 정렬.
  - `mcp_enabled`는 MCP 기능에서 붙인다(이번 마이그레이션에 넣지 않음).

## UX 및 디자인

- 진입/빈 상태: 버킷 0개(목록·홈), 링크 0개(상세: 빈 안내 + [+ 링크 추가]만, 모두 선택·검색·정렬·비교 숨김). 로딩은 기존 목록 스켈레톤.
- 접근성: 손잡이는 `button`(이름 "순서 바꾸기: 제목 — N번째"), 끌기 결과는 `aria-live`로 알림. 메모 입력칸 레이블 "이 버킷 메모: 제목". [비교] 비활성 사유는 `aria-describedby`.
- 재사용: 내 링크 줄·카드(`BookmarkList`·썸네일 체크박스), 선택 막대, LINK-03 수정 모달, 카테고리 일괄 변경 모달, 토스트(Radix), `bucket-art.ts`·`BucketTiles`. 끌어 놓기 라이브러리는 구현 전에 고른다(후보 `@dnd-kit/sortable`, 의존성 추가는 사용자 확인 후).

## 영향도 및 주의사항

- 기존 Feature 및 회귀 위험: 가입 트랜잭션에 워크스페이스 INSERT가 붙는다(FEAT-003·004 가입 테스트 다시 돌림). `GET /api/bookmarks` 응답에 `buckets`가 붙어 쿼리가 하나 늘어난다(페이지 20개 기준 IN 조회 1회). 휴지통 비우기(ADR-022)는 FK CASCADE로 연결 행도 지운다.
- 캐시/호출 빈도/무효화: 넣기·빼기·순서·메모 뒤 그 버킷 목록·버킷 목록(개수·updatedAt)을 다시 받는다. 넣기는 내 링크 목록도(버킷 알약). 끌기는 놓을 때 1회만 호출.
- 메모리/동시성/비용/보안: 순서 저장은 트랜잭션 안에서 버킷 행을 `FOR UPDATE`로 잠그고 다시 매긴다(동시 두 탭). 외부·AI 호출 없음. 소유 확인은 모든 버킷 API에서 워크스페이스 기준.
- 롤백 및 데이터 호환성: 새 표 3개뿐이라 코드 revert 후 표를 남겨도 무해. 표를 지우려면 역마이그레이션(DROP)으로 버킷 데이터가 사라진다.

## 테스트 계획

- Unit(API): 제목 정리·길이, 이름순 정렬, 순서 다시 매기기(휴지통 연결 행 뒤로).
- Integration(API, embedded-postgres): AC-01 가입 시 워크스페이스·백필, AC-02~06 CRUD·한도·updatedAt, AC-07~10 넣기(건너뛰기·맨 뒤·여러 버킷·containsCount·한도), AC-11 링크 응답 버킷, AC-12~15 목록·정렬·검색·순서 충돌·메모, AC-26 남의 버킷·링크, AC-27 휴지통·복구·비우기, ADR-018 검증("버킷에서 제목 수정 → 내 링크에도 같은 제목", "버킷에서 빼기 → 내 링크에는 남음").
- Unit(Web): 목록 카드·정렬·빈 상태, 만들기 모달(비활성·글자 수·닫기 확인), 상세 손잡이 보임 조건·키보드 순서·실패 되돌림, 메모 입력·저장, ⋯ 메뉴 항목, 선택 막대 [비교] 활성 조건, 비교 열 순서·자동 저장·열 닫기, 버킷에 추가 모달(containsCount 표시·만들고 넣기), 홈 섹션.
- Regression: FEAT-002 휴지통·복구·비우기, FEAT-003·004 가입, FEAT-008 일괄 카테고리 변경, FEAT-015 목록 필터.

## 구현 결과 (검증 후)

- 변경 파일: DB `prisma/migrations/20261207010000_add_buckets`(workspaces·buckets·bucket_items + 백필), API `apps/api/src/buckets/*`(모듈·서비스·저장소·DTO), 가입 시 워크스페이스(`auth.repository.ts`), 링크 응답 `buckets`(`bookmarks/bookmark-response.ts`로 응답 만들기 분리), 웹 `features/buckets/*`, 라우트 `/buckets`·`/buckets/[id]`·`/buckets/[id]/compare`, 내 링크 "버킷에 추가"(`LinksWithBuckets`)·버킷 알약, 홈 버킷 섹션, 메뉴 활성화, 토스트 버튼(`ToastAction`), `bucket-art.ts`를 `shared/lib`로 이동, 의존성 `@dnd-kit/core`·`sortable`·`utilities`.
- 실행 명령 및 실제 결과(리눅스 VM 사본, Node 22): API 단위 `vitest run` 27파일 187건 PASS · API 통합(embedded-postgres, 마이그레이션 SQL 직접 적용) `src/buckets` 13건 PASS, `src/auth` 55건 PASS, `bookmarks.int` 14건 PASS, 전체 165건 중 164건 PASS(실패 1건은 health의 `_prisma_migrations` 확인 — SQL을 직접 적용한 환경 탓, 기존과 같음) · 웹 `vitest run` 33파일 185건 PASS · `tsc --noEmit`(api·web) PASS · ESLint(api 변경 파일, web `src`) 오류 없음.
- 남은 위험: 끌어 놓기는 jsdom에서 실제 드래그를 흉내 내지 못해 순서 저장은 "맨 위로" 경로로만 자동 테스트했다(손으로 확인 필요). 링크가 많은 버킷(500개)의 목록 성능은 측정하지 않았다. 비교 화면 요약 칸은 요약 기능 전까지 숨김.
