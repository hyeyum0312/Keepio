# FEAT-018 — 공유 페이지: 버킷을 링크 하나로 공유하기

- Status: Implemented
- Updated: 2026-12-22
- Related: ADR-025(라이브 페이지·주소·공개 범위) / ADR-018(링크 원본 하나) / ADR-014(이미지 기본 비공개) / 화면 BKT-02-M2·PUB-01·PUBLIC-01 / OPEN-QUESTIONS D-05·D-06·D-10·D-18·D-29
- 시안: 디자인 캔버스 "8. 공유 페이지(발행)" 줄 — [만들기·관리·끄기](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUB-share-modal), [공유 페이지 PC](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUBLIC01-pc), [모바일](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUBLIC01-m), [공유한 페이지 목록](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUB01-list-pc), [상태](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUB-states)
- API: `PUT /api/buckets/:id/publication`, `GET /api/publications`, `GET /api/public/pages/:slug`
- 테스트: `apps/api/src/publications/*.int.test.ts`, `apps/web/src/features/publications/ui/*.test.tsx`

## 목적 및 비범위

- 사용자 문제: 버킷에 모으고 순서를 정한 레퍼런스를 다른 사람에게 보여 줄 방법이 없다. 지금은 링크를 하나씩 복사해 보내야 한다.
- 이번 작업에서 하지 않는 것: 편집기·초안·미리보기·템플릿 선택·스냅샷(D-18), 내 링크에서 몇 개만 골라 공유, 링크별 숨기기, 메모별 공개, 이미지별 공개, 주소 새로 만들기·직접 정하기, 비밀번호·만료일, 만든 사람 표시, 방문 수, 신고·운영자 강제 중단(D-10), 카카오톡 공유 버튼.

## 검토한 대안

| 선택지                              | 장점                                           | 단점                                              |
| ----------------------------------- | ---------------------------------------------- | ------------------------------------------------- |
| A. 버킷에서 켜고 끄는 라이브 페이지 | 화면·표가 하나씩, ADR-018 그대로, 고칠 곳 하나 | 공유 중에 넣은 링크가 바로 공개된다               |
| B. 편집기 + 초안 + 스냅샷 버전      | 문구를 따로 꾸미고 발행 시점을 고정            | 화면 3개·표 3개, 출시 일정 초과, ADR-018과 어긋남 |

- 추천 및 근거: A(사용자 승인 2026-12-22).
- 관련 ADR: [ADR-025](../decisions/ADR-025-bucket-publication.md).

## 사용자 흐름 및 수용 기준

### 공유 켜기·관리·끄기 (BKT-02-M2)

- [x] AC-01 켜기: `PUT /api/buckets/:id/publication { active: true, showNotes }` → `200` 발행 정보. 처음이면 slug를 만들고 `publishedAt`을 적는다. 같은 요청을 다시 보내도 행과 slug는 하나다(두 탭 동시 요청 포함).
- [x] AC-02 끄기: `active: false`면 공개 주소가 바로 404가 된다. slug와 `showNotes`는 남긴다. 만든 적 없는 버킷에 `active: false`를 보내면 404 `NOT_FOUND`.
- [x] AC-03 다시 켜기: 같은 slug로 열린다. `publishedAt`은 다시 켠 시각으로 바뀐다.
- [x] AC-04 메모 스위치: 기본 꺼짐. 공유 중에 바꾸면 바로 저장되고, 실패하면 스위치를 되돌리고 서버 문구를 모달 안에 보인다(모달이 맨 위 층이라 토스트는 뒤에 가려진다).
- [x] AC-05 버킷 응답: `GET /api/buckets`·`GET /api/buckets/:id`에 `publication: { slug, active, showNotes, publishedAt } | null`. `GET /api/buckets/:id`에는 `noteCount`(휴지통에 없는 링크 중 메모가 있는 수)도 준다. 만들기 모달의 "메모 N개" 문구에 쓴다.
- [x] AC-06 주소 복사: `현재 사이트 주소/p/slug`를 복사하고 버튼이 2초 동안 "복사했어요"로 바뀐다. 복사가 막히면 주소 칸을 전체 선택하고 모달 안에 "주소를 길게 눌러 복사해 주세요."를 보인다. 목록(PUB-01)에서는 [공유 관리]에서 복사하라는 토스트.
- [x] AC-07 버튼 조건: 링크가 0개이고 공유 중이 아니면 [공유 페이지 만들기]를 그리지 않는다. 공유 중이면 링크가 0개여도 [공유 관리]를 보인다.

### 공유 페이지 (PUBLIC-01)

- [x] AC-08 열람: `GET /api/public/pages/:slug`는 로그인 없이 응답한다. 버킷 제목·설명·표지·링크 수·`updatedAt`과 링크 목록을 버킷의 직접 순서로 준다. 링크는 `url · title(표시 제목) · siteHost · thumbnail · faviconUrl · note`만 준다.
- [x] AC-09 공개 금지 값: 사용자 ID·이메일, 버킷·링크 내부 ID, 카테고리, 태그, 즐겨찾기, 다른 버킷, 저장일은 응답에 없다. 메모 스위치가 꺼져 있으면 `note`는 항상 `null`이고, 메모 유무도 드러내지 않는다.
- [x] AC-10 썸네일: 자동 수집한 것만 보인다. 직접 올린 썸네일은 `thumbnail: null`로 주고 화면은 회색 면 + 사이트 아이콘으로 그린다. → FEAT-020 AC-10으로 대체(ADR-027, 직접 올린 썸네일도 보인다).
- [x] AC-11 라이브: 버킷 제목·설명·표지·순서·링크 넣기·빼기, 원본 링크 제목 수정이 다음 요청부터 반영된다. 휴지통 링크는 빠지고 복구하면 돌아온다.
- [x] AC-12 없는 페이지: 없는 slug, 형식이 다른 slug, 꺼진 페이지, 버킷이 삭제된 페이지는 모두 같은 404와 같은 화면이다(있었는지 알 수 없다). 화면은 HTTP 상태도 404로 준다.
- [x] AC-13 서버 렌더링: `/p/[slug]`는 서버에서 그린다. 캐시하지 않는다(`no-store`) — 끄면 바로 닫혀야 한다. API 장애는 404로 바꾸지 않고 오류 화면 + [다시 시도]로 보인다.
- [x] AC-14 미리보기와 검색: `<title>`·og:title = 버킷 제목, og:description = 설명(없으면 "링크 N개"), og:image = 버킷 표지. `robots: noindex, nofollow`.
- [x] AC-15 바깥 링크: 새 탭, `rel="noopener noreferrer"`. 페이지에 `Referrer-Policy: no-referrer`를 둬 썸네일·아이콘 요청에도 공유 주소를 보내지 않는다.

### 공유한 페이지 목록·메뉴 (PUB-01)

- [x] AC-16 목록: `GET /api/publications` → 공유 중인 버킷만, `publishedAt` 최신순(페이지 없음, 버킷 한도 200). 항목은 버킷 `id · title · coverArt · itemCount` + `slug · showNotes · publishedAt`. [주소 복사]·[공유 관리]. 끄면 목록에서 빠진다.
- [x] AC-17 메뉴: 위쪽 막대 "공유한 페이지"와 모바일 하단 탭 "공유"가 `/publications`로 간다(준비 중 해제). MCP는 준비 중 그대로.
- [x] AC-18 홈: "공유용 링크" 섹션에 공유 중인 페이지를 최신순 3개까지 보이고 [링크 복사]와 "전체 보기"를 둔다. 0개면 섹션을 숨긴다(지금과 같음).
- [x] AC-19 내 링크: 선택 막대의 준비 중 버튼 "공유 페이지 만들기"를 뺀다.

### 권한·삭제

- [x] AC-20 권한: 남의·없는 버킷은 404 `NOT_FOUND`("버킷을 찾을 수 없어요."). 로그인하지 않으면 401(공개 API 제외).
- [x] AC-21 버킷 삭제: 공유 중이면 확인 문구에 "공유 페이지도 닫혀요."를 더한다. 발행 행은 FK `ON DELETE CASCADE`로 지워진다.

## 데이터 계약

- 서버 소유 값: slug, 공유 상태, 메모 공개 여부, `publishedAt`, `noteCount`, 공개 응답의 항목·순서.
- 프론트 전용 파생 값: 전체 주소(현재 사이트 주소 + slug — 배포 주소가 환경마다 다름), 표지가 `null`일 때의 아트. 공개 화면에는 버킷 ID를 주지 않으므로 **공개 응답의 `coverArt`는 서버가 정한 0~7 값**이며 내 화면의 자동 표지와 같아야 한다.
- API 요청/응답:
  - `PUT /api/buckets/:id/publication` 본문 `{ active: boolean, showNotes: boolean }`(둘 다 필수) → `{ slug, active, showNotes, publishedAt }`.
  - `GET /api/public/pages/:slug` → `{ title, description: string|null, coverArt: number, itemCount, updatedAt, items: [{ url, title, siteHost, thumbnail: { url: string|null, sourceUrl: string|null } | null, faviconUrl: string|null, note: string|null }] }`.
- 오류 문구(ADR-009, 서버 `message` 그대로 표시):

  | status | code              | 상황                                | 문구                         |
  | ------ | ----------------- | ----------------------------------- | ---------------------------- |
  | 400    | VALIDATION_FAILED | 본문 형식                           | (공통 검증 문구)             |
  | 404    | NOT_FOUND         | 남의·없는 버킷, 만든 적 없는데 끄기 | 버킷을 찾을 수 없어요.       |
  | 404    | NOT_FOUND         | 없는·꺼진 공유 페이지               | 지금은 볼 수 없는 페이지예요 |

- DB 변경/마이그레이션(ADR-025): `publications(id uuid PK, bucket_id uuid UNIQUE FK buckets ON DELETE CASCADE, slug varchar(10) UNIQUE CHECK (slug ~ '^[A-Za-z0-9]{10}$'), is_active boolean, show_notes boolean DEFAULT false, published_at timestamptz, created_at, updated_at)`. 기존 데이터 백필 없음. slug 충돌이면 새 값으로 최대 3번 다시 시도한다.

## UX 및 디자인

- 진입/빈 상태/오류: 화면 문서 [BKT-02](../screens/BKT-02-bucket-detail.md)·[PUB-01](../screens/PUB-01-shared-pages.md)·[PUBLIC-01](../screens/PUBLIC-01-shared-page.md).
- 접근성: 모달 포커스 가두기·Esc 닫기, 스위치는 `role="switch"`와 레이블, 복사 결과는 `aria-live`. 공유 페이지의 제목은 `h1`, 링크 제목은 `h2`, 썸네일은 장식(`alt=""`).
- 재사용: 버킷 `Modal`, `bucket-art.ts`, 썸네일 대체(회색 면 + 사이트 아이콘), 토스트. 공유 페이지는 보는 사람의 테마와 관계없이 라이트로 고정한다(07-BRAND §4).

## 영향도 및 주의사항

- 기존 Feature 및 회귀 위험: 버킷 응답에 필드가 늘어난다(FEAT-016). 기존 링크 응답(`toBookmarkResponse`)을 공개 API에 그대로 쓰지 않는다 — 비공개 값이 섞인다.
- 캐시/호출 빈도/무효화: 켜기·끄기·메모 스위치 뒤 그 버킷, 버킷 목록, 공유한 페이지 목록을 다시 받는다. 공개 페이지는 방문당 API 1회.
- 동시성: 버킷 행을 잠그고 발행 행을 만들거나 고친다. `bucket_id` UNIQUE가 최종 권위.
- 보안: slug는 `crypto` 난수. 서버 렌더링 요청은 모두 web 서버 IP로 들어오므로 공개 API에 IP별 제한을 걸지 않는다(정상 방문까지 막힌다). slug 추측은 길이로 막는다. 남용 방어는 운영 배포(AWS)에서 Nginx 제한과 함께 정한다.
- 비용: 공유한 버킷당 1행. 링크가 많은 페이지는 썸네일을 화면에 들어올 때 불러온다(`loading="lazy"`).
- 롤백 및 데이터 호환성: 코드 revert, 표는 남겨도 무해. 표를 지우면 공유한 주소를 되살릴 수 없다.

## 테스트 계획

- Unit(API): slug 형식·길이, 공개 응답 만들기(금지 필드, 직접 올린 썸네일, 메모 숨김), 표지 자동 번호가 web과 같은 값.
- Integration(API, embedded-postgres): AC-01~05 켜기·끄기·다시 켜기·동시 켜기·응답, AC-08~12 공개 조회·금지 값·라이브 반영·휴지통·404, AC-16 목록, AC-20·21 권한·버킷 삭제.
- Unit(Web): 모달 세 상태·스위치 실패 되돌림·복사 성공/실패, 버튼 조건(AC-07), 공유 페이지 렌더링·메모·대체 썸네일·404·오류, 메타데이터(noindex·og), 목록·빈 상태, 메뉴·홈 섹션, 선택 막대에서 버튼 제거.
- Regression: FEAT-016 버킷 응답·삭제, FEAT-009 메뉴·홈, FEAT-011 선택 막대.
- 손으로 확인: 로그아웃한 창에서 공유 주소 열기, 끈 뒤 새로고침, 카카오톡 링크 미리보기, 모바일.

## 구현 결과 (검증 후)

- 변경 파일: DB `prisma/migrations/20261222010000_add_publications`, API `apps/api/src/publications/*`와 버킷 응답(`buckets/*`), 웹 `features/publications/*`·라우트 `/publications`·`/p/[slug]`, 버킷 상세·삭제 확인·메모 안내, 메뉴·홈 "공유용 링크"·내 링크 선택 막대. 공용으로 옮기거나 넓힌 것: `shared/ui/Modal.tsx`(버킷에서 이동), `Switch`의 `spread`, `[data-theme="light"]` 영역 토큰, `AuthBootstrap`은 `/p/*`에서 로그인 확인을 건너뛴다.
- 문서에 없던 처리: 저장한 주소에 로그인 정보(`아이디:비밀번호@`)가 있으면 공개 응답에서 뺀다. 메모가 0개인 채로 공유를 시작하면 지난 메모 공개 값과 상관없이 끈 채로 시작한다(스위치가 안 보이는데 나중에 쓴 메모가 공개되는 것을 막는다).
- 실행 명령 및 실제 결과(리눅스, Node 22.24, PostgreSQL 16): API 단위 `vitest run` 28파일 193건 PASS · API 통합 전체 176건 중 175건 PASS(실패 1건은 health의 `_prisma_migrations` 확인 — SQL을 psql로 직접 적용한 환경 탓) · 웹 `vitest run` 36파일 211건 PASS · `tsc --noEmit`·ESLint(api·web) 오류 없음 · `next build` 성공. 운영 빌드를 띄워 Chrome으로 켜기 → 복사 → 비로그인 열람(PC·모바일 폭) → 끄기 → 404, api를 끈 상태의 오류 화면 → [다시 시도] 복구를 확인했다.
- 남은 위험: `prisma migrate deploy`는 이 환경에서 엔진을 받지 못해 실행하지 못했다(SQL은 직접 적용해 확인, CI에서 확인 필요). 카카오톡 등 실제 메신저 미리보기(표지가 WebP), 실제 기기, 링크 500개 페이지의 속도는 확인하지 않았다.
