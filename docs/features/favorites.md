# FEAT-015 — 즐겨찾기(★)와 홈 미리보기, ⋯ 메뉴 공유

- Status: Implemented
- Updated: 2026-12-01
- Related: FEAT-002(목록) / FEAT-008(칩 줄·카테고리 수) / FEAT-011(수정) / 화면 LINK-01·HOME-02 / 시안 캔버스 LinksAll-pc·grid-pc·m, Home-v3-pc·m
- API: `PATCH /api/bookmarks/:id { favorite }`, `GET /api/bookmarks?favorite=true`, `GET /api/categories` → `favoriteCount`
- 테스트: `apps/api/src/bookmarks/bookmark-favorite.int.test.ts`, `apps/web/src/features/bookmarks/ui/Favorite.test.tsx`, `apps/web/src/features/home/ui/Home.test.tsx`

## 목적 및 비범위

- 사용자 문제: 자주 여는 링크로 바로 갈 자리가 없다. 저장·정리 흐름(최근 추가한 링크·카테고리)과 별개로 "자주 쓰는 것"을 모아 두고 홈에서 바로 열고 싶다. 링크를 남에게 보내려면 원본을 열어 주소를 복사해야 한다.
- 이번 작업에서 하지 않는 것: 즐겨찾기 순서 바꾸기(끌어 놓기), ★한 순서로 정렬(지금은 저장 순), 자주 연 링크 자동 추천, 수정 모달 안 ★, 버킷 공유(공유 페이지와 별개).

## 검토한 대안

| 선택지                     | 장점                                   | 단점                                             |
| -------------------------- | -------------------------------------- | ------------------------------------------------ |
| A. 사용자가 ★을 직접 켠다  | 원하는 링크가 정확히 뜬다, 데이터 단순 | 한 번 눌러야 한다                                |
| B. 자주 연 링크를 자동으로 | 손이 안 간다                           | 클릭 기록 저장(개인정보·비용), 원하는 게 안 뜸   |
| C. "즐겨찾기" 카테고리로   | 새 데이터 없음                         | 링크당 카테고리 하나(ADR-015)라 다른 분류와 충돌 |

- 추천 및 근거: A(사용자 결정 2026-12-01). ★은 ⋯ 메뉴 안에 두지 않고 줄·카드에서 한 번에 누른다(사용자 결정 "한 뎁스 안 들어가게").
- 관련 ADR: 없음(되돌리기 쉬운 열 추가).

## 사용자 흐름 및 수용 기준

- [x] AC-01 켜고 끄기: 내 링크 줄·카드의 ⋯ 왼쪽 ★ 버튼. 누르면 바로 모양이 바뀌고(꺼짐 빈 ★ / 켜짐 노란 ★, `aria-pressed`), 서버에 `favorite: true|false`. 실패하면 원래 모양으로 돌아가고 서버 문구를 목록 위에 보여 준다. 이미 같은 상태로 보내도 오류 없이 그 상태.
- [x] AC-02 응답: 링크 응답에 `favorite: boolean`. 새로 저장한 링크는 `false`.
- [x] AC-03 목록 필터: `favorite=true`면 즐겨찾기한 활성 링크만, 저장 순(전체와 같은 키셋). 카테고리·미분류 필터와 함께 줄 수 있다. 휴지통 링크는 빠진다(복구하면 ★ 그대로).
- [x] AC-04 칩: 내 링크 칩 줄 맨 앞 "★ 즐겨찾기 N"(N = `favoriteCount`, 활성만). 고르면 목록 제목 "즐겨찾기", 비었으면 "즐겨찾기한 링크가 없어요. 목록의 ★을 눌러 추가해요."
- [x] AC-05 홈 섹션: 저장 카드 바로 아래 "즐겨찾기 N". 1개면 썸네일·제목·도메인을 가로 한 줄로, 2개 이상이면 썸네일 카드(PC 4열, 1280px 이상 6열, 모바일 옆으로 밀기). 최대 6개. 링크 영역은 원본을 새 탭으로 열고, 별도 노란 ★ 버튼은 홈에서 즐겨찾기를 해제한다. 하나도 없으면 섹션을 그리지 않는다.
- [x] AC-06 전체 보기: `/links?chip=favorite` → 즐겨찾기 칩이 골라진 내 링크.
- [x] AC-07 공유: ⋯ 메뉴 = 수정 · 공유 | 삭제. 손가락 기기(`pointer: coarse`)이고 공유 시트가 있으면 OS 공유 시트(제목·주소), 닫으면 아무 알림 없음. 그 밖(PC)은 원본 주소 복사 + 아래 가운데 "링크를 복사했어요."(2.5초, `role=status`). 복사 실패면 "링크를 복사하지 못했어요. 다시 시도해 주세요."
- [x] AC-08 권한: 남의 링크·휴지통 링크에 ★은 404, `favorite`가 불리언이 아니면 400(공통 VALIDATION_FAILED).

## 데이터 계약

- 서버 소유 값: 즐겨찾기 여부(`favorited_at`), 즐겨찾기 수, 목록 순서.
- 프론트 전용 파생 값: 누른 직후의 ★ 모양(낙관적, 응답 뒤 목록을 다시 받아 맞춘다).
- API: `PATCH /api/bookmarks/:id` 본문에 `favorite?: boolean`(다른 항목과 함께 보낼 수 있다, 아무 항목도 없으면 400). `GET /api/bookmarks?favorite=true`. `GET /api/categories` 응답에 `favoriteCount`.
- 오류 문구: 기존 수정(FEAT-011)과 같다(404 NOT_FOUND 등 서버 `message` 그대로).
- DB 변경: `bookmarks.favorited_at TIMESTAMPTZ(3) NULL` + 부분 인덱스 `bookmarks_active_favorite_idx (user_id, created_at DESC, id DESC) WHERE deleted_at IS NULL AND favorited_at IS NOT NULL`. 마이그레이션 `20261201010000_add_bookmarks_favorited_at`. 기존 행은 모두 즐겨찾기 아님.

## UX 및 디자인

- ★ 색 토큰: 켜진 별의 채움 `--favorite-fill`(#ffd400), 윤곽 `--favorite`(라이트 #b07a00, 흰 바탕 대비 3.73:1 / 다크 #f5c04a). 선명한 노란 채움과 대비되는 윤곽을 함께 쓴다. ★ 버튼은 44px, `aria-label="즐겨찾기: 제목"` + `aria-pressed`.
- 홈은 1개일 때 `BookmarkThumb`(row), 2개 이상일 때 `BookmarkThumb`(card)를 쓴다. ★은 같은 색 토큰과 `FavoriteButton`을 재사용한다. 섹션 머리는 다른 홈 섹션과 같은 `Section`(제목·개수·전체 보기).

## 영향도 및 주의사항

- 회귀 위험: 목록 줄 오른쪽에 버튼이 하나 늘어 좁은 모바일에서 제목 폭이 44px 줄어든다. `BookmarkFilter` 타입이 세 칸 객체로 바뀌었다(카테고리·미분류 동시 사용은 서버가 400).
- 캐시: ★을 바꾸면 링크 목록 전체와 카테고리 목록(수)을 다시 받는다(기존 무효화 재사용). 홈은 즐겨찾기 목록을 한 번 더 받는다(첫 페이지 20개).
- 롤백: 열 추가뿐이라 코드만 되돌려도 된다(열은 남아도 무해).

## 테스트 계획

- Integration(API): AC-01·02 켜고 끄기·목록 반영, AC-03·04 필터·휴지통 제외·수, AC-05(=AC-08) 남의 링크 404·잘못된 값 400.
- Unit(Web): ★ 낙관적 토글·실패 되돌림, 칩 맨 앞·필터 요청, ⋯ 메뉴 순서·PC 복사 알림, 홈 섹션 보임·숨김·전체 보기 주소.
