# keepio — 데이터베이스 및 API 설계 v0.3

## 논리 모델

- User 1:N Bookmark/Category/Tag/ApiToken
- Workspace 1:N Bucket. 가입 시 개인 Workspace 1개 자동 생성(owner = 사용자). 팀 멤버십은 나중(ADR-014)
- Bookmark 1:N BookmarkImage
- Bookmark N:1 Category (`bookmarks.category_id`, NULL = 미분류, ADR-015)
- Bookmark N:M Tag (`bookmark_tags`)
- Bookmark N:M Bucket (`bucket_items`)
- Bucket 1:0..1 Publication(공유 페이지, ADR-025)

## 주요 테이블

| 테이블               | 주요 필드                                                                                                                                                                                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| users                | id, email(NULL 허용, 부분 UNIQUE), email_verified_at, plan_id                                                                                                                                                                                                                                                                                        |
| password_credentials | user_id, password_hash                                                                                                                                                                                                                                                                                                                               |
| refresh_tokens       | id, user_id, family_id, token_hash, expires_at, used_at, revoked_at                                                                                                                                                                                                                                                                                  |
| email_tokens         | id, user_id, purpose, token_hash, expires_at, used_at                                                                                                                                                                                                                                                                                                |
| oauth_accounts       | id, user_id, provider, subject (UNIQUE provider+subject)                                                                                                                                                                                                                                                                                             |
| workspaces           | id, owner_user_id, kind(personal), name. 사용자당 개인 1개(부분 UNIQUE), 가입 시 생성 + 기존 사용자 백필(ADR-023)                                                                                                                                                                                                                                    |
| bookmarks            | id, user_id, kind(link/memo/image, ADR-020), body(메모만, 1~20,000자), original_url(NULL 허용), normalized_url(NULL 허용), category_id(NULL = 미분류), link_kind(page/video, NULL 허용), title, page_title, description, thumbnail_key·thumbnail_status·thumbnail_source(FEAT-010), memo, summary, summary_status, classification_status, deleted_at |
| bookmark_images      | id, bookmark_id, storage_key, thumbnail_key, mime_type, bytes, width, height, sort_order, is_public                                                                                                                                                                                                                                                  |
| categories           | id, user_id, name, normalized_name                                                                                                                                                                                                                                                                                                                   |
| category_aliases     | id, category_id, user_id, normalized_alias                                                                                                                                                                                                                                                                                                           |
| tags                 | id, user_id, name, normalized_name                                                                                                                                                                                                                                                                                                                   |
| bookmark_tags        | bookmark_id, tag_id                                                                                                                                                                                                                                                                                                                                  |
| buckets              | id, workspace_id, title(40자), description(200자, NULL 허용), cover_art(0~7, NULL = 자동), created_at, updated_at. mcp_enabled(기본 false, FEAT-022 예정)                                                                                                                                                                                            |
| bucket_items         | bucket_id, bookmark_id, position(버킷 안 직접 순서), note(버킷 메모 500자, NULL 허용), created_at, updated_at (ADR-023)                                                                                                                                                                                                                              |
| publications         | id, bucket_id(UNIQUE), slug(10자, UNIQUE), is_active, show_notes(기본 false), layout(card·list, 기본 card — FEAT-020), published_at, created_at, updated_at (ADR-025)                                                                                                                                                                                |
| ai_usages            | user_id, day(한국 시간 날짜), count — PK(user_id, day), 30일 보관(FEAT-021)                                                                                                                                                                                                                                                                          |
| ai_connections       | id, user_id, client_key, client_name, connected_at, last_used_at, expires_at (FEAT-022 예정, ADR-030)                                                                                                                                                                                                                                                |
| ai_auth_codes        | code_hash(PK), user_id, client_id, redirect_uri, code_challenge, resource, expires_at, used_at, connection_id (FEAT-022 예정)                                                                                                                                                                                                                        |
| ai_tokens            | token_hash(PK), connection_id, kind(access·refresh), expires_at, used_at (FEAT-022 예정)                                                                                                                                                                                                                                                             |
| plan_limits          | plan_id, resource_type, limit_value                                                                                                                                                                                                                                                                                                                  |
| usage_counters       | user_id, resource_type, period, used                                                                                                                                                                                                                                                                                                                 |
| outbox_events        | id, type, payload, created_at, delivered_at                                                                                                                                                                                                                                                                                                          |

모든 사용자 소유 데이터에 소유권 검증을 적용. 생성/수정 시각과 필요한 외래 키는 실제 마이그레이션에 포함.

## 핵심 제약

- `bookmark_tags(bookmark_id, tag_id)` UNIQUE
- `bucket_items(bucket_id, bookmark_id)` PK. `bucket_id`·`bookmark_id` FK 모두 `ON DELETE CASCADE`(버킷 삭제·링크 영구 삭제 시 연결 행 삭제, 휴지통은 연결 유지). `position`은 유일 제약 없음(ADR-023)
- `workspaces(owner_user_id) WHERE kind = 'personal'` 부분 UNIQUE
- `categories(user_id, normalized_name)` UNIQUE
- `category_aliases(user_id, normalized_alias)` UNIQUE
- `tags(user_id, normalized_name)` UNIQUE
- `bookmarks.category_id` FK `ON DELETE SET NULL`
- `publications(slug)` UNIQUE + 형식 CHECK, `publications(bucket_id)` UNIQUE. `bucket_id` FK `ON DELETE CASCADE`(ADR-025)
- `bookmarks(user_id, normalized_url) WHERE deleted_at IS NULL` 부분 UNIQUE 인덱스
- 부분 인덱스는 Prisma 스키마(`partialIndexes` preview)로, Prisma가 표현하지 못하는 제약(CHECK)은 SQL 마이그레이션으로 관리
- `bookmarks` 종류 CHECK: 주소는 `kind = link`에만, `body`는 `kind = memo`에만(ADR-020)
- `bookmarks` URL 길이 CHECK(`original_url`·`normalized_url` 2048자 이하)
- 항목은 링크 또는 이미지 중 하나 이상 필수. 이미지 개수는 DB CHECK로 표현할 수 없으므로 서비스 계층에서 트랜잭션으로 검증(링크 없는 항목의 마지막 이미지 삭제 거부)
- `bookmark_images(bookmark_id, sort_order)` UNIQUE, 항목당 최대 10장
- `api_tokens(token_hash)` UNIQUE. 원문 토큰은 발급 시 한 번만 보여준다
- 버킷 소유 검증은 `workspace.owner_user_id`로 한다(팀 도입 시 멤버십으로 교체)
- 연결 대상이 같은 사용자 소유인지 서비스 계층에서 검증; 필요하면 DB 레벨 제약 보강

## URL 정책

- 사용자별 동일 정규화 URL은 기존 Bookmark 재사용.
- 정규화 시 호스트/스킴/기본 포트/추적 파라미터를 보수적으로 처리. 제거하는 추적 파라미터: `utm_source`·`utm_medium`·`utm_campaign`·`utm_term`·`utm_content`·`utm_id`·`fbclid`·`gclid`·`gbraid`·`wbraid`·`msclkid`·`igshid`·`NaPm`(FEAT-001, 2026-11-21 사용자 결정으로 5개 추가 — FEAT-010 AC-16). 사이트별 규칙: 인스타 게시물·릴스는 쿼리 전부 제거(FEAT-010 AC-08), 스마트스토어 상품(`/{가게}/products/{번호}`)은 쿼리 전부 제거 + `m.` 호스트를 PC 호스트로(AC-16). 쿠팡 상품(`/vp/products/{번호}`)은 `itemId`·`vendorItemId`만 남기고 호스트를 `www.coupang.com`으로(AC-20). 목록 변경은 기존 저장분의 정규화 결과를 바꾸므로 별도 결정으로 한다.
- `http`/`https`만 허용. 입력·정규화 결과 모두 2048자 이하(유니크 인덱스 항목 크기 한계).
- `POST /api/bookmarks`는 신규 `201`, 기존 `200`(같은 body).
- 경로·쿼리·fragment는 콘텐츠 구분에 쓰일 수 있으므로 일괄 제거 금지.
- Soft Delete된 동일 URL 재저장 시 저장하지 않고 `409` + 기존 ID로 복구를 안내한다(D-01 결정, FEAT-001 AC-07).

## API 목록

| Method           | Path                                 | 기능                                                              |
| ---------------- | ------------------------------------ | ----------------------------------------------------------------- |
| POST             | /api/auth/signup                     | 이메일 가입                                                       |
| POST             | /api/auth/email-verification         | 이메일 인증(+/resend)                                             |
| POST             | /api/auth/login                      | 로그인                                                            |
| POST             | /api/auth/refresh                    | 토큰 회전                                                         |
| POST             | /api/auth/logout                     | 로그아웃                                                          |
| POST             | /api/auth/password-reset             | 재설정 요청(+/confirm)                                            |
| GET              | /api/me                              | 현재 사용자                                                       |
| GET              | /api/me/withdrawal                   | 탈퇴 전 지워질 개수(FEAT-019)                                     |
| DELETE           | /api/me                              | 회원 탈퇴, 바로 영구 삭제(ADR-026)                                |
| GET              | /api/auth/oauth/providers            | 사용 가능한 소셜 제공자                                           |
| GET              | /api/auth/oauth/:provider/start      | 소셜 로그인 시작(302)                                             |
| GET              | /api/auth/oauth/:provider/callback   | 소셜 로그인 콜백(302)                                             |
| POST             | /api/bookmarks                       | 항목 저장(링크·메모) 및 중복 반환                                 |
| POST             | /api/bookmarks/:id/images            | 이미지 업로드(예정)                                               |
| PATCH/DELETE     | /api/bookmarks/:id/images/:imageId   | 공개 여부·순서/삭제(예정)                                         |
| GET              | /api/bookmarks                       | 검색·필터·페이지네이션                                            |
| GET              | /api/bookmarks/:id                   | 항목 하나(메모 본문 전체, FEAT-014)                               |
| PATCH            | /api/bookmarks/:id                   | 링크 수정                                                         |
| DELETE           | /api/bookmarks/:id                   | Soft Delete                                                       |
| POST             | /api/bookmarks/:id/restore           | 복구                                                              |
| DELETE           | /api/bookmarks/trash                 | 휴지통 비우기(영구 삭제, ADR-022)                                 |
| POST             | /api/bookmarks/bulk                  | 일괄 분류/연결                                                    |
| GET              | /api/ai-organize                     | AI 정리 켜짐·오늘 남은 횟수(FEAT-021)                             |
| POST             | /api/ai-organize/suggestions         | 미분류 카테고리 제안(바꾸지 않음)                                 |
| POST             | /api/ai-organize/apply               | 고른 것 적용(아직 미분류인 것만)                                  |
| POST             | /api/ai-organize/undo                | 적용한 것 되돌리기                                                |
| POST             | /api/bookmarks/:id/classify          | AI 분류 요청                                                      |
| GET/POST         | /api/categories                      | 카테고리 조회/생성                                                |
| PATCH/DELETE     | /api/categories/:id                  | 수정/삭제                                                         |
| POST             | /api/categories/:id/merge            | 병합(별칭 생성)                                                   |
| GET/PATCH/DELETE | /api/tags(/:id)                      | 태그 조회/수정/삭제                                               |
| PUT              | /api/bookmarks/:id/tags              | 링크 태그 교체                                                    |
| PUT              | /api/bookmarks/:id/thumbnail         | 썸네일 직접 올리기(FEAT-010)                                      |
| GET              | /api/files/thumbnails/:key           | 썸네일 이미지(서명 주소, FEAT-010)                                |
| GET/POST         | /api/buckets                         | 버킷 목록(`sort`, `bookmarkIds`→`containsCount`)/만들기(FEAT-016) |
| GET/PATCH/DELETE | /api/buckets/:id                     | 버킷 조회/수정(제목·설명·표지)/삭제(FEAT-016)                     |
| GET              | /api/buckets/:id/items               | 버킷 안 링크(`sort`, `q`, position·note 포함)                     |
| POST             | /api/buckets/:id/items/remove        | 버킷에서 빼기(연결만 삭제)                                        |
| PUT              | /api/buckets/:id/order               | 버킷 안 순서 전체 다시 매기기                                     |
| PATCH            | /api/buckets/:id/items/:bookmarkId   | 버킷 메모                                                         |
| POST             | /api/bucket-items                    | 여러 버킷에 링크 넣기(맨 뒤, 중복 건너뜀)                         |
| PATCH            | /api/buckets/:id (`mcpEnabled`)      | AI에게 보여 주기(FEAT-022, 예정)                                  |
| GET/DELETE       | /api/ai-connections, /:id            | 연결된 AI 조회/끊기(FEAT-022, 예정)                               |
| POST             | /api/ai-connections/check, /decision | 허용 요청 확인/허용·취소(FEAT-022, 예정)                          |
| POST             | /api/oauth/token                     | AI 도구의 토큰 발급·갱신(FEAT-022, 예정)                          |
| POST             | /mcp                                 | MCP 서버(읽기 전용, OAuth, FEAT-022, 예정)                        |
| PUT              | /api/buckets/:id/publication         | 공유 켜기·끄기, 메모 공개(FEAT-018), 보기 방식(FEAT-020)          |
| GET              | /api/publications                    | 공유 중인 페이지 목록(FEAT-018)                                   |
| GET              | /api/public/pages/:slug              | 공유 페이지 내용(로그인 없음, FEAT-018)                           |
| GET              | /api/usage                           | 사용량 조회                                                       |

FEAT-008 AC-19의 `POST /api/bookmarks/bulk`는 `{ ids: string[], categoryId: string }`를 받아 `{ updatedCount: number }`를 반환한다. 중복 없는 활성 링크 ID 1~100개를 같은 사용자 범위에서 검증하고, 모두 유효할 때만 한 트랜잭션에서 카테고리를 바꾼다. 하나라도 없거나 휴지통에 있거나 다른 사용자 소유면 404로 전체를 취소한다.

## 저장 응답 예시

```json
{
  "bookmark": {
    "id": "bm_123",
    "url": "https://example.com/hotel",
    "categoryId": "cat_stay",
    "classificationStatus": "completed"
  },
  "created": false,
  "alreadyExists": true
}
```

## AI 분류 계약 예시

```json
{
  "existing_category_id": "cat_stay",
  "suggested_categories": [],
  "suggested_tags": ["제주", "오션뷰"],
  "bucket_suggestions": ["제주 숙소 후보"],
  "confidence": 0.92,
  "requires_review": false
}
```

AI confidence는 모델의 자기 평가값으로 취급하며 자동 적용 기준은 실제 검증 결과로 조정.

## 공유 페이지

요청·응답은 [FEAT-018](../features/bucket-publish.md)이 원본이다. 내용을 복사해 두지 않고 요청할 때 버킷과 원본 링크에서 읽는다(ADR-018·025). 공개 응답에는 허용한 값만 넣고 내부 ID·카테고리·태그·사용자 정보는 넣지 않는다. 이미지 경로("예정")와 MCP 도구 이름·응답 형태는 해당 Feature 문서에서 확정한다(ADR-014).
