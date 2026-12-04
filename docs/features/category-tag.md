# FEAT-008 — 카테고리·태그 CRUD와 링크 분류

- Status: 부분 구현 (2026-11-22: 만들기·목록·적용 = AC-01·02·07·08·09·12 / 정렬·고정·링크 응답의 카테고리 이름 = AC-14·15·16 / 고르기 부품 = AC-13. 2026-11-27: 삭제 = AC-04(별칭 제외) / 목록 필터 `categoryId`·`uncategorized` = AC-11(`tag` 제외) / 내 링크 칩 줄·관리 모달의 고정·삭제 = AC-17 일부. 2026-12-04: 이름 변경·병합 = AC-05(별칭 제외)·AC-17 관리 모달 이름 바꾸기. 별칭·태그 API는 다음 범위)
- Updated: 2026-11-27 (내 링크 카테고리 칩 줄·필터·삭제)
- Related: PRD v0.3 카테고리·태그 정책 / ADR-015 / spec 04 / 화면 CAT-01·LINK-01·LINK-03 / [정책 기획서](https://claude.ai/artifact/TiYqnwWyza9FGxkXQw4jh8) / [홈 와이어프레임](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx)

## 목적 및 비범위

- 사용자 문제: 저장한 링크가 한 목록에 쌓여 다시 찾기 어렵다. 링크를 한 서랍(카테고리)에 넣고, 키워드(태그)로 좁혀 찾고 싶다.
- 이번 작업에서 하지 않는 것: 화면(FEAT-009 앱 틀·홈), AI 분류 제안(LINK-04), 하위 카테고리, 색·아이콘, 고정 순서를 손으로 바꾸기, 카테고리 휴지통, 유사 이름 차단(막지 않고 고르기 목록에서 보여 준다, AC-13), 검색(링크 제목 등 메타데이터 수집 전이라 URL만 검색 가능 — 메타데이터 기능과 함께).

## 검토한 대안

| 선택지                        | 장점                               | 단점                                               |
| ----------------------------- | ---------------------------------- | -------------------------------------------------- |
| A. N:M + 이동/추가 둘 다      | 한 링크를 여러 서랍에서 볼 수 있다 | 어디 뒀는지 헷갈리고, 매번 이동/추가를 골라야 한다 |
| B. 링크당 0~1개 + 태그 + 버킷 | 링크는 늘 한 곳, 이동이 단순       | 두 서랍 동시 노출은 태그·버킷으로 대신해야 한다    |

- 추천 및 근거: B. 카테고리의 목적이 "쉽게 찾기"이고, 여러 기준 묶음은 태그와 버킷이 맡는다(사용자 결정).
- 관련 ADR: ADR-015

## 사용자 흐름 및 수용 기준

- [x] AC-01 카테고리를 만들면 목록에 이름순으로 나타나고 링크 수가 함께 온다.
- [x] AC-02 "여행"이 있을 때 " 여행 "·"TRAVEL"/"travel"처럼 정규화 후 같은 이름(별칭 포함)을 만들면 409와 기존 ID를 반환한다.
- [ ] AC-03 카테고리를 고르지 않고 저장한 링크는 미분류, 고르고 저장한 링크는 그 카테고리에 나타난다. 이미 저장된 링크를 다시 저장할 때 카테고리를 주면 무시하지 않고 그 카테고리로 옮기지 않는다(기존 값 유지, 응답 200).
- [x] AC-04 카테고리를 삭제하면 그 안의 링크는 남고 미분류가 된다(휴지통 링크 포함). 별칭도 함께 지워진다(별칭은 병합 범위에서 생긴다. 지금은 테이블이 없다).
- [ ] AC-05 A를 B로 병합하면 A의 링크가 모두 B로 옮겨지고 A는 사라지며, A 이름으로 다시 만들면 409로 B를 안내한다. 자기 자신으로 병합하면 400.
- [ ] AC-06 링크에 태그 이름 목록을 주면 없는 태그는 만들고 연결한다. 11번째 태그는 422이고 기존 연결은 바뀌지 않는다.
- [x] AC-07 다른 사용자의 카테고리·태그는 조회·수정·삭제·병합·연결할 수 없다(404). 링크에 남의 카테고리 ID를 주면 404.
- [x] AC-08 같은 이름으로 동시에 생성 요청이 와도 카테고리·태그는 하나만 생긴다.
- [x] AC-09 A의 링크를 B로 옮기면(`categoryId` 변경) A에서 사라지고 B에 나타나며 태그 연결은 그대로다. `null`이면 미분류.
- [ ] AC-10 `GET /api/tags?categoryId=`는 그 카테고리의 활성 링크에 쓰인 태그만 돌려준다.
- [x] AC-11 목록 `GET /api/bookmarks`는 `categoryId`·`uncategorized=true`·`tag` 필터를 지원하고 응답에 각 링크의 `categoryId`와 `tags`를 담는다. (2026-11-27: `categoryId`·`uncategorized` 구현. 둘을 함께 주면 400, 남의 카테고리면 빈 목록, 휴지통(`status=deleted`)에도 같은 필터. `tag` 필터는 태그 API와 함께)
- [x] AC-16 링크 응답은 카테고리 **이름까지** 담는다: `category: { id, name } | null`(2026-11-22 사용자 요청 — 내 링크 줄에 카테고리 이름을 보여 준다). 화면이 카테고리 목록을 따로 받지 않아도 이름이 나온다. 기존 `categoryId`는 당분간 함께 둔다(쓰는 곳을 옮긴 뒤 뺀다).
- [ ] AC-17 관리 모달(2026-11-22 사용자 결정): 내 링크 칩 줄 끝 **[관리]**로 모달을 연다. 줄마다 핀 · 이름 · 링크 수 · 이름 바꾸기 · 합치기 · 삭제이고, 고정한 것이 "고정" 머리글 아래 먼저 온다. 바닥에 전체 개수와 고정 한도("6개 · 고정 1/8")를 적는다. **별도 관리 화면(`/categories`)은 만들지 않는다.** 고정은 고르기 부품(AC-13)에서도 바로 누르지만, **이름 바꾸기·합치기·삭제는 이 모달에서만** 한다(고르다가 잘못 누르는 것을 막는다).
- [x] AC-18 저장하면서 카테고리(2026-12-01 사용자 결정): 홈·내 링크 저장 카드와 모바일 [링크 추가] 시트의 "추가 정보"에 **제목 → 카테고리 → 태그**. 카테고리는 고르기 부품(AC-13)의 채운 칸 모양이고, 골라 둔 것이 있으면 목록 맨 위에 "선택 안 함(미분류)". 안 고르면 미분류. `POST /api/bookmarks { categoryId? }`(uuid, 남의·없는 카테고리는 404, 형식 오류 400). 이미 저장된 링크(200)는 제목·태그처럼 카테고리도 바꾸지 않는다(FEAT-010 AC-03). 저장하면 칸을 비우고 추가 정보를 접는다. 모바일은 [저장]이 폼 맨 아래. 시안: 캔버스 "링크 저장 — 추가 정보에 카테고리". 앱 공유 시트도 같은 구성으로 간다(앱 단계).
  - 이름 바꾸기: 줄 안에서 입력칸(밑줄)으로 바뀐다. Enter·[저장] 저장, Esc·[취소] 취소, 1~20자. 이름만 바뀌고 링크 연결은 그대로이며 정렬 자리는 옮겨간다(AC-14).
  - **이미 있는 이름이면 409를 오류로만 보여 주지 않고 합치기를 권한다**: "○○으로 합칠까요? '△△'의 링크 N개가 '○○'으로 옮겨지고 '△△'은 사라져요. 태그는 그대로예요."([취소] / [합치기], AC-05의 merge를 호출)
  - 삭제 확인 모달에는 **링크가 지워지지 않고 미분류가 된다**는 것과 링크 수를 적는다(AC-04). 링크가 0개여도 확인한다.
  - 화면 정책은 `docs/screens/CAT-01-category-manage.md`가 기준이다. 시안: 캔버스 "CAT-01 카테고리 칩 줄·관리 모달".
- [x] AC-12 상한: 사용자당 카테고리 100개·태그 500개를 넘으면 422.
- [x] AC-13 고르기 부품: 검색 + 고르기 + 만들기를 한 부품으로(2026-11-22 개정, 이전에는 드롭다운 `select` + 맨 아래 "새 카테고리"). 홈·내 링크가 같은 부품을 쓴다.
  - 열면 **전체 목록이 바로 보인다**(글자를 안 넣어도 고를 수 있다). 커서는 검색칸에 둔다. 줄마다 이름과 활성 링크 수, 고정 핀을 보여 준다.
  - 글자를 넣으면 좁혀진다. **찾기는 공백을 떼고 영문 소문자로 맞춰 비교한다**(정규화 중복 판정보다 느슨하다): "모션"으로 "모션 그래픽"·"모션그래픽"이 모두 나온다. 비슷한 이름을 새로 만드는 일을 입구에서 막는 장치이고, 따로 경고를 띄우지 않는다.
  - 목록 **맨 아래에만** `새 카테고리 "<입력한 이름>" 만들기`를 둔다. 누르면 만들고(`POST /api/categories`) 그 링크에 바로 적용한다(`PATCH /api/bookmarks/:id`). 이름이 비어 있으면 그 줄을 그리지 않는다.
  - 키보드: ↑↓로 목록을 옮기고 Enter로 고른다. 목록에 들어가지 않은 채 Enter를 누르면 만든다. 단, **정규화 기준으로 똑같은 이름이 이미 있으면 만들지 않고 그 카테고리를 고른다**(서버 409와 같은 결과). Esc는 닫는다.
  - 같은 이름을 서버가 409로 돌려주면(목록이 최신이 아니거나 동시 생성) 오류로 보여 주지 않고 받은 기존 ID로 적용한다. 1~20자를 벗어나면 만들기 줄을 막고 서버 문구를 보여 준다(07-BRAND §6). 만들기에 실패하면 링크는 그대로 미분류로 남는다.
  - 카테고리가 하나도 없으면 목록 대신 안내("아직 카테고리가 없어요…")를 두고 입력한 이름으로 바로 만든다. 고를 것이 없으니 줄의 [저장]은 누를 수 없다.
  - 모바일은 아래에서 올라오는 시트로 연다(좁은 줄에 드롭다운을 띄우지 않는다). 닫기·Esc·바깥 누름으로 닫는다.
  - 카테고리를 정한 링크도 목록에 남고 그 카테고리가 골라진 채로 보인다(D-19). 시안: 홈 와이어프레임 "홈 1-B — 상태와 예외" 7번.
- [x] AC-14 정렬: 목록 순서는 서버가 정한다(DB collation은 환경마다 달라 쓰지 않는다). **고정한 것 먼저(고정한 순서) → 첫 글자 종류(한글 → 영문 → 숫자 → 그 밖: 특수문자·한자·일본어 등) → 같은 종류 안에서는 한국어 기준 이름순**(2026-11-22 사용자 결정).
- [x] AC-15 고정: 자주 쓰는 카테고리를 목록 맨 위에 고정한다. `PATCH /api/categories/:id { pinned }`로 켜고 끄며, 같은 상태를 다시 보내도 성공한다(멱등). 고정은 **사용자당 8개까지**이고 넘으면 422. 고르기 목록에서 고정 묶음을 "고정" 머리글 아래 먼저 보여 준다. 자동으로 자주 쓰는 것을 추려 주는 기능은 넣지 않는다(손으로 고정한다).

- [x] AC-19 내 링크에서 체크박스로 1개 이상 고르고 [카테고리 변경]을 누르면 모달이 열린다. 검색은 AC-13과 같고 목록에서 한 카테고리를 고르거나 새로 만들 수 있다. 이 모달에는 삭제·이름 바꾸기·고정이 없다. [변경] 전에는 링크가 바뀌지 않는다. 취소·✕·Esc는 링크 선택을 유지한다. 성공하면 선택한 활성 링크 전부의 `categoryId`가 한 번에 바뀌고, 목록·카테고리 개수를 다시 받은 뒤 선택을 푼다. 실패하면 어느 링크도 바뀌지 않고 모달·선택을 유지하며 서버 `message`를 보여 준다. 공유 페이지 만들기는 범위 밖이다(2026-12-04 사용자 결정).

## 데이터 계약

- 서버 소유 값: 이름 정규화(앞뒤 공백 제거, 연속 공백 1칸, NFC, 영문 소문자)와 중복 판정, 정렬(이름순, `ko` collation), 링크 수, 상한, 미분류 판정.
- 프론트 전용 파생 값: 없음. 화면은 서버 값만 그린다.
- API 요청/응답/오류:

  | 메서드 | 경로                      | 설명                                                                                                                                                                                                                                          |
  | ------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | GET    | /api/categories           | `{ items: [{ id, name, bookmarkCount, pinned }], totalCount, uncategorizedCount }` 정렬은 AC-14. 뒤의 두 수는 칩 줄의 전체·미분류(활성 링크, 2026-11-27)                                                                                      |
  | POST   | /api/categories           | `{ name }` → 201 카테고리                                                                                                                                                                                                                     |
  | PATCH  | /api/categories/:id       | `{ name?, pinned? }` 이름 변경·고정(보낸 항목만)                                                                                                                                                                                              |
  | DELETE | /api/categories/:id       | 204. 링크는 미분류로                                                                                                                                                                                                                          |
  | POST   | /api/categories/:id/merge | `{ targetId }` → 200 대상 카테고리                                                                                                                                                                                                            |
  | GET    | /api/tags                 | `?categoryId=` 선택. `{ items: [{ id, name }] }` 이름순                                                                                                                                                                                       |
  | PATCH  | /api/tags/:id             | `{ name }`                                                                                                                                                                                                                                    |
  | DELETE | /api/tags/:id             | 204. 연결만 사라짐                                                                                                                                                                                                                            |
  | POST   | /api/bookmarks            | 기존 + `categoryId?`                                                                                                                                                                                                                          |
  | PATCH  | /api/bookmarks/:id        | `{ title?, categoryId?: string \| null }` 보낸 항목만 고친다. 둘 다 없으면 400                                                                                                                                                                |
  | POST   | /api/bookmarks/bulk       | `{ ids: string[], categoryId: string }` → `{ updatedCount: number }`. 중복 없는 활성 링크 ID 1~100개, 같은 사용자 소유여야 한다. 권한·상태·카테고리를 모두 확인한 뒤 한 트랜잭션에서 적용한다. 하나라도 실패하면 전부 변경하지 않는다(AC-19). |
  | PUT    | /api/bookmarks/:id/tags   | `{ names: string[] }` 통째 교체                                                                                                                                                                                                               |
  | GET    | /api/bookmarks            | 기존 + `categoryId`·`uncategorized`·`tag` 필터                                                                                                                                                                                                |

- 오류 문구(ADR-009, 서버 `message` 그대로 표시):

  | status | code               | 상황                                                  | 문구                                                                |
  | ------ | ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------- |
  | 409    | CATEGORY_DUPLICATE | 같은 이름(별칭 포함) 존재                             | 이미 같은 이름의 카테고리가 있어요.                                 |
  | 409    | TAG_DUPLICATE      | 태그 이름 변경 시 중복                                | 이미 같은 이름의 태그가 있어요.                                     |
  | 400    | VALIDATION_FAILED  | 카테고리 1~20자·태그 1~30자                           | 카테고리 이름은 1~20자로 입력해 주세요. (태그 1~30자)               |
  | 400    | MERGE_SAME         | 자기 자신에게 병합                                    | 다른 카테고리를 골라 주세요.                                        |
  | 422    | CATEGORY_LIMIT     | 사용자당 100개 초과                                   | 카테고리는 100개까지 만들 수 있어요.                                |
  | 422    | CATEGORY_PIN_LIMIT | 고정 8개 초과                                         | 고정은 8개까지 할 수 있어요.                                        |
  | 422    | TAG_LIMIT          | 사용자당 500개 초과                                   | 태그는 500개까지 만들 수 있어요.                                    |
  | 422    | BOOKMARK_TAG_LIMIT | 링크당 10개 초과                                      | 링크 하나에 태그는 10개까지 달 수 있어요.                           |
  | 404    | NOT_FOUND          | 없거나 남의 항목                                      | 카테고리를 찾을 수 없어요. (태그는 "태그를")                        |
  | 404    | NOT_FOUND          | 일괄 변경 대상 중 없거나 남의 링크·휴지통 링크가 있음 | 링크를 찾을 수 없어요.                                              |
  | 400    | VALIDATION_FAILED  | 일괄 변경 ID가 비었거나 중복·형식 오류                | 선택한 링크를 확인해 주세요.                                        |
  | 400    | VALIDATION_FAILED  | 일괄 변경 대상이 100개 초과                           | 입력한 내용을 확인해 주세요. (모달에서 100개 초과를 미리 막고 안내) |

- DB 변경/마이그레이션:
  - AC-19는 기존 `bookmarks.category_id`만 갱신한다. 새 테이블·마이그레이션은 없다. 대상 검증과 갱신은 같은 트랜잭션에서 수행하고 `user_id`·활성 상태로 범위를 제한한다.
  - `categories(id, user_id, name, normalized_name, created_at, updated_at, pinned_at)` UNIQUE `(user_id, normalized_name)`. `pinned_at`은 NULL이면 고정 안 함이고, 고정한 순서를 그 값으로 정렬한다(AC-15)
  - `category_aliases(id, category_id, user_id, normalized_alias)` UNIQUE `(user_id, normalized_alias)`, 카테고리 삭제 시 CASCADE
  - `tags(id, user_id, name, normalized_name, …)` UNIQUE `(user_id, normalized_name)`
  - `bookmark_tags(bookmark_id, tag_id)` PK 복합, 양쪽 CASCADE
  - `bookmarks.category_id` NULL 허용, FK `ON DELETE SET NULL`, 인덱스 `(user_id, category_id, created_at DESC, id DESC) WHERE deleted_at IS NULL`
  - 이름 중복은 카테고리 이름과 별칭을 함께 본다: 생성·이름 변경 시 같은 트랜잭션에서 별칭 테이블도 확인한다. 별칭과 이름 사이의 동시성 경합은 드물어 UNIQUE 두 개 + 트랜잭션 검사로 충분하다(남은 위험 참조).

## UX 및 디자인

- 이 기능은 API만 다룬다. 화면은 FEAT-009(앱 틀·홈 E버전)와 CAT-01·LINK-03 명세에서 다룬다.
- 예외로 AC-13(최근 추가한 링크에서 만들기)은 이 기능의 API를 처음 쓰는 화면이라 여기 함께 적는다. 시안: 홈 와이어프레임 "홈 1-B — 상태와 예외" 7번(있음·고르기 열림·0개·만드는 중·이미 있는 이름·20자 초과). 줄의 버튼 순서는 [카테고리 선택] [저장] [건너뛰기](2026-11-21 변경, 이전 [고르기] [건너뛰기] [저장]). 이미 저장된 링크에 카테고리를 정하는 영역이고 [저장] = 정리 완료. 카테고리를 정한 링크도 목록에 남는다(D-19). 화면 정책은 `docs/screens/HOME-02-home.md`가 기준.
- 카테고리 썸네일(사용자 요청, 2026-11-15): 홈 카테고리 카드는 이름 + Keepio 캐릭터 얼굴 썸네일만 보여 준다. 썸네일은 카테고리 ID로 정해지는 표시용 값이라 API·DB에 필드를 두지 않는다(새로고침해도 같은 얼굴). 사용자가 직접 고르는 기능이 생기면 그때 서버 필드로 옮긴다. 상세는 FEAT-009.

## 영향도 및 주의사항

- 기존 Feature 및 회귀 위험: FEAT-001 저장(중복 반환 시 카테고리 처리, AC-03), FEAT-002 목록(필터 추가, 키셋 페이지 유지), 휴지통 링크의 카테고리·태그 연결은 유지된다(복구 시 그대로).
- AC-19 회귀 위험: 여러 목록 페이지에서 고른 ID, 적용 도중 삭제되거나 권한이 바뀐 링크, 카테고리 칩 수·현재 필터의 갱신. 단일 링크 수정·삭제와 저장 동작은 그대로여야 한다.
- AC-19 검증 범위(구현 단계): API 통합 테스트 `apps/api/src/bookmarks/bookmark-bulk.int.test.ts`(전체 성공·일부 대상 없음/휴지통/남의 링크·카테고리 권한·100개 초과·원자성), 웹 `apps/web/src/features/bookmarks/ui/AllLinksCategories.test.tsx`(모달 열기·검색·만들기·취소·성공·실패·선택 유지), 카테고리 고르기 기존 테스트.
- AC-19 비용: DB 행은 새로 만들지 않고 선택한 링크의 기존 `category_id`를 갱신한다. 카테고리 새로 만들기를 누를 때만 카테고리 행 1개가 늘어난다. 적용 요청은 1회, 성공 후 링크·카테고리 목록을 재조회한다. 외부·AI 호출·파일 저장은 없다.
- 캐시/호출 빈도/무효화: 카테고리 목록·링크 수는 링크 저장·삭제·복구·이동 후 무효화(TanStack Query 키는 FEAT-009에서).
- 메모리/동시성/비용/보안: 이름 중복·동시 생성은 UNIQUE로 막고 충돌 시 기존 행 반환. 모든 쿼리는 `user_id`로 범위 제한. 링크 수는 `GROUP BY`(카테고리 100개 상한).
- 롤백 및 데이터 호환성: 새 테이블과 NULL 허용 컬럼만 추가하므로 down 마이그레이션은 테이블·컬럼 삭제. 기존 북마크 데이터 영향 없음.

## 테스트 계획

테스트 이름은 `AC-xx: 동작 문장` 형식으로 수용 기준과 연결한다.

- Unit: 이름 정규화(`lib/normalize-category-name`), 정렬(`lib/sort-categories`: 종류 순서·이름순·고정 먼저), 상한 판정, 고르기 부품의 느슨한 찾기.
- Integration: AC-01~12·14·15 실제 PostgreSQL(AC-15는 고정·해제의 멱등과 8개 상한, AC-14는 섞인 이름의 순서). AC-13은 web 컴포넌트 테스트(열면 전체가 보임, 느슨한 찾기, 맨 아래 만들기, 똑같은 이름이면 고르기, 만들기 → 적용 호출 순서, 409면 기존 ID로 적용, 길이 오류 시 만들기 비활성). AC-08은 요청을 생성 직전에 붙잡는 배리어로 경합을 강제한다(QUALITY.md).
- E2E: 없음(화면은 FEAT-009).
- Regression: FEAT-001·002 기존 통합 테스트 전체.

## 구현 결과 (검증 후)

### 4차: 내 링크 카테고리 칩 줄·필터·삭제 (2026-11-27)

- 범위: AC-04(삭제), AC-11(`categoryId`·`uncategorized` 필터), 화면 CAT-01 칩 줄과 관리 모달의 고정·삭제, LINK-01 목록 제목. 홈에서 만든 카테고리가 골라진 채로 남게(AC-13 후속, 별도 커밋).
- 변경 파일: API `categories/*`(DELETE, 목록의 `totalCount`·`uncategorizedCount`), `bookmarks/*`(목록 필터, `dto/list-bookmarks.dto.ts`), 마이그레이션 `20261127010000_add_bookmarks_category_id_index`(삭제 시 FK SET NULL이 표 전체를 훑지 않게). web `features/categories/ui/CategoryChips.tsx`·`CategoryManage.tsx`, `model/useCategories.ts`(`useCreateCategory`·`useDeleteCategory`), `features/bookmarks/ui/AllLinks.tsx`·`BookmarkList.tsx`, `model/useBookmarkPages.ts`(필터, 무효화에 카테고리 목록 포함).
- 링크 수(전체·미분류·카테고리별)는 서버 값만 쓴다. 저장·삭제·복구 뒤 카테고리 목록도 다시 받는다.
- 테스트: `apps/api/src/categories/categories.int.test.ts`(AC-04 2건, AC-11 3건, 칩 줄 수 1건), `apps/web/src/features/bookmarks/ui/AllLinksCategories.test.tsx`(칩 순서·수, 카테고리·미분류 거르기, + 카테고리, 20자 오류, 선택 해제, 관리 모달 삭제 확인·취소·Esc·0개 확인 후 삭제·실패 문구).
- 실행 명령 및 실제 결과(리눅스 VM): API 통합 131 PASS, API 단위 177 PASS, web 125 PASS, `tsc --noEmit`·eslint·prettier PASS. 브라우저 확인은 미실행.
- 남은 범위: 관리 모달의 이름 바꾸기·합치기(AC-05·17), 별칭, `tag` 필터, 선택 막대 "카테고리 변경".

### 5차: 관리 모달 이름 바꾸기·같은 이름이면 합치기 (2026-12-04)

- 범위: AC-17 이름 바꾸기(그 자리 편집, Enter·focusout 저장, Esc 취소), AC-05 합치기(이름 바꾸기 409 → 확인 → merge). 별칭(합친 이름으로 다시 만들면 대상 안내)과 줄마다 [합치기] 버튼은 남음.
- 변경 파일: API `categories/*`(PATCH name·POST merge, 앞 커밋), web `features/categories/ui/CategoryManage.tsx`·`CategoryChips.tsx`, `model/useCategories.ts`(`useRenameCategory`·`useMergeCategory`), `features/bookmarks/ui/AllLinks.tsx`, `shared/ui/ConfirmDialog.tsx`(버튼 문구·색), `shared/lib/josa.ts`.
- 테스트: `CategoryManage.test.tsx`(Enter 저장·focusout 저장·Esc 취소·그대로/빈 값·409 → 합치기·합치기 취소·실패 문구), `josa.test.ts`. API 통합 4건(앞 커밋).

### 1차: 카테고리 만들기·목록·적용 (2026-11-22)

- 범위: AC-01·02·07·08·09·12·13. **별칭 테이블은 만들지 않았다**(병합할 때만 생기므로 병합 범위로). 이름 변경·삭제·병합, 태그 API(`PUT /tags`), 목록 필터(`categoryId`·`uncategorized`·`tag`), 내 링크 카테고리 칩, 저장 시 카테고리 지정(AC-03)은 다음 범위.
- 변경 파일: `prisma/schema.prisma`(`Category`, `Bookmark.categoryId`, 카테고리별 활성 목록 인덱스), `prisma/migrations/20261122000000_add_categories`, `apps/api/src/categories/*`(controller·service·repository·dto·`lib/normalize-category-name`), `apps/api/src/bookmarks`(`update-bookmark.dto`에 `categoryId`, service `updateTitle` → `update`, repository `update`, 응답 `categoryId`), `packages/api-client` 재생성, `apps/web/src/features/categories/*`, `apps/web/src/features/home/ui/{Home,TriageRow}.tsx`.
- 회귀 수정: `PATCH /api/bookmarks/:id`가 `title`·`categoryId` 모두 선택이 되면서 빈 본문이 200이 됐다. 고칠 항목이 하나도 없으면 400으로 거부해 FEAT-011 AC-03을 지킨다. 저장 응답에 `categoryId`가 늘어 `bookmarks.int.test.ts` 기대값을 고쳤다.
- 실행 명령 및 실제 결과: 사용자 Mac에서 `npm run test:integration` 통과(카테고리 11건 포함 121건), `apps/api` typecheck·lint 통과, `npm run openapi:generate` 재생성. 작업 환경에서 web vitest 106 PASS(새 11건), web tsc·eslint·prettier PASS. 작업 환경은 Prisma 엔진을 내려받을 수 없어 API 테스트·빌드는 Mac에서만 돌렸다.

### 3차: 고르기 부품·목록 줄 분류 표시 (2026-11-22)

- 범위: AC-13(고르기 부품), 목록 줄의 카테고리·태그 칩(screens/LINK-01·HOME-02).
- 변경 파일: `features/categories/ui/CategoryPicker.tsx`(새 부품), `ui/CatIcons.tsx`, `lib/match.ts`(+단위 테스트: 느슨한 찾기·똑같은 이름 판정), `model/useCategories.ts`(`useSetCategoryPinned`), `features/home/ui/TriageRow.tsx`(드롭다운 → 고르기 부품, 고르기 전에는 "카테고리 선택"이고 [저장]을 막는다), `features/home/ui/Home.tsx`(고정 연결·태그 넘김), `features/bookmarks/ui/BookmarkList.tsx`(분류 줄: 카테고리 칩 + 태그), `LinkIcons.tsx`(folder).
- 고르기 전에 첫 카테고리를 자동으로 고르지 않는다(실수로 엉뚱한 카테고리가 저장되는 것을 막는다). 미분류면 목록 줄에 카테고리 칩을 그리지 않는다.
- 테스트: web 111 PASS(고르기 부품 열기·느슨한 찾기·맨 아래 만들기·똑같은 이름이면 고르기·핀·onCreate 없을 때). 기존 드롭다운 테스트는 새 부품에 맞게 고쳤다.

### 2차: 정렬·고정·링크 응답의 카테고리 이름 (2026-11-22)

- 범위: AC-14(정렬: 고정 → 한글 → 영문 → 숫자 → 그 밖 → 이름순), AC-15(고정 `pinned_at`, 8개 상한, `PATCH /api/categories/:id { pinned }`, 멱등), AC-16(링크 응답에 `category: { id, name }`).
- 변경 파일: `prisma/schema.prisma`(`Category.pinnedAt`)와 마이그레이션 `20261122010000_add_category_pinned_at`, `categories/lib/sort-categories.ts`(+단위 테스트), `categories/lib/normalize-category-name.ts`(`MAX_PINNED_CATEGORIES`), `categories.repository`(정렬·`setPinned`·`countPinned`), `categories.service`(`setPinned`와 422), `categories.controller`(`PATCH :id`), `dto/update-category.dto.ts`(새 파일), `dto/category-response.dto.ts`(`pinned`), `bookmarks`(응답 `category` 객체: repository select·record·DTO·controller).
- 정렬은 DB collation을 쓰지 않고 서버 코드에서 정한다(환경마다 결과가 달라지는 것을 막는다).
- 통합 테스트 추가: AC-14(섞인 이름 순서와 고정 후 순서), AC-15(멱등·고정 순서·8개 상한·남의 것 404), AC-16(저장·수정·목록에서 이름, 미분류는 null). 저장 응답 전체 비교 테스트에 `category: null` 추가.
- 남은 위험: 별칭↔이름 동시 생성 경합(UNIQUE 대상이 달라 이론상 둘 다 통과 가능) — 빈도 낮음, 발견 시 사용자별 advisory lock으로 보강.
