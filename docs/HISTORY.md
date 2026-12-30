# keepio Development History

> 단일 파일·최신순 누적. 실제 변경의 원본은 Git이다. 이 파일에는 변경 이유·영향·검증 결과만 기록한다.
> 실제로 실행하지 않은 검증은 통과로 기록하지 않는다. 형식: `docs/standards/HISTORY.md`.

<!-- 새 기록은 이 주석 바로 아래, 기존 기록 위에 추가한다. -->

## 2026-12-30 | docs: AI 연결(MCP) 명세 — 로그인 방식 (FEAT-022, ADR-030)

- Feature: FEAT-022, ADR-030
- 목적: 구현 전에 AI가 버킷을 읽는 방법, 범위, 보안 기준을 정한다. 개인 키는 일반 사용자가 쓰기 어려워 로그인 방식으로 바꾼다(사용자 결정 2026-12-30).
- 변경: 명세 `ai-connect.md`, ADR-030(제안), 화면 MCP-01. ADR-014의 3번 인증 방식 대체 표시, BKT-02·SET-01의 예정 항목, spec 01·04·05·06의 개인 토큰 설명을 고침. D-37 추가.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check`·`check-history.py` PASS. 코드 테스트는 미실행(문서만). Claude·ChatGPT의 연결 조건은 공식 문서로 확인했고 실제 연결은 해 보지 않았다.
- 주의/롤백: 승인 전 초안이다. 이 커밋 revert.

## 2026-12-29 | feat: AI로 한 번에 정리 — 카테고리 제안, 꺼 둔 상태 (FEAT-021)

- Feature: FEAT-021, ADR-029
- 목적: 쌓인 미분류 링크를 제안받아 한 번에 정리한다. 비용이 드는 실제 연결은 나중에 하기로 해(사용자 결정) 키 없이 완성해 둔다.
- 변경: API `ai-organize`(상태·제안·적용·되돌리기), 하루 5번 한도, 같은 사이트를 전에 넣은 카테고리 추천, 홈 버튼과 모달, 개발용 가짜 AI(`AI_FAKE=true`), Claude 요청 코드. 적용 뒤 홈이 다음 미분류로 넘어가게 함.
- 영향: 마이그레이션 1개(`ai_usages`). 키가 없으면 버튼이 보이지 않고 외부로 나가는 정보도 요금도 없다. 홈을 열 때 상태 조회 1번이 늘어난다.
- 검증: API 단위 217건, 웹 263건 PASS. API 통합 216건 중 215건 PASS(health 1건은 `_prisma_migrations`가 없는 환경 탓). typecheck·ESLint·prettier 오류 없음, OpenAPI 생성물 일치, `next build` 성공. 운영 빌드를 가짜 AI로 Chrome(PC·모바일 다크)에서 안내·제안·직접 고르기·적용·되돌리기까지 확인. 실제 AI 호출은 미실행(키 없음). `npm run verify`·`prisma migrate deploy`는 미실행(환경 제한, CI에서 확인).
- 주의/롤백: 이 커밋 revert. 표는 남겨도 무해하다. 키를 넣기 전에 개인정보처리방침을 먼저 고친다.

## 2026-12-29 | docs: AI로 한 번에 정리 명세 (FEAT-021, ADR-029)

- Feature: FEAT-021, ADR-029
- 목적: 구현 전에 AI에 보내는 값, 비용 한도, 실패 처리를 정한다.
- 변경: 명세 `ai-organize.md`, ADR-029(제안), 화면 LINK-04를 지금 코드에 맞게 고침(없는 요약 대신 제목·호스트·태그, 화면을 떠나면 중단). D-17 갱신, D-34·D-35 추가.
- 영향: 문서만. 비용 영향 없음(구현하고 키를 넣으면 1번에 약 $0.0011, 추정).
- 검증: `prettier --check`·`check-history.py` PASS. 코드 테스트는 미실행(문서만). AI 요금은 공식 페이지가 아니라 비교 사이트들에서 확인했다.
- 주의/롤백: 승인 전 초안이다. 이 커밋 revert.

## 2026-12-29 | feat: 저장 칸 하나로 링크·메모·이미지 저장 (FEAT-014)

- Feature: FEAT-014, ADR-020
- 목적: AI 답변 같은 글과 캡처 이미지도 링크처럼 모아 같은 카테고리·태그·버킷에 넣는다(사용자 결정 2026-12-01).
- 변경: 저장 칸이 넣은 것을 보고 링크·메모·이미지로 나눠 저장한다. 목록·홈·즐겨찾기·버킷·비교에 세 종류를 그리고, 수정 모달에 메모 본문 칸. API에 `kind`·`body`와 `GET /api/bookmarks/:id`. 버킷 줄 메뉴 "메모 쓰기"는 메모 항목과 헷갈리지 않게 "버킷 메모 쓰기"로 바꿈. 공유 페이지에는 링크만 보인다(AC-10, D-33).
- 영향: 마이그레이션 1개(`bookmarks.kind`·`body`, 주소 NULL 허용, CHECK 3개). 기존 행은 모두 `link`. 응답의 `url`·`normalizedUrl`이 null일 수 있다. 주소가 아닌 글은 오류 대신 메모로 저장된다. 비용: 메모 하나에 최대 약 60KB, 이미지 하나에 최대 10MB(썸네일 업로드와 같은 저장소).
- 검증: API 단위 208건, 웹 253건 PASS. API 통합 204건 중 203건 PASS(health 1건은 `_prisma_migrations`가 없는 환경 탓). typecheck·ESLint·prettier 오류 없음, OpenAPI 생성물 일치, `next build` 성공. 운영 빌드를 Chrome(PC·모바일 다크)으로 링크·메모·이미지 저장과 수정 모달까지 확인. `npm run verify`·`prisma migrate deploy`는 미실행(환경 제한, CI에서 확인).
- 주의/롤백: 메모·이미지 행이 없을 때만 revert하고 칸을 지울 수 있다. 있으면 먼저 내보내거나 지운다(ADR-020).

## 2026-12-29 | chore(ci): dev에 PR 없이 직접 push하기 (ADR-028)

- Feature: N/A, ADR-028
- 목적: 혼자 개발해 볼 사람이 없는 PR 과정을 없앤다(사용자 결정 2026-12-29).
- 변경: pre-commit이 `dev` 커밋을 허용. CI가 `dev` push마다 전체 검사(HISTORY·AI 작성자 표시 검사 포함). BRANCHING·AGENTS·QUALITY·SETUP·finish 스킬을 새 방식으로 고침. ADR-010 대체, ADR-007 일부 대체.
- 영향: 앱 코드·DB 변경 없음. CI 실패가 push를 막지 못한다. `stg`·`prod`는 PR 승격 유지. 비용 영향 없음(공개 저장소).
- 검증: `prettier --check`·`check-history.py`·`check-ai-attribution.sh` PASS, 워크플로 YAML 구문 확인. CI의 push 실행은 첫 push에서 확인. `npm run verify`는 미실행(앱 코드 변경 없음).
- 주의/롤백: GitHub ruleset "dev (ADR-007)"의 PR 필수·`verify` 필수를 꺼야 push된다(`stg`·`prod` ruleset은 그대로). 이 커밋 revert.

## 2026-12-22 | feat: 공유 관리에서 정보 수정·보기 방식·직접 올린 썸네일 공개 (FEAT-020)

- Feature: FEAT-020, ADR-027
- 목적: 공유 관리 창에서 바로 고치고, 직접 바꾼 링크 이미지가 공유 페이지에도 보이게 한다(사용자 요청 2026-12-22).
- 변경: 공유 관리 창에 이름·상세정보·표지 수정과 카드형·목록형 선택, 공유 페이지 목록형, 직접 올린 썸네일 공개, 버킷 창의 "설명"을 "상세정보"로 통일, 방침 문구.
- 영향: 마이그레이션 1개(`publications.layout`, 기본 `card`). `PUT /api/buckets/:id/publication`에 `layout` 필수. 이미 켠 공유 페이지도 직접 올린 썸네일이 보인다. 비용 영향 없음.
- 검증: API 단위 193건, 웹 233건 PASS. API 통합 186건 중 185건 PASS(health 1건은 `_prisma_migrations`가 없는 환경 탓). typecheck·ESLint 오류 없음, `next build` 성공, Chrome으로 전체 흐름 확인. `npm run verify`·`prisma migrate deploy`는 미실행(환경 제한, CI에서 확인).
- 주의/롤백: 이 커밋 revert(칸은 남겨도 무해). 직접 올린 이미지에 개인정보가 있으면 공유 중인 버킷에서 바로 보인다.

## 2026-12-22 | docs: 공유 관리 개선 명세 (FEAT-020, ADR-027)

- Feature: FEAT-020, ADR-027
- 목적: 공유 관리에서 이름·상세정보·표지를 고치고, 카드형·목록형을 고르고, 직접 바꾼 링크 썸네일이 공유 페이지에도 보이게 한다(시안 승인 2026-12-22).
- 변경: 명세 `share-manage.md`, ADR-027(ADR-025 4번 대체), 화면 BKT-02·PUB-01·PUBLIC-01과 spec의 예정 표시, D-28 시기.
- 영향: 문서만. 코드·DB 변경 없음.
- 검증: prettier·HISTORY 검사 PASS. 테스트 미실행(문서만).
- 주의/롤백: 구현 때 `publications.layout` 마이그레이션이 1개 생긴다. 이 커밋 revert.

## 2026-12-22 | feat: 약관·개인정보처리방침·설정·회원 탈퇴 (FEAT-019)

- Feature: FEAT-019, ADR-026
- 목적: 정식 공개 전에 필요한 약관·방침 페이지와 탈퇴 기능을 채운다(사용자 승인 2026-12-22).
- 변경: API `GET /api/me/withdrawal`·`DELETE /api/me`(`account` 모듈). 웹 `/terms`·`/privacy`·`/settings`·`/goodbye`, 계정 메뉴 [설정] 연결, 시작 화면의 소셜 가입 안내, 가입 [보기] 새 탭, 공유 페이지 푸터의 약관·방침·신고. 신고받은 공유 페이지를 끄는 절차(SETUP 11장).
- 영향: DB 변경 없음. 탈퇴한 계정의 남은 토큰으로 저장하면 500 대신 401. 비용 영향 없음.
- 검증: API 단위 193건, 웹 226건 PASS. API 통합 184건 중 183건 PASS(health 1건은 `_prisma_migrations`가 없는 환경 탓). typecheck·ESLint 오류 없음, `next build` 성공. 운영 빌드를 Chrome으로 탈퇴 전 과정까지 확인. `npm run verify`는 미실행(각 검사를 따로 실행, CI에서 확인). 실제 소셜 계정·휴대폰은 미확인.
- 주의/롤백: 이 커밋 revert. 탈퇴한 계정은 되살릴 수 없다. 약관·방침은 법률 전문가 검토를 받지 않았다. 호스팅·외부 서비스가 바뀌면 방침을 같은 PR에서 고친다.

## 2026-12-22 | docs: 약관·개인정보처리방침·회원 탈퇴 명세 (FEAT-019, ADR-026)

- Feature: FEAT-019
- 목적: 가입 화면이 없는 약관 페이지로 연결되고, 소셜 가입에 약관 안내가 없고, 탈퇴할 방법이 없다. 정식 공개 전에 채운다(사용자 승인 2026-12-22).
- 변경: FEAT-019·ADR-026, 화면 문서 INFO-01·INFO-02·SET-01 추가. 방침에 적는 사실과 근거를 표로 정리(위탁 회사, 로그·복구 기록·메일 보관 기간). PUBLIC-01·spec 04·06에 예정 항목 추가. D-32 추가.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check`(docs) PASS, `scripts/check-history.py` PASS. 코드 테스트는 미실행(문서만 변경). 약관·방침은 법률 전문가 검토를 받지 않았다.
- 주의/롤백: 이 커밋 revert. 보관 기간은 무료 요금제 기준이라 호스팅을 바꾸면 함께 고친다.

## 2026-12-22 | feat: 버킷 공유 페이지 — 켜기·끄기·공개 페이지·목록 (FEAT-018)

- Feature: FEAT-018, ADR-025
- 목적: 버킷에 모은 링크를 주소 하나로 다른 사람에게 보여 준다(MVP의 발행).
- 변경: `publications` 표와 API 3개(켜기·끄기, 목록, 로그인 없는 공개 조회). 버킷 응답에 `publication`·`noteCount`. 웹에 공유 모달, `/p/[slug]`(서버 렌더링, noindex, Referrer-Policy no-referrer), `/publications`, 메뉴·홈 섹션. 내 링크 선택 막대의 준비 중 버튼 "공유 페이지 만들기" 제거. 버킷 `Modal`을 `shared/ui`로 이동.
- 영향: 버킷 API 응답 필드 추가(기존 필드 변경 없음). `/p/*`에서는 로그인 확인 요청을 보내지 않는다. 비용: 공유한 버킷당 1행, 방문당 API 1회 + 썸네일 트래픽.
- 검증: API 단위 193건, 웹 211건 PASS. API 통합 176건 중 175건 PASS(health 1건은 `_prisma_migrations`가 없는 환경 탓). typecheck·ESLint 오류 없음, `next build` 성공. 운영 빌드를 Chrome으로 켜기·복사·비로그인 열람·끄기(404)·api 장애 화면까지 확인. `npm run verify`와 `prisma migrate deploy`는 미실행(Prisma 엔진 다운로드가 막힌 환경 — 각 검사를 따로 실행, CI에서 확인).
- 주의/롤백: 이 커밋 revert. `publications` 표는 남겨도 무해하고, 지우면 공유한 주소를 되살릴 수 없다.

## 2026-12-22 | docs: 버킷 공유 페이지 명세 (FEAT-018, ADR-025)

- Feature: FEAT-018
- 목적: 발행 구현 전에 동작·주소·공개 범위를 정한다. PRD·DB/API 문서의 편집기·스냅샷 전제가 ADR-018(라이브)과 어긋나 있던 것도 바로잡는다(사용자 승인 2026-12-22).
- 변경: FEAT-018·ADR-025·화면 문서 PUB-01·PUBLIC-01 추가. BKT-02·HOME-02·LINK-01에 예정 규칙 추가. spec 01~06에서 편집기·초안·스냅샷·템플릿 선택을 1차 범위에서 빼고 `publications` 표와 API 3개로 고침. PUB-02 화면 폐기. D-06·D-29 결정, D-05 부분 결정.
- 영향: 문서만. 비용 영향 없음(구현하면 공유한 버킷당 1행, 방문당 API 1회).
- 검증: `prettier --check`(바꾼 문서) PASS, `scripts/check-history.py` PASS. 코드 테스트는 미실행(문서만 변경).
- 주의/롤백: 이 커밋 revert. FEAT-017은 버킷 상품 가격(D-31)에 예약돼 있어 FEAT-018을 쓴다.

## 2026-12-09 | docs(decisions): ADR-024 운영 호스팅을 AWS 서울로 정하기

- Feature: N/A
- 목적: D-12(운영 호스팅)를 웹 MVP 출시 전에 정한다. Render Free 잠들기(첫 요청 30초), 한국 IP가 필요한 링크 미리보기, Neon에 서울 리전이 없는 점 때문에 사용자가 AWS 서울로 옮기기로 결정(2026-12-08).
- 변경: `docs/decisions/ADR-024-aws-seoul-hosting.md` 추가 — EC2 t3.small 1대(Nginx + Certbot + api Docker) + RDS PostgreSQL(Single-AZ), ALB·NAT·Multi-AZ 없음, 비밀값 SSM, 배포 GitHub Actions(OIDC) → ECR → EC2, web은 Vercel 유지, ALB를 붙이는 기준. `docs/OPEN-QUESTIONS.md` D-12를 결정으로 바꿈(표 칸 너비는 prettier가 다시 맞춤). 같은 브랜치에 남아 있던 D-31 행과 `scripts/make-bucket-art.py`도 함께 커밋(브랜치 하나로 다 커밋 규칙).
- 영향: 문서만. 인프라는 아직 만들지 않았다. 만들면 월 약 40~45달러(추정)가 든다.
- 검증: `prettier --check docs/decisions/ADR-024-aws-seoul-hosting.md docs/OPEN-QUESTIONS.md` PASS. 인프라 검증(크롤링 curl, 로그인·저장·버킷 확인)은 미실행(인프라 생성 전).
- 주의/롤백: 이 커밋 revert. SETUP 10장·HARNESS-PLAN의 CD 항목은 인프라를 만들 때 고친다.

## 2026-12-08 | fix(api): log thumbnail file transfer failures

- Feature: FEAT-010
- 목적: 썸네일 404에서 파일 없음·권한 오류 등 파일 전송 실패 원인을 Render Logs로 구분한다.
- 변경: `bookmark-files.controller.ts`의 파일 전송 실패에 `thumbnail_file_send_failed` 이벤트, 요청 ID, 검증된 파일 키, 오류 코드(없으면 UNKNOWN)를 기록한다. 서명·URL·절대 경로·오류 원문은 기록하지 않는다. AI-LOG에 무료 플랜 Shell 안내 실수를 기록한다.
- 영향: API 응답·DB·이미지 저장 방식 변경 없음. 비용은 실패 요청당 경고 로그 1건 추가. 단순 진단 로그 추가라 신규 테스트 대신 기존 관련 테스트와 전체 검증을 실행했다.
- 검증: Mac, Node 24.22.1. `npm run test:related -w @keepio/api -- src/bookmarks/bookmark-files.controller.ts` PASS(3건), `npm run verify` PASS(8 tasks, format·OpenAPI·lint·typecheck·unit). 최초 실행은 샌드박스의 localhost listen EPERM으로 실패하여 권한 조정 후 재실행했다. API 빌드는 OpenAPI 검사에서 실행. DB 통합·웹 빌드·배포 서버 로그 확인은 미실행(로그 추가 범위, 배포 전).
- 주의/롤백: 파일 복구나 메타 수집 실패 해결은 포함하지 않는다. 파일 부재의 과거 원인은 이 로그만으로 확정할 수 없다. 이 커밋 revert로 로그를 제거한다.


## 2026-12-08 | docs(readme): "그래서"로 시작하는 문장 정리

- Feature: N/A
- 목적: 사용자 지적 — 문장마다 붙은 "그래서"가 AI가 쓴 글처럼 읽힌다.
- 변경: README의 "그래서" 5곳을 빼거나 문장을 이어 붙였다. 내용은 그대로.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check README.md docs/HISTORY.md` PASS.
- 주의/롤백: 이 커밋 revert.

## 2026-12-08 | docs(readme): 과장된 문장 덜어내기

- Feature: N/A
- 목적: 사용자 지적 — "막을 수 있는 길은 다 막았습니다" 같은 문장이 AI가 쓴 글처럼 읽힌다.
- 변경: SSRF 절의 그 문장을 검사 내용을 소개하는 평범한 문장으로 바꾸고, 문제 절 끝의 교훈 한 줄(굵은 글씨)을 뺐다.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check README.md docs/HISTORY.md` PASS.
- 주의/롤백: 이 커밋 revert.

## 2026-12-08 | docs(readme): 말투를 다듬고 배포 현황을 바로잡기

- Feature: N/A
- 목적: 사용자 요청 — README를 블로그처럼 자연스러운 말투로 읽히게 한다. 배포 문단이 테스트 배포가 이미 돌고 있다는 사실을 빠뜨리고 있었다.
- 변경: 합쇼체로 통일하고, "직접 해결한 문제" 3개를 문제→시도→결과 순서와 서술형 소제목으로 다시 썼다(SSRF 대응은 목록으로). 마지막에 교훈 한 줄을 넣었다. 배포 문단: 운영 호스팅은 미정(D-12)이고 `dev`만 Vercel·Render·Neon으로 테스트 배포 중(SETUP 10장)이라고 고쳤다. 사실·링크·명령어 표는 그대로.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check README.md` PASS. 바꾼 내용은 SETUP 10장·OPEN-QUESTIONS D-12와 대조.
- 주의/롤백: 이 커밋 revert.

## 2026-12-07 | docs: README를 현재 기능 기준으로 다시 작성

- Feature: N/A
- 목적: README 첫 화면이 "기능 구현 전·빈 페이지"로 실제 상태를 축소해 보여 줬다(코드 리뷰 지적). 처음 보는 사람이 지금 무엇을 할 수 있는지와 직접 해결한 문제를 먼저 보게 한다.
- 변경: "지금 할 수 있는 것"(인증·링크 저장·정리·버킷·휴지통, 아직 없는 것과 배포 보류), "직접 해결한 문제" 3개(토큰 갱신 동시성, 같은 URL 동시 저장 경합 테스트, SSRF 방어 — 코드 링크), "구조". 명령어·AI 협업은 그대로 아래에 둔다. 화면 캡처는 아직 넣지 않았다.
- 영향: 문서만. 비용 영향 없음.
- 검증: `prettier --check .` PASS. 링크한 파일 경로는 저장소에서 확인.
- 주의/롤백: 이 커밋 revert.

## 2026-12-07 | fix(web): 홈 정리 흐름의 저장 실패·다음 페이지·조회 상태 처리

- Feature: FEAT-009 AC-19(새로), D-30(새로)
- 목적: 코드 리뷰 지적 — ① 링크가 바뀌어도 이전 링크의 카테고리 선택이 남을 수 있다 ② [저장]이 적용 결과를 기다리지 않고 넘어가 실패를 숨긴다 ③ 첫 페이지(20개) 뒤의 링크를 이어서 정리하지 못한다 ④ 링크·카테고리 조회 실패가 빈 상태와 구분되지 않는다.
- 변경: ① `key`는 이미 있었고(FEAT-016 커밋) 회귀 테스트를 더했다. ② `TriageRow` `onSave`·`onChangeCategory`가 `Promise<string | null>`을 돌려주고, 요청 중 [저장]·[건너뛰기]·[다음]을 막고 실패 문구를 줄 안에 보인다. 홈은 성공한 뒤에만 `queue.skip`, 변경 실패면 칩을 이전 값으로 되돌린다. 낙관적 저장은 큐 복원·되돌리기 안내가 함께 필요해 고르지 않았다. ③ 남은 링크 3개 이하면 `fetchNextPage`(한 번에 하나, 실패하면 자동 재요청 없이 [다시 시도]). ④ 보여 줄 링크가 없을 때 불러오는 중·조회 실패·다음 페이지 실패를 섹션 안에 보이고([다시 시도]), 카테고리 조회 중·실패는 [카테고리 만들기] 대신 상태와 [다시 시도]를 보이며 저장을 막는다. 문서: app-shell-home AC-19·후속 변경, OPEN-QUESTIONS D-30(미분류 먼저 정렬을 서버가 할지).
- 영향: 웹 홈만. API·DB 변경 없음. 요청: 남은 링크가 3개 이하가 될 때 다음 페이지 조회 1회(이전에는 받지 않았다). 그 밖의 비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22, 따로 설치한 node_modules) — `turbo run lint typecheck test --filter=@keepio/web` PASS(web 33파일, 193건, 새 테스트 8건) · `prettier --check .` PASS. 새 테스트 8건 중 6건은 홈 수정을 되돌리면 실패하는 것 확인(나머지 2건은 TriageRow 변경을 검증). api 쪽 verify·`openapi:check`는 VM에서 prisma 엔진을 받을 수 없어 미실행(api 변경 없음). 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert. 미분류 먼저 순서는 여전히 받은 페이지 안에서만 맞다(D-30).

## 2026-12-07 | test(web): ThemeToggle 테스트의 act 경고 제거

- Feature: N/A
- 목적: 웹 테스트 로그에 매번 나오던 `act(...)` 경고를 없앤다(코드 리뷰 지적).
- 변경: 클릭을 `async act`로 감싸 MutationObserver 갱신까지 act 안에서 끝내고, `afterEach`에서 테마를 지우기 전에 `cleanup()`으로 버튼을 내린다. 제품 코드 변경 없음.
- 영향: 테스트만. 비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22, Mac의 node_modules가 다른 OS용이라 따로 설치) `vitest run src/shared/ui/ThemeToggle.test.tsx` PASS(2건), ThemeToggle act 경고 사라짐 확인. BookmarkList·AllLinks 테스트의 act 경고는 이번 범위 밖이라 남아 있다.
- 주의/롤백: 이 커밋 revert.

## 2026-12-07 | feat: 버킷 — 만들기·넣기·순서·버킷 메모·비교 (FEAT-016, ADR-023)

- Feature: FEAT-016, ADR-023(ADR-014·018), 화면 BKT-01·02·03·LINK-01·HOME-02
- 목적: 사용자 요청 — 주제별로 링크를 모아 버킷 안에서만 우선순위(먼저 볼 순서)를 정하고, 링크마다 버킷 메모를 달고, 발행 전에 2~4개를 나란히 비교한다. 내 링크는 버킷과 상관없이 모두 모이는 곳으로 둔다.
- 변경: DB `workspaces`(사용자당 개인 1개, 가입 트랜잭션에서 생성 + 기존 사용자 백필)·`buckets`·`bucket_items(position, note)`. API `/api/buckets`(목록·만들기·조회·수정·삭제·버킷 안 링크·빼기·순서·메모), `/api/bucket-items`(여러 버킷에 넣기), 링크 응답에 `buckets`. 웹 `/buckets`·`/buckets/[id]`(직접 순서 끌기 @dnd-kit·맨 위로·버킷 메모·선택 막대)·`/buckets/[id]/compare`, 내 링크 "버킷에 추가" 모달·버킷 알약, 홈 버킷 섹션, 메뉴 "버킷" 활성화, 토스트 버튼(되돌리기·버킷 보기). `bucket-art.ts`를 `shared/lib`로 옮김.
- 영향: 새 표 3개(행: 사용자당 워크스페이스 1 + 버킷 최대 200 + 연결 행 버킷당 최대 500). 가입이 표 하나를 더 쓴다. 링크 목록 응답에 버킷 조회(IN 1회)가 붙는다. 외부·AI 호출 없음. 의존성 `@dnd-kit/core`·`sortable`·`utilities` 추가(lock 포함).
- 검증: 리눅스 VM 사본(Node 22) — api `vitest run` PASS(27파일, 187건) · api 통합(embedded-postgres, 마이그레이션 SQL 직접 적용) 166건 중 165건 PASS(실패 1건은 health의 `_prisma_migrations` 확인 — SQL 직접 적용 환경 탓, 기존과 같음) · web `vitest run` PASS(33파일, 185건) · `tsc --noEmit`(api·web) PASS · ESLint(api 변경 파일·web src) 오류 없음 · `next build` PASS · `prettier --check .` PASS. OpenAPI·클라이언트는 같은 명령(nest build → openapi-export → orval)으로 다시 만들었고 `scripts/check-openapi.sh`는 VM에 git·prisma 엔진이 없어 미실행. 끌어 놓기 자체는 jsdom에서 흉내 낼 수 없어 손으로 확인 필요.
- 주의/롤백: 이 커밋 revert(표는 남아도 무해, 지우려면 역마이그레이션 — 버킷 데이터 삭제). Codex의 휴지통 비우기(FEAT-002 AC-14·15) 미커밋 변경이 같은 커밋에 함께 들어간다(사용자 승인 2026-12-07).

## 2026-12-07 | feat: 휴지통 비우기 (FEAT-002 AC-14·15, ADR-022)

- Feature: FEAT-002 AC-14·15, 화면 LINK-02, ADR-022
- 목적: 사용자 요청 — 휴지통 화면에서 전체 삭제. 일반적인 방식(Mac·Gmail)대로 "휴지통 비우기" + 되돌릴 수 없다는 확인.
- 변경: `DELETE /api/bookmarks/trash` → `200 { deletedCount }`(비어 있어도 0). 한 문장 `DELETE … WHERE user_id AND deleted_at IS NOT NULL RETURNING thumbnail_key`로 지워, 그 사이 복구된 링크와 그 썸네일은 건드리지 않는다. 태그 연결은 FK cascade, 썸네일 파일은 DB 삭제 뒤 지우고 실패해도 성공(ADR-017과 같다). 라우트는 `:id`보다 먼저. OpenAPI·api-client 재생성(trash 엔드포인트만 추가). 웹: 휴지통 제목 오른쪽 [휴지통 비우기](`EmptyTrashButton`, 휴지통 목록과 같은 쿼리 키로 비었는지 판단 → 비어 있거나 불러오는 중이면 비활성), 확인 모달 "휴지통을 비울까요?" [휴지통 비우기]·[취소], 성공 토스트 "휴지통을 비웠어요." + 목록 무효화, 실패는 서버 문구 토스트. 문서 FEAT-002·ADR-022·04-DATABASE-API·LINK-02(새로).
- 영향: 휴지통 화면과 새 API만. 스키마 변경 없음. 비용: 줄어든다(DB 행·썸네일 파일 삭제). 되돌릴 수 없는 삭제라 확인 모달 필수.
- 검증: 리눅스 VM 사본(Node 22) api 단위 `vitest run` PASS(26파일, 181건) · api 통합(embedded-postgres, 마이그레이션 SQL 직접 적용) 151/152 PASS — 실패 1건은 `_prisma_migrations` 표가 없어서인 baseline 검사(환경 차이) · 새 통합 테스트 3건(내 것만·활성/다른 사용자 유지·태그 연결·썸네일 파일, 빈 휴지통 멱등, 401) PASS, 조건 `deleted_at IS NOT NULL`을 빼면 2건 실패하는 것 확인 · web `vitest run` PASS(32파일, 172건, 새 4건) · tsc(web·api) PASS · eslint(바뀐 파일) PASS · prettier PASS. 브라우저 확인 미실행. Mac에서 `npm run test:integration -w @keepio/api` 권장.
- 주의/롤백: 이 커밋 revert(이미 비운 데이터는 되살릴 수 없다). 보관 기간 자동 삭제(D-07)는 그대로 열려 있다.

## 2026-12-07 | fix(web): 카테고리 칩 12px 복원과 인스타그램 제목 정리

- Feature: LINK-01·CAT-01, FEAT-010 AC-21
- 목적: 아직 병합되지 않은 PR #89의 12px·로고 색 변경을 현재 작업 브랜치에도 반영하고, 인스타그램 자동 제목의 `Instagram의`를 표시에서 뺀다(사용자 요청).
- 변경: 칩·추가·관리 버튼 `rounded-xl`, 선택 색을 `--logo-mark`에 연결. API `displayTitle`에서 인스타그램 자동 제목만 정리하며 원본 `pageTitle`·사용자 제목은 보존. 화면·디자인·Feature 문서 갱신.
- 영향: 웹 스타일과 API 응답의 표시 제목만. DB 구조·저장량·외부 호출·서버 비용 영향 없음.
- 검증: 웹 관련 테스트 `npm run test:related -w @keepio/web -- src/features/categories/ui/CategoryChips.tsx` PASS(10파일, 97건). API 관련 테스트 `npm run test:related -w @keepio/api -- src/bookmarks/bookmarks.controller.ts src/bookmarks/lib/instagram-title.ts` PASS(샌드박스 밖, 2파일·5건). `npm run test:integration -w @keepio/api -- src/bookmarks/bookmark-edit.int.test.ts` PASS(샌드박스 밖, 8건). `npm run verify` PASS(샌드박스 밖, 8작업).
- 주의/롤백: 이 커밋 revert. PR #89와 스타일 변경이 중복되므로 병합 순서를 확인한다.

## 2026-12-04 | feat(web): 선택한 링크 카테고리 일괄 변경

- Feature: FEAT-008 AC-19, LINK-01
- 목적: 체크박스로 고른 링크의 카테고리를 검색·추가 모달에서 한 번에 변경한다(사용자 요청). 공유 페이지 만들기는 제외.
- 변경: `POST /api/bookmarks/bulk`(1~100개, 소유권·활성 상태 확인 후 트랜잭션 적용), 생성 API 클라이언트, 내 링크 선택 막대 버튼·모달(검색·카테고리 만들기·변경·오류), Feature·화면·API 문서.
- 영향: 기존 북마크 행의 `category_id`만 갱신. 새 카테고리를 만들 때만 카테고리 행 1개 증가. 적용 요청 1회와 성공 후 목록 재조회. 외부·AI 호출·파일 저장 없음.
- 검증: 웹 관련 테스트 `npm run test:related -w @keepio/web -- src/features/bookmarks/ui/AllLinks.tsx src/features/categories/ui/BulkCategoryModal.tsx` PASS(10파일, 97건). API 통합 테스트 `npm run test:integration -w @keepio/api -- src/bookmarks/bookmark-bulk.int.test.ts` PASS(샌드박스 밖, 4건). API·웹 타입 검사 PASS. `npm run verify` PASS(샌드박스 밖, 8작업).
- 주의/롤백: 이 커밋 revert. 카테고리 만들기는 모달에서 즉시 저장되어 취소해도 카테고리 자체는 남는다.

## 2026-12-04 | feat(web): 링크 저장 성공·실패 토스트 (Radix Toast)

- Feature: FEAT-001(저장)·FEAT-002 AC-05(복구) 화면, ADR-021 §6
- 목적: 저장이 됐는지 바로 알 수 있게 토스트로 알린다(사용자 요청, Radix 사용 허락).
- 변경: `@radix-ui/react-toast` 1.3.1 추가(apps/web/package.json만, **lock은 Mac에서 `npm install`로 갱신**). `shared/ui/Toast.tsx`(`ToastProvider`·`useToast`, 3초·아래 가운데·아래로 밀어 닫기·최대 3개), `app/providers.tsx`에 Provider. `SaveBookmarkForm`: 201 "링크를 저장했어요.", 200 "이미 저장한 링크예요."(노란 경고 아이콘, tone `warning`), 복구 "링크를 복구했어요.", 실패는 서버 문구(error). 칸 아래 오류 문구·[복구]는 그대로. 토큰 `--toast`·`--toast-foreground`·`--toast-success`·`--toast-warning`·`--toast-error`, `.kp-toast` 나타남·사라짐·밀기. 테스트 `Toast.test.tsx` 2건·`SaveToast.test.tsx` 3건. 문서 ADR-021·FRONTEND·DESIGN·HOME-02.
- 영향: 웹만. API·DB·비용 영향 없음. 의존성 1개(+하위 패키지) 추가.
- 검증: 리눅스 VM 사본(Node 22, toast 설치) apps/web `vitest run` PASS(31파일, 165건) · `tsc --noEmit` PASS · eslint(src) PASS · prettier 적용 · `next build` PASS. Mac `npm install` 후 lock 변경분 확인 필요. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert 후 `npm install`.

## 2026-12-04 | style(web): 링크 저장 버튼 초록, 고른 칩 연두, 즐겨찾기 ★ 반짝임, 홈 즐겨찾기 3줄 스크롤

- Feature: FEAT-015 AC-01(★ 동작), LINK-01·HOME-02(색)
- 목적: 사용자 요청 — 링크 저장 버튼을 초록으로, 내 링크 고른 칩을 노랑 → 연두로, ★를 켜면 마이크로인터랙션.
- 변경: 토큰 `--save-action`(라이트 #3F7A2E/흰 글자 5.2:1, 다크 #B4E1A5/#141722) → `SubmitButton tone="save"`(저장 폼 [저장])·내 링크 [+ 링크 저장]. `--chip-on` 라이트 #C8F07A·다크 #B4E36F, 테두리 토큰 `--chip-on-border`(라이트 #5F9A1C 바탕 대비 3.2:1). 홈 즐겨찾기 목록은 3줄(168px)까지 보이고 나머지는 목록 안에서 스크롤 + 위·아래 그림자(`kp-scroll-shadow`, 토큰 `--scroll-shadow`, JS 없이 배경 local/scroll). 카드는 옆 칸 높이까지 늘이지 않고 내용 높이(`Section scrollFill` 제거). `FavoriteButton`: 켤 때만 ★이 2초 둥둥(`.kp-star-float`) + 오른쪽 위 ★의 약 절반 크기 별 3개 반짝임(호버 원 밖까지)(`.kp-sparkle`), 끌 때·실패·동작 줄이기 설정이면 없음. 문서 DESIGN·LINK-01·HOME-02·FEAT-015.
- 영향: 웹 색·애니메이션만. API·DB·비용 영향 없음.
- 검증: 아래 항목과 같이 실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | feat(web): 카테고리 관리 모달 이름 바꾸기·같은 이름이면 합치기, [+ 카테고리]·[관리] 맨 앞 고정 (FEAT-008 AC-05·17)

- Feature: FEAT-008 AC-05·17, 화면 CAT-01·LINK-01
- 목적: 관리 모달에서 이름을 그 자리에서 바꾸고, 이미 있는 이름이면 합치기를 권한다(사용자 결정). 칩이 많아도 [+ 카테고리]·[관리]를 찾기 쉽게 맨 앞에 고정(사용자 요청).
- 변경: `CategoryManage` 이름(+ 늘 보이는 연필, 마우스를 올리면 밑줄)을 누르면 입력칸, Enter·focusout 저장, Esc 취소(모달은 그대로), 비우거나 그대로면 저장 안 함, 20자 초과는 줄 아래 문구. 409(`CATEGORY_DUPLICATE`)면 "○○으로 합칠까요? ‘△△’의 링크 N개가 ‘○○’으로 옮겨지고 ‘△△’은 사라져요. 태그는 그대로예요." → [합치기]면 merge, [취소]면 입력하던 이름으로 편집 복귀. 보던 칩이 합쳐지면 합친 칩으로. 훅 `useRenameCategory`·`useMergeCategory`, `ConfirmDialog`에 버튼 문구·색(`tone`), 조사 도우미 `shared/lib/josa.ts`. 칩 줄은 [+ 카테고리]·[관리] | 칩들(칩만 가로 스크롤), 묶음 이름 "카테고리"는 줄 전체에. 테스트 `CategoryManage.test.tsx` 7건·`josa.test.ts` 2건, 칩 순서 테스트 갱신. 문서 CAT-01·FEAT-008 5차·LINK-01. 줄마다 따로 두는 [합치기] 버튼과 별칭은 남음.
- 영향: 웹만(API는 앞 커밋). DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(29파일, 160건) · `tsc --noEmit` PASS · eslint(src) PASS · 바뀐 파일 prettier 적용 · `next build` PASS. api 통합 테스트(앞 커밋 4건)는 미실행 → Mac에서 필요. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert(API는 남아도 화면 동작은 이전으로).

## 2026-12-04 | feat(api): 카테고리 이름 바꾸기·합치기 API (FEAT-008 AC-05·17, 화면은 다음 작업)

- Feature: FEAT-008 AC-05(합치기)·AC-17(관리 모달 이름 바꾸기), 화면 CAT-01
- 목적: 관리 모달에서 이름을 바로 바꾸고, 같은 이름이면 합치기를 권한다(사용자 결정: 합치기까지 이번에).
- 변경: `PATCH /api/categories/:id`에 `name`(1~20자, 정규화 후 다른 카테고리와 같으면 409 `CATEGORY_DUPLICATE` + `categoryId`, 공백·대소문자만 바꾸는 것은 저장). `POST /api/categories/:id/merge { targetId }`(한 트랜잭션에서 링크(휴지통 포함)를 대상으로 옮기고 원래 카테고리 삭제, 대상 반환. 자기 자신 400, 없거나 남의 것 404). OpenAPI·api-client 재생성(VM에서 nest build → export → orval). 통합 테스트 4건 추가. 별칭(합친 이름으로 다시 만들면 대상 안내)은 아직 없음.
- 영향: API 추가만(기존 PATCH의 pinned 그대로). DB 구조 변경 없음. 비용 영향 없음.
- 검증: 리눅스 VM 사본 apps/api `tsc --noEmit` PASS · eslint(categories) PASS · `nest build` PASS. **api 단위·통합 테스트 미실행**(VM에서 SWC 네이티브 바인딩을 못 올림, 통합은 DB 필요) → Mac에서 `npm run test:integration -w @keepio/api` 필요. 관리 모달 화면(이름 칸·focusout 저장·합치기 확인)은 아직 구현 전.
- 주의/롤백: 이 커밋 revert(API만 추가). 화면이 붙기 전까지 사용자 동작 변화 없음.

## 2026-12-04 | fix(web): 모달·시트가 열려 있으면 뒤 화면이 스크롤되지 않게

- Feature: N/A(공통 UI)
- 목적: 모달이 떠 있는 동안 뒤 화면이 스크롤됐다(사용자 제보).
- 변경: `shared/lib/useScrollLock`(html `overflow: hidden`, 겹쳐 열리면 마지막 것이 닫힐 때 푼다, `scrollbar-gutter: stable`이라 가로로 밀리지 않음). 링크 수정 모달·카테고리 관리 모달·확인 모달·모바일 저장 시트에 적용. 테스트 `useScrollLock.test.ts`. FRONTEND.md에 규칙 한 줄.
- 영향: 위 네 곳이 열려 있는 동안 페이지 스크롤. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(27파일, 151건) · `tsc --noEmit` PASS · eslint(src) PASS. 브라우저(특히 iOS Safari) 확인 미실행.
- 주의/롤백: 이 커밋 revert. 새 모달·시트를 만들면 `useScrollLock`을 같이 쓴다.

## 2026-12-04 | style(web): 내 링크 고른 칩을 노랑으로

- Feature: FEAT-008 AC-11 화면, LINK-01
- 목적: 고른 칩 색을 노란 계열로(사용자 요청, 직전에는 파랑).
- 변경: `--chip-on` 라이트 #FFD43B·다크 #F5C04A, 글자 `--chip-on-foreground` #20212A·#141722. 라이트 바탕과 대비가 낮아 고른 칩에 `--favorite` 테두리. 문서 DESIGN·LINK-01.
- 영향: 내 링크 칩 줄. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(26파일, 149건) · `tsc --noEmit` PASS · eslint(src) PASS · 전체 prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | feat(web): 다 정리한 뒤 카드는 카테고리 칩 + [다음], 바꾸기는 ⋯ → 카테고리 변경

- Feature: FEAT-009 AC-18(새로), 화면 HOME-02
- 목적: 다 정리한 뒤에도 고르기·[저장]이 있으면 할 일이 남은 것처럼 보인다. 카테고리는 보여 주기만 하고 바꾸기는 메뉴 한 단계 안으로(사용자 결정).
- 변경: `TriageRow mode`(sort | recent)·`onChangeCategory`. recent: 칩 + [다음], ⋯에 "카테고리 변경"(메뉴가 닫힌 뒤 그 자리에 `CategoryPicker defaultOpen`). 고르면 적용하고 넘기지 않음, 바꾸기 창에서 만든 카테고리는 다시 적용하지 않음. `Home`이 미분류 유무로 mode를 넘긴다. 테스트 `Home.test.tsx` AC-18·D-19(정리할 링크 상태로 범위 좁힘). 문서 FEAT-009·HOME-02.
- 영향: 홈 최근 추가한 링크 카드(정리 후). API는 기존 PATCH. DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(26파일, 149건) · `tsc --noEmit` PASS · eslint(src) PASS · 전체 prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | feat(web): 미분류가 남아 있으면 "정리할 링크", 다 정리하면 "최근 추가한 링크"

- Feature: FEAT-009 AC-17(새로), 화면 HOME-02
- 목적: 정리할 링크가 있으면 그것만 먼저, 제목도 "정리할 링크"로 보여 주고, 다 정리되면 "최근 추가한 링크"로 바꾼다(사용자 요청).
- 변경: `Home`이 남은(건너뛰지 않은) 미분류 수로 제목·개수를 정한다(`useTriageQueue.remainingItems` 추가). `HomeView` `triageTitle`. `Home.test.tsx` 제목 찾기를 두 이름 모두로, AC-17 테스트 추가. 문서 FEAT-009·HOME-02.
- 영향: 홈 섹션 제목·개수 문구. 순서(미분류 먼저)·요청 수는 그대로. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(26파일, 148건) · `tsc --noEmit` PASS · eslint(home) PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert. 마지막 미분류 링크에 카테고리를 만들어 적용하면, 그 카드를 보는 중에 제목이 "최근 추가한 링크"로 바뀐다.

## 2026-12-04 | feat(web): 최근 추가한 링크 ⋯ → 제목 수정, 카테고리 고르기는 아래가 좁으면 위로

- Feature: FEAT-009 AC-16(새로), FEAT-008 AC-13 화면, 화면 HOME-02·LINK-03
- 목적: 홈에서 바로 제목을 고치고(우선 제목만), 화면 아래쪽에서 카테고리 고르기·만들기를 열 때 창이 잘리지 않게 한다(사용자 요청).
- 변경: `TriageRow`에 ⋯(Radix Popover, 항목 "제목 수정" 하나)와 줄 안 제목 입력칸(Enter·저장 / Esc·취소, 서버 문구 표시). `useRenameBookmark`(bookmarks 공개 API, PATCH title, 성공하면 목록 다시 받기), `Home`이 연결. `CategoryPicker`는 열 때 버튼 아래 공간(약 360px 미만이고 위가 더 넓으면)으로 위·아래를 한 번 정하고, 창 높이를 남은 화면 높이로 제한·안 스크롤. 테스트 `CategoryPicker.test.tsx`(새로), `TriageRow.test.tsx` 2건, `Home.test.tsx` 버튼 순서. 문서 FEAT-009·HOME-02·LINK-03.
- 영향: 홈 최근 추가한 링크 줄, 카테고리 고르기(홈·저장 폼·링크 수정 모달). API는 기존 PATCH 그대로. DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(26파일, 147건) · `tsc --noEmit` PASS · eslint(src) PASS. 브라우저 확인 미실행(위로 열리는 위치는 화면에서 확인 필요).
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | feat(web): 홈 즐겨찾기 10개까지, 넘치면 카드 안 스크롤·전체 보기

- Feature: FEAT-009 AC-14·FEAT-015 AC-05, 화면 HOME-02
- 목적: 즐겨찾기 카드가 옆 칸(최근 추가한 링크)보다 길어지지 않게 하고, 더 많이 보여 주되 넘치면 안에서 스크롤, 10개를 넘으면 전체 보기로 보낸다(사용자 요청).
- 변경: `FavoriteLinks` 목록 모양 최대 5 → 10개, 10개를 넘으면 맨 아래 "… 즐겨찾기 전체 보기"(`/links?chip=favorite`). `HomeView` `Section scrollFill`: 1280px 이상 2분할에서 카드가 행 높이를 키우지 않고(`h-0 flex-1`) 넘치면 `overflow-y-auto`. `Home.test.tsx` 12개 기준으로 갱신. 문서 HOME-02·FEAT-009·FEAT-015.
- 영향: 홈 즐겨찾기. 요청 수 그대로(첫 페이지만 쓴다). API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(25파일, 144건) · `tsc --noEmit` PASS · eslint(home·bookmarks) PASS · prettier PASS. 브라우저 확인 미실행(스크롤 높이는 화면에서 확인 필요).
- 주의/롤백: 이 커밋 revert. 최근 추가한 링크 카드가 낮으면 즐겨찾기 카드도 낮아져 몇 줄만 보이고 스크롤된다.

## 2026-12-04 | feat(web): 링크 저장 카드 왼쪽 히어로(초록 아트 + 문구, 펼치면 캐릭터가 떨어짐)

- Feature: N/A (화면 SAVE-01·HOME-02·LINK-01 저장 카드)
- 목적: 사용자 요청 — PC 저장 카드의 오른쪽이 비어 보여 폼을 오른쪽으로, 왼쪽에 인스타 피드 같은 세로 히어로를 둔다.
- 변경: `SaveLinkCard` 왼쪽 240px 히어로(1024px 이상). 배경은 버킷 아트 teal-facet을 4:5로 자른 `public/save-hero-teal.webp`(600×750, 52KB, unoptimized), 문구 "내 관심사를 한곳에 모아 관리해요!". 접힘은 카드 높이에 맞춘 배경 + 문구, "추가 정보"를 펼치면 4:5로 늘어나며 문구가 맨 아래로 내려앉고(FLIP) Keepio 캐릭터 SVG 5개가 차례로 떨어진다(Web Animations, 동작 줄이기면 생략). `SaveBookmarkForm`에 `onExtraChange`. 카드에 `useState`가 생겨 `"use client"`. 문서 SAVE-01.
- 영향: 웹 저장 카드(홈 PC·내 링크 펼친 카드)만. API·DB 영향 없음. 비용: 정적 이미지 1개(52KB) 추가, 그 밖에 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(31파일, 165건) · eslint(바뀐 파일) PASS · prettier PASS · `tsc --noEmit` PASS. 브라우저: 사용자가 dev 서버에서 접힘·펼침 확인. 히어로 전용 테스트는 없음.
- 주의/롤백: 이 커밋 revert. 처음 이름 `save-hero.webp`에는 캐릭터가 박힌 이미지가 캐시될 수 있어 이름을 바꿨다.

## 2026-12-04 | feat(web): 입력칸·선택·스위치를 Radix Primitives 위로 (ADR-021)

- Feature: N/A(디자인 시스템 기반, ADR-021). 화면 HOME-02·LINK-01·LINK-03
- 목적: 입력칸·카테고리 고르기·스위치를 Radix(headless) 위에 만들어 모양과 접근성 동작을 한 곳에서 관리한다(사용자 요청).
- 변경: 의존성 `@radix-ui/react-popover` 1.3.1·`react-switch` 1.4.1·`react-label` 2.1.17(정확한 버전). `shared/ui/Input`(save·search·muted), `shared/ui/Label`, `shared/ui/Switch` 추가. `CategoryPicker`를 Radix Popover로(검색·목록·만들기·고정 로직 그대로, Portal 없음, 모바일 아래 시트 → 버튼 아래). 저장 폼 링크·제목 칸·추가 정보 스위치, 태그 라벨, 위쪽 막대 검색이 새 부품을 쓴다. `MobileAddLink` Esc는 안쪽이 처리한 것을 넘긴다. `vitest.setup.ts` ResizeObserver 대역. `TriageRow.test.tsx`의 `aria-haspopup` 기대값 listbox → dialog(실제 여는 것). ADR-021, FRONTEND.md.
- 영향: 저장 폼·홈 최근 추가한 링크·링크 수정 모달의 카테고리 고르기, 위쪽 막대 검색. 화면 코드에 Radix와 하위 패키지(lock 69항목)가 들어온다. 서버·API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22, `npm install` 후) apps/web `vitest run` PASS(25파일, 144건) · `tsc --noEmit` PASS · eslint(src) PASS · `next build` PASS. `npm audit --omit=dev` 새 경고 없음. 브라우저 확인·Mac `npm install`·`npm run verify` 미실행.
- 주의/롤백: Mac에서 `npm install`로 새 패키지를 받아야 개발 서버가 뜬다. lockfile은 VM의 npm 10으로 갱신했다. 되돌리려면 이 커밋 revert 후 `npm install`.

## 2026-12-04 | style(web): 홈 즐겨찾기 제목은 카드 밖, 목록만 흰 카드

- Feature: FEAT-015 AC-05 화면, HOME-02
- 목적: 최근 추가한 링크처럼 제목은 묶지 않고 내용 목록만 묶는다(사용자 요청).
- 변경: `HomeView` `Section boxed`가 섹션 전체 대신 내용 칸만 흰 카드 + 그림자로 감싸고, 카드가 남는 높이를 채운다(2분할에서 아래 끝 맞춤). 문서 HOME-02.
- 영향: 홈 즐겨찾기 모양. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web 홈 테스트 PASS(42건) · `tsc --noEmit` PASS · eslint(home) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 켜진 ★ 윤곽을 채움색과 같게, 모서리 조금 둥글게

- Feature: FEAT-015 AC-01 화면
- 목적: 켜진 별의 진한 윤곽이 채움과 달라 보였다. 윤곽을 채움과 같은 노랑으로, 모서리를 조금 둥글게(사용자 요청).
- 변경: `StarIcon` 켜짐일 때 `stroke = var(--favorite-fill)`, 선 2.4px·둥근 이음·끝. 꺼짐은 그대로(보조 글자색 윤곽 1.6px). 문서 DESIGN.
- 영향: 내 링크 줄·카드, 홈 즐겨찾기의 ★ 버튼. 흰 면에서 노랑 별의 가장자리 대비가 낮아진다(상태는 `aria-pressed`와 채움으로 구분). API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(25파일, 144건) · `tsc --noEmit` PASS · eslint(bookmarks) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 링크 저장 안내 글자를 일반 보조 글자색으로

- Feature: N/A(HOME-02·LINK-01 저장 카드, 모바일 시트)
- 목적: "링크를 붙여넣으면 제목과 썸네일을 알아서 가져와요." 초록 굵은 글씨가 AI스럽다(사용자 의견).
- 변경: `SaveLinkCard`·`MobileAddLink` 안내 글자 `text-save-line font-medium` → `text-muted-foreground`(보통 굵기). 문서 HOME-02.
- 영향: 저장 카드·모바일 시트의 안내 한 줄 색. 대비는 기준 이상(라이트 흰 면 6.3:1, 다크 저장 카드 면 5.7:1). API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) 전체 `prettier --check .` PASS · apps/web `vitest run` PASS(25파일, 144건) · typecheck PASS · eslint PASS · `next build` PASS, apps/api `tsc --noEmit`·eslint PASS. `openapi:check`는 VM에서 Prisma 엔진을 받지 못해 미실행. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 내 링크 목록 흰 카드 묶음, 고른 칩은 파랑

- Feature: FEAT-008 AC-11 화면, LINK-01
- 목적: 내 링크 목록을 하나의 면으로 묶고(사용자 요청), 칩 줄에서 고른 칩이 검정이 아니게 한다(사용자 요청: 조금 컬러풀하게, 초록이 아니어도 됨).
- 변경: `AllLinks` 제목 줄·보기 방식·목록을 흰 카드 + 그림자로 감쌈(칩 줄은 밖). `BookmarkList bare`(목록형 바깥 테두리·면 없이 구분선만, 휴지통은 그대로). 빈 상태 상자의 테두리·면 제거. 토큰 `--chip-on`·`--chip-on-foreground`(라이트 #2563EB/#FFFFFF, 다크 #8AB4FF/#141722), `CategoryChips` 고른 칩에 사용(즐겨찾기 별·개수 글자도). 문서 LINK-01·DESIGN.
- 영향: 내 링크 화면 모양. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(25파일, 144건) · `tsc --noEmit` PASS · eslint(src) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | fix(web): 내 링크 칩을 바꿀 때 화면 전체가 흔들리던 문제

- Feature: FEAT-008 AC-11(칩 거르기), 화면 LINK-01
- 목적: 칩을 바꾸면 목록이 "불러오는 중이에요…" 한 줄로 줄었다가 늘어나, 페이지 높이와 스크롤바가 바뀌며 가운데 정렬된 화면 전체가 좌우·위아래로 흔들렸다(사용자 제보).
- 변경: `useBookmarkPages`에 `placeholderData: keepPreviousData`(필터를 바꾸는 동안 직전 목록을 그대로, 추가 요청·보관 없음). `BookmarkList`는 그동안 `aria-busy` + 흐리게(opacity 60%). `html { scrollbar-gutter: stable }`로 스크롤바가 생기고 없어져도 가로 위치가 그대로.
- 영향: 내 링크 칩 전환, 홈·휴지통 목록(같은 훅, 첫 로딩은 그대로 "불러오는 중"). API·DB·비용 영향 없음(요청 수 그대로).
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(25파일, 144건. 새 회귀 테스트는 수정 전 코드에서 실패 확인) · `tsc --noEmit` PASS · eslint(src) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert. 바뀌는 동안 이전 칩의 목록이 잠깐(흐리게) 보인다.

## 2026-12-04 | feat(web): 사이드바 → 위쪽 막대 메뉴, 개발용 링크는 계정 메뉴로

- Feature: FEAT-009 AC-15(새로)·AC-02(폐기), 화면 HOME-02·LINK-01
- 목적: 바탕 #F8F8F8에서 사이드바를 면 색·선으로 나눠 봤지만 어색했다. 사이드바를 없애고 메뉴를 위쪽 막대에 넣는다. 디자인·와이어프레임은 계정(MY) 메뉴로(사용자 결정). 시안 HOME-02 v5.
- 변경: `AppShell` 사이드바·접기(`useSidebarCollapsed` 삭제)·홍보 카드·`devLinks` 제거, 위쪽 막대 = 로고 · 주요 메뉴(홈·내 링크·버킷·공유한 페이지·MCP) | 검색(lg 이상, 흰 면 + 선) · 알림 · 계정, 1024px 가운데·아래 선. `AccountMenu devLinks` + `DEV_MENU_LINKS`(디자인 = claude.ai 시안 새 탭, 와이어프레임 = `/preview/wireflow`), 홈·내 링크·휴지통에서 개발 환경일 때만. 문서 FEAT-009·HOME-02·LINK-01.
- 영향: 로그인 뒤 모든 화면의 PC 틀. 모바일 머리·하단 탭 그대로. `/?save=1`은 주소로만 남는다. `localStorage keepio.sidebarCollapsed`는 더 읽지 않는다(남은 값 무해). API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(25파일, 144건, `AppShell.test.tsx` 바꿈·`AccountMenu.test.tsx` 새로) · `tsc --noEmit` PASS · eslint(src) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert. 768~1024px에서는 검색칸을 숨겨 메뉴가 먼저 보인다.

## 2026-12-04 | style(web): 사이드바·헤더 구분선, 즐겨찾기 카드 높이 맞춤

- Feature: N/A(앱 틀 FEAT-009, 화면 HOME-02)
- 목적: 바탕이 #F8F8F8이 된 뒤 사이드바·위쪽 막대를 구분하고(흰 면을 먼저 해 봤으나 어색해 연한 선으로, 사용자 결정), 2분할에서 즐겨찾기 카드를 최근 추가한 링크와 같은 높이로 맞춘다(사용자 요청).
- 변경: `AppShell` 사이드바 오른쪽 선, 위쪽 막대 아래 선(`border-border-subtle`)과 위아래 여백(py-4·md:py-5). `HomeView` 2분할에서 `items-start`를 빼 두 칸이 같은 높이로 늘어난다. 문서 HOME-02.
- 영향: 모든 로그인 화면의 사이드바·위쪽 막대 구분선, 홈 2분할 높이. 검색칸(#F2F3F6)·선택 메뉴(#F6F6F8)는 바탕과 대비가 낮다(1.04·1.02). API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(home·app-shell) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 홈 즐겨찾기 섹션 전체를 흰 카드로

- Feature: FEAT-015 AC-05 화면, HOME-02
- 목적: 바탕이 #F8F8F8이 되어, 즐겨찾기 영역 전체(제목·목록)를 흰 면으로 묶는다(사용자 요청).
- 변경: `HomeView` `Section`에 `boxed`(흰 면·반경 20px·안쪽 20px·저장 카드와 같은 그림자, 모바일은 좌우 24px 띄움), 즐겨찾기에 적용. `FavoriteLinks` 목록·한 줄 모양의 테두리·면 제거, 모바일 카드 가로 밀기 여백을 카드 안쪽(-mx-5/px-5)에 맞춤. 문서 HOME-02.
- 영향: 홈 즐겨찾기 섹션 모양만. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(home·bookmarks) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 링크 저장 카드 테두리 → 그림자

- Feature: N/A(HOME-02·LINK-01 저장 카드)
- 목적: 저장 카드에 테두리 대신 그림자를 준다(사용자 요청). 바탕이 #F8F8F8이 되어 흰 카드가 그림자로 뜬다.
- 변경: `SaveLinkCard` 테두리 제거, 최근 추가한 링크 카드와 같은 그림자. 쓰지 않게 된 `--save-card-border` 토큰 삭제(다크의 초록빛 테두리도 빠짐, 다크는 면 색 #232838로 뜬다). 문서 DESIGN·HOME-02.
- 영향: 홈·내 링크 저장 카드 모양. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(bookmarks) PASS · prettier PASS. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-04 | style(web): 라이트 바탕색 #F8F8F8

- Feature: N/A(디자인 토큰)
- 목적: 라이트 바탕을 흰색에서 아주 연한 회색으로(사용자 지정 `var(--ch-bg, #f8f8f8)`의 값). 흰 카드가 바탕 위로 뜨게 한다.
- 변경: `globals.css` 라이트 `--background` #FFFFFF → #F8F8F8. 문서 07-BRAND(background 값)·DESIGN.
- 영향: 라이트 모드 전 화면의 페이지 바탕. 글자 대비는 그대로 기준 이상(본문 15.07, 보조 5.88). 바탕 위에 바로 놓인 검색칸(#F2F3F6)·사이드바 선택 메뉴(#F6F6F8)는 바탕과 거의 같아진다(1.04·1.02). 다크·API·DB·비용 영향 없음.
- 검증: CSS 값만 바꿔 테스트 대상 없음. 대비는 계산으로 확인. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert(값 하나).

## 2026-12-04 | feat(web): 다크 모드 깊이·대비 정리, 저장 영역 띄우기, 추가 정보 스위치

- Feature: N/A(HOME-02·LINK-01 저장 카드 색)
- 목적: 다크에서 바탕(#141722)·카드 면(#191C27)·칸(#20232F)이 거의 같아(대비 1.05) 저장 영역과 카드가 묻혔다(사용자 의견). 다크 모드 가이드(순수 검정·흰색 피하기, 글자 4.5:1, 그림자 대신 색으로 깊이)에 맞춘다. "추가 정보 입력하기"는 스위치로(사용자 요청).
- 변경: 다크 토큰 surface #191C27→#1F2333, muted·field-muted #20232F→#2A2F40, border-subtle #2A2E3A→#313647, border #303440→#3B4152(글자 대비는 모든 면에서 4.5:1 이상 계산 확인). 토큰 `--save-card`·`--save-card-border`·`--save-field` 추가(라이트는 기존 값, 다크 #232838·#3D5A37·#30364A). `SaveLinkCard`와 저장 폼 칸이 이 토큰을 쓴다. "추가 정보 입력하기 (선택)"을 `role="switch"` 스위치로(테스트 3개 파일의 역할 이름 갱신). 문서 DESIGN·HOME-02·LINK-01.
- 영향: 다크 모드 전 화면의 카드·칸·선 색(라이트 변화 없음), 저장 폼의 추가 정보 단추 모양. API·DB·비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(bookmarks·categories) PASS · prettier PASS. 다크 화면 브라우저 확인·`npm run verify` 미실행.
- 주의/롤백: 이 커밋 revert. 다크 전 화면(카드·모달·시트·칩)에서 층이 자연스러운지 직접 확인해야 한다.

## 2026-12-04 | feat(web): 저장 폼 칸 모양 통일, 넓은 화면 가운데 정렬

- Feature: FEAT-009(후속), FEAT-008 AC-18·FEAT-010 AC-01 화면, 화면 HOME-02·LINK-01
- 목적: 저장 폼의 링크 칸만 작아져 제목·카테고리·태그 칸과 모양이 달랐다. 1400px 이상 화면에서 본문이 왼쪽으로 쏠렸다(사용자 요청).
- 변경: 제목 칸·카테고리 고르기(filled)·태그 칸(filled)을 PC에서 링크 칸과 같은 40px 알약·14px로, 추가 정보 폭 720px. 사이드바 + 위쪽 막대 + 본문(1024px)을 한 덩어리로 가운데 정렬(최대 폭 1264px, 사이드바 접으면 1100px. 검색칸 왼쪽 끝 = 본문 왼쪽 끝). 문서 HOME-02·LINK-01·FEAT-009.
- 영향: 홈·내 링크·미리보기 화면 배치. filled 변형은 저장 폼에서만 쓴다. 모바일 그대로. API·DB 변경 없음, 비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(features·app) PASS · prettier PASS. 브라우저 확인·`npm run verify` 미실행.
- 주의/롤백: 이 커밋 revert. 태그 칩이 여러 줄일 때 칸 모양은 화면에서 확인 필요.

## 2026-12-04 | feat(web): 홈 배치 — 저장 히어로 + 최근 추가한 링크·즐겨찾기 2분할

- Feature: FEAT-009 AC-14(새로), FEAT-015 AC-05, 화면 HOME-02
- 목적: 홈 섹션이 한 줄로 길게 쌓여 PC 첫 화면에 보이는 것이 적고 저장 칸이 너무 컸다(사용자 제안·요청). 시안 HOME-02 v4.
- 변경: `HomeView` 순서를 저장 → [최근 추가한 링크 | 즐겨찾기] → 버킷 → 공유용 링크로, 1280px 이상 2분할(오른쪽 360px). `FavoriteLinks`에 `layout="list"`(작은 썸네일 세로 목록 5개)와 `BookmarkThumb variant="mini"`. `TriageRow` 버튼 줄을 늘 아래로·제목 두 줄. `SaveBookmarkForm large` PC 입력칸·[저장]을 검색바와 같은 40px 알약으로(모바일 시트 그대로). 문서 HOME-02·FEAT-009·FEAT-015.
- 영향: 홈 화면과 내 링크 저장 카드(같은 부품이라 PC 입력칸 크기가 함께 바뀜). API·DB 변경 없음, 비용 영향 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 142건) · `tsc --noEmit` PASS · eslint(home·bookmarks) PASS · prettier PASS. 브라우저 확인·`npm run verify` 미실행.
- 주의/롤백: 이 커밋 revert. 내 링크 화면의 저장 칸 크기도 같이 바뀌었으니 화면에서 확인 필요.

## 2026-12-03 | feat: 링크 제목 최대 길이 100 → 500자

- Feature: FEAT-010 AC-01, FEAT-011·bookmark-edit-select AC-01·03, 화면 LINK-01·LINK-03
- 목적: 100자는 상품명·글 제목을 넣기에 짧다(사용자 요청). 사용자 제목을 500자까지 받고 501자부터 막는다.
- 변경: DB `bookmarks.title` varchar(100) → varchar(500)(마이그레이션 `20261203010000_widen_bookmarks_title`). API `MAX_TITLE_LENGTH`·저장·수정 DTO `maxLength` 500, 오류 문구 "500자까지". OpenAPI·api-client 모델 주석 500. 웹 수정 모달 글자 수 n/500. 자동 제목(`page_title`, og:title 300자)과 메모 자동 제목(FEAT-014 100자, 미구현)은 그대로. 문서 bookmark-meta·bookmark-edit-select·LINK-01·LINK-03.
- 영향: 넓히기만 하는 컬럼 변경이라 기존 값·요청 그대로. 행당 최대 저장량만 늘고 추가 요청 없음.
- 검증: 리눅스 VM 사본(Node 22) apps/web `vitest run` PASS(24파일, 141건) · `tsc --noEmit` PASS, apps/api `tsc --noEmit` PASS · eslint(bookmarks) PASS, prettier PASS. 미실행: api 단위·통합 테스트(VM에서 SWC 네이티브 바인딩을 못 올림, 통합은 DB 필요), 마이그레이션 적용, `npm run verify`, OpenAPI 재생성(api-client는 손으로 맞춤, `openapi:check`로 확인 필요).
- 주의/롤백: 배포 시 마이그레이션 필요. 되돌리려면 이 커밋 revert 전에 100자 넘는 제목을 잘라야 컬럼을 줄일 수 있다.

## 2026-12-03 | fix(web): 홈에서 링크를 저장하면 최근 추가한 링크에 바로 보이기

- Feature: FEAT-009 AC-13(새로), 화면 HOME-02
- 목적: 저장해도 최근 추가한 링크 줄이 보고 있던 링크에 머물러 새 링크가 바로 보이지 않았다(사용자 요청). 카테고리를 골라 저장하면 미분류 뒤로 밀려 더 늦게 나왔다.
- 변경: `SaveBookmarkForm`·`SaveLinkCard`의 `onSaved`가 저장·복구된 링크 ID(서버 응답)를 넘긴다. `useTriageQueue`에 `show(id)`: 그 링크로 바꾸고(건너뛴 것이면 다시 보이게), 목록에 아직 없으면 들어오는 렌더에서 바꾼다. 홈 PC 저장 카드·모바일 시트가 `show`를 부른다. 문서 FEAT-009·HOME-02.
- 영향: 홈 최근 추가한 링크 줄만. 내 링크의 `onSaved`(카드 접기)는 인자를 쓰지 않아 그대로. API·DB 변경 없음, 비용 영향 없음(추가 요청 없음).
- 검증: apps/web `vitest run` PASS(24파일, 141건, 새 3건. 새 홈 테스트 2건은 수정 전 코드에서 실패 확인) · `tsc --noEmit` PASS · eslint(home·bookmarks) PASS · prettier PASS. 리눅스 VM 사본(Node 22). `npm run verify` 미실행(VM에서 Prisma 엔진 다운로드가 막혀 api 쪽을 못 돌림). 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-01 | feat(web): 홈 즐겨찾기 한 줄 보기·해제와 선명한 노란 별

- Feature: FEAT-015 AC-01·05, 화면 HOME-02
- 목적: 홈 즐겨찾기가 1개일 때 빈 카드 격자를 줄이고, 홈에서 바로 즐겨찾기를 해제하며 별을 더 선명하게 보이게 한다(사용자 요청).
- 변경: 1개면 썸네일·제목·도메인을 가로 한 줄로, 2개 이상은 기존 카드 배열로 보여 준다. 홈 ★은 기존 FavoriteButton을 재사용해 링크 열기와 별도 버튼으로 해제한다. 켜진 ★ 채움 토큰을 #ffd400으로 추가하고 대비되는 윤곽은 유지한다. FEAT-015·HOME-02·DESIGN 문서와 홈 테스트를 갱신했다.
- 영향: 홈 즐겨찾기 배치와 홈·내 링크의 켜진 ★ 색. API·DB 변경 없음. 추가 서버 자산 비용 없음(기존 PATCH·목록 무효화 재사용).
- 검증: `npm run test:related -w @keepio/web -- src/features/bookmarks/ui/FavoriteLinks.tsx src/features/bookmarks/ui/FavoriteButton.tsx` PASS(7파일, 71건), `npm run verify` PASS(8/8, Mac, Node 24.22.2). 브라우저 수동 확인 미실행.
- 주의/롤백: 좁은 화면의 가로 줄·별 색은 실제 브라우저에서 확인 필요. 이 커밋 revert로 되돌릴 수 있다.

## 2026-12-01 | feat(web): 내 링크 빈 상태와 삭제 확인 모달

- Feature: FEAT-002 AC-10·11, FEAT-008 AC-04, 화면 LINK-01·CAT-01
- 목적: 저장한 링크가 없는 화면에서 첫 저장을 안내하고, 링크·카테고리 삭제 실수를 줄인다(사용자 요청).
- 변경: 전체 목록이 비면 안내·[첫 링크 저장하기]를 보여 주고 보기 전환을 숨긴다. 링크 단건·여러 개와 카테고리(링크 0개 포함) 삭제 전에 확인 모달을 띄운다. 링크는 휴지통으로, 카테고리 삭제 시 링크는 미분류로 남는다고 안내한다. 관련 화면·Feature 문서와 웹 테스트를 갱신했다.
- 영향: 웹 화면의 빈 상태와 삭제 흐름만. API·DB·서버 자산 비용 영향 없음.
- 검증: `npm run test:related -w @keepio/web -- src/features/bookmarks/ui/AllLinks.tsx src/features/bookmarks/ui/BookmarkList.tsx src/features/categories/ui/CategoryManage.tsx` PASS(9파일, 83건), `npm run verify` PASS(8/8, Mac, Node 24.22.2). 브라우저 수동 확인 미실행.
- 주의/롤백: 브라우저에서 확인 모달의 포커스·배치를 직접 확인해야 한다. 이 커밋 revert로 되돌릴 수 있다.

## 2026-12-01 | feat: 즐겨찾기(★)·홈 미리보기, ⋯ 메뉴 공유 (FEAT-015)

- Feature: FEAT-015, 화면 LINK-01·HOME-02
- 목적: 자주 여는 링크를 모아 홈에서 바로 열고, 링크를 바로 공유한다(사용자 요청). ★은 메뉴 안이 아니라 한 번에 누른다(사용자 결정).
- 변경: DB `bookmarks.favorited_at` + 부분 인덱스(마이그레이션 20261201010000). API `PATCH { favorite }`, 목록 `favorite=true`, 응답 `favorite`, 카테고리 목록 `favoriteCount`. 웹: 줄·카드 ★ 버튼(낙관적), 칩 줄 맨 앞 "★ 즐겨찾기", 홈 저장 카드 아래 즐겨찾기 썸네일 카드(최대 6), `/links?chip=favorite`, ⋯ 메뉴 공유(모바일 공유 시트 / PC 복사 알림), 토큰 `--favorite`. api-client 재생성. 문서 FEAT-015·LINK-01·HOME-02.
- 영향: 링크 응답에 필드 추가(호환). 목록 줄 오른쪽 버튼이 하나 늘었다. 순서는 저장 순(★한 순서 아님).
- 검증: apps/api 단위 `vitest run` PASS(179) · 통합 `test:integration` 140건 중 139 PASS(새 3건 포함, 1건은 VM 임베디드 Postgres에 `_prisma_migrations`가 없어 실패하는 기존 baseline 검사) · `tsc --noEmit` PASS. apps/web `vitest run` PASS · `tsc --noEmit` · eslint PASS · prettier PASS. 리눅스 VM 사본. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert(열은 남아도 무해). 배포 시 마이그레이션 필요.

## 2026-12-01 | feat(web): 내 링크 저장 카드는 [+ 링크 저장]으로 펼치기, ⌘V로 바로 열기

- Feature: N/A(LINK-01 화면, FEAT-001 저장 흐름)
- 목적: 내 링크는 찾고 정리하는 화면인데 저장 카드가 늘 맨 위를 차지해 목록이 밀렸다. 저장은 필요할 때만 펼친다(사용자 결정).
- 변경: `AllLinks`에 화면 제목 "내 링크" + [+ 링크 저장](펼침 상태 `aria-expanded`). 누르면 저장 카드를 목록 위에 펼치고 링크 칸에 커서, ✕·Esc·저장 성공이면 접고 버튼으로 포커스. 입력칸 밖에서 http(s) 주소를 붙여 넣으면 그 주소로 카드가 열린다. `SaveLinkCard`에 `onClose`·`onSaved`·`autoFocus`·`defaultUrl`, `SaveBookmarkForm`에 `autoFocus`·`defaultUrl`. 화면 제목을 페이지에서 `AllLinks`로 옮김. 문서 LINK-01.
- 영향: 내 링크 화면만. 홈 저장 카드는 그대로(늘 펼침).
- 검증: apps/web `vitest run` PASS(24 파일, 132건, 새 3건) · `tsc --noEmit` · eslint(bookmarks·app) PASS · prettier PASS. 리눅스 VM 사본. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-01 | feat: 링크 저장하면서 카테고리 고르기 (FEAT-008 AC-18)

- Feature: FEAT-008 AC-18(새로), 화면 HOME-02·LINK-01
- 목적: 어디에 넣을지 아는 링크는 저장할 때 카테고리까지 한 번에 끝내게 한다(사용자 결정). 기본은 접혀 있어 붙여 넣고 저장하는 흐름은 그대로.
- 변경: API — `POST /api/bookmarks`에 `categoryId`(선택, uuid). 남의·없는 카테고리는 저장 전에 404, 새 행에만 넣는다(이미 저장된 링크는 바꾸지 않음). OpenAPI 클라이언트 재생성. web — 저장 카드·모바일 시트의 "추가 정보"에 카테고리 칸(제목 → 카테고리 → 태그), `CategoryPicker`에 채운 칸 모양(`variant="filled"`)과 "선택 안 함(미분류)"(`onClear`), 저장하면 비우고 접기, 모바일 [저장]을 폼 맨 아래로. 시안 "링크 저장 — 추가 정보에 카테고리". 문서 FEAT-008·HOME-02·LINK-01.
- 영향: 저장 요청에 선택 필드 하나 추가(기존 호출 그대로). 저장 카드를 열면 카테고리 목록을 한 번 받는다(추가 정보를 펼칠 때만).
- 검증: apps/api 통합 `src/bookmarks` PASS(60, 새 1건) · `tsc --noEmit` PASS. apps/web `vitest run` PASS(23 파일, 129건, 새 1건) · `tsc --noEmit` · eslint(features) PASS. prettier PASS. 리눅스 VM 사본(embedded-postgres). 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert(DB 변경 없음).

## 2026-12-01 | feat(web): 링크 저장 폼 토스 크기 — 56px 칸·버튼, 추가 정보 칸도 같게

- Feature: N/A(UI, #80 후속)
- 목적: #80의 저장 칸(52px)을 토스 앱에서 흔히 쓰는 크기로 맞추고, "추가 정보"의 제목·태그 칸도 같은 모양으로(사용자 요청).
- 변경: 링크 칸·[저장] 56px·둥근 16px·글자 17px. "추가 정보" 제목 칸을 같은 회색 채운 칸으로, 태그는 회색 상자 안에 흰 칩 → 입력칸(`TagInput` `filled`). 칸 위 라벨 14px 회색. 시안(홈 v3·SAVE-01 보드) 같은 크기로.
- 영향: 홈·내 링크 저장 카드, 모바일 [링크 추가] 시트.
- 검증: apps/web `vitest run` PASS(22 파일, 128건) · `tsc --noEmit` · eslint(features) PASS · prettier PASS. 리눅스 VM 사본. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-01 | feat(web): 앱 글꼴 SUIT, 로고 SUIT Bold + 초록 북마크 — 시안과 같게 (ADR-016 갱신)

- Feature: N/A(브랜드, ADR-016 갱신)
- 목적: 화면의 글꼴(시스템 글꼴)과 로고(Young Serif + 레드 북마크)가 디자인 캔버스 시안(전부 SUIT, 로고 SUIT Bold + 초록 북마크)과 완전히 달랐다. 코드를 시안에 맞춘다(사용자 결정).
- 변경: 앱 글꼴을 SUIT 가변(next/font/local, 원본 woff2 + OFL 라이선스 동봉, `--font-suit` → `--font-sans`)으로. `KeepioWordmark`는 그 글꼴의 700과 시안의 북마크 모양·위치로. 자간도 시안 값으로: 화면 제목(내 링크·휴지통) -0.01em, 링크 제목·섹션 제목은 기본(`tracking-tight` 제거). 링크 저장 카드(홈·내 링크·모바일 시트)도 홈 v3 시안 카드 모양으로(흰 면, 제목 "링크 저장" + 초록 안내) 하고, 칸·버튼은 사용자 요청으로 낮추고 토스 느낌으로(회색 채운 칸 52px·둥근 14px·포커스면 초록 테두리, 같은 높이의 둥근 [저장], 토큰 `--save-line`). 위쪽 막대 검색칸도 시안대로(면 `#F2F3F6` 토큰 `--field-muted`, 18px 돋보기, 왼쪽 여백 42px — 모든 로그인 화면 공통). `body` 글꼴을 직접 지정(`@theme inline`의 `--font-sans`가 CSS 변수로 나오지 않아 앱이 Tailwind 기본 글꼴로 보이던 문제도 함께 해결). `--logo-mark` 라이트 `#3F7A2E`·다크 `#B4E1A5`, `--logo-mark-on-tile` `#B4E1A5`. 파비콘·앱 아이콘 3개의 북마크를 초록으로 다시 칠함(같은 모양). 테스트 설정에 next/font/local 가짜 추가. 문서 ADR-016 갱신, 07-BRAND 로고 줄·5장 글꼴.
- 영향: 모든 화면의 글자 모양(줄 길이·줄바꿈이 조금 달라질 수 있다), 로고, 브라우저 탭 아이콘. 첫 로드에 글꼴 파일 약 610KB가 늘어난다(한 번 받으면 캐시). D-09의 "한글 웹폰트 도입"을 이걸로 정했다.
- 검증: apps/web `vitest run` PASS(22 파일, 128건) · `tsc --noEmit` · eslint(shared·app) PASS · `prettier --check`(바뀐 파일) PASS. 리눅스 VM 사본. 아이콘은 바뀐 그림을 눈으로 확인. 브라우저·빌드 미실행 — Mac에서 `npm run dev`로 로고 확인 필요.
- 주의/롤백: 이 커밋 revert. 계정 화면(`AccountHeader`)은 아직 예전 캐릭터 로고를 쓴다(별도 작업).

## 2026-12-01 | feat: 링크 수정 모달 — 썸네일·제목·카테고리·태그 (LINK-03, FEAT-011)

- Feature: FEAT-011(2026-12-01 후속), 화면 LINK-03·LINK-01
- 목적: ⋯ 메뉴 "수정"이 줄 안 제목 입력칸이라 카테고리·태그·이미지까지 담을 수 없었다. 한 모달에서 네 항목을 고치고 [저장] 때 한 번에 반영한다(시안·문서 #75).
- 변경: API — `PATCH /api/bookmarks/:id`에 `tags`(태그 전체 바꾸기) 추가, 제목·카테고리·태그를 한 트랜잭션으로(태그 상한 넘으면 전부 되돌림). OpenAPI 클라이언트 재생성(`UpdateBookmarkDto.tags`). web — `LinkEditModal` 추가(이미지 미리보기 후 [저장] 때 업로드·되돌리기, 제목 글자 수·100자 초과 시 저장 막기, 카테고리 고르기 부품, 태그 칩, 바뀐 게 있으면 닫기 확인, 저장 중 닫기 막기, Tab 가두기, PC만 제목 칸 포커스, 모바일 아래 시트), 주소 `?edit=<id>`(replaceState), "제목 넣기"도 모달로. `TitleEditor`(인라인 수정)·⋯ 메뉴 "이미지 바꾸기" 제거. `TagInput`에 compact 모드와 고유 id. 문서 LINK-03·LINK-01·FEAT-011 갱신(태그는 별도 PUT 대신 PATCH에 합침 — 사용자 결정).
- 영향: 내 링크 수정 흐름. `PATCH` 요청에 선택 필드 추가(기존 호출 그대로). 홈 입구는 아직 없음.
- 검증: apps/api `vitest run --config vitest.int.config.mts` bookmark-edit 7건 PASS(새 3건), 전체 통합 131건 중 130 PASS — 실패 1건은 VM 테스트 DB에 `_prisma_migrations` 기록이 없어서 나는 health 검사(마이그레이션을 SQL로 직접 적용, 코드와 무관). `tsc --noEmit`·eslint(bookmarks) PASS. apps/web `vitest run` PASS(22 파일, 128건) · `tsc --noEmit` · eslint(bookmarks·categories) PASS. `prettier --check`(바뀐 파일) PASS. 리눅스 VM 사본(Prisma 엔진 다운로드 대신 `PRISMA_SCHEMA_ENGINE_BINARY` 지정 generate, embedded-postgres)에서 실행. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert(DB 변경 없음).

## 2026-12-01 | fix(api): 네이버 링크는 모바일 페이지로 제목·썸네일 읽기 (FEAT-010 AC-20)

- Feature: FEAT-010 AC-20(새로), AC-19
- 목적: 네이버 블로그·스마트스토어 등은 PC 페이지에서 제목·썸네일을 못 받는데 `m.` 모바일 페이지는 읽힌다(사용자 확인).
- 변경: `lib/naver-mobile.ts`(네이버 주소 → `m.` 주소), 썸네일 작업이 네이버면 모바일 주소를 먼저 읽고 실패하면 원래 주소로. 짧은 주소가 PC 네이버로 가서 막히면 그 모바일 주소를 한 번 더. og 상대 주소는 실제로 읽은 페이지 기준. FEAT-010 문서 AC-20 추가.
- 영향: 네이버 링크의 미리보기 요청이 최대 1~2번 늘어난다(실패할 때만). 저장 주소·중복 판단·응답 `url`은 그대로.
- 검증: apps/api 단위 `vitest run src/bookmarks` PASS(74), 통합 `src/bookmarks` PASS(56, 새 2건), `tsc --noEmit`·eslint PASS, prettier PASS. 리눅스 VM 사본(embedded-postgres). 실제 네이버 접속은 VM에서 막혀 미실행 — Mac에서 블로그·스마트스토어 링크 저장으로 확인 필요.
- 주의/롤백: 이 커밋 revert. 모바일 주소가 없는 네이버 하위 서비스는 원래 주소로 되돌아가므로 지금보다 나빠지지 않는다.

## 2026-12-01 | docs: 저장 칸 하나로 링크·메모·이미지 (FEAT-014, ADR-020)

- Feature: FEAT-014, 화면 SAVE-01, ADR-020
- 목적: AI 답변 같은 글·캡처 이미지를 링크처럼 모아 카테고리·태그·버킷에 넣고, 나중에 실험실이 가리킬 수 있게 한다(사용자 요청). 저장 칸은 여러 줄 칸 하나로 두고 넣은 것을 보고 종류를 정한다(사용자 결정).
- 변경: ADR-020(승인 2026-12-01: `bookmarks.kind` link·memo·image, 주소 NULL 허용, `body`) 추가. FEAT-014 명세·SAVE-01 화면 문서 추가, features·screens 목록과 06-SCREENS에 등록. OPEN-QUESTIONS D-26(링크 주소 바꾸기, 보류)·D-27(화면 이름, 미정) 추가. FEAT-012 안의 제안 번호 D-19~D-25와 겹치지 않게 D-26부터 썼다.
- 영향: 문서만. 코드·DB 변경 없음. 구현은 다음 단계.
- 검증: `prettier --check`(바뀐 문서) PASS. 테스트·빌드 미실행(문서 전용).
- 주의/롤백: 이 커밋 revert. ADR-020은 DB 구조 결정이라 되돌리려면 메모·이미지 행을 먼저 처리해야 한다(ADR 참고).

## 2026-12-01 | fix(web): 썸네일 없는 링크는 그림 대신 회색 면 + 파비콘

- Feature: FEAT-010 AC-11·15, 화면 LINK-01·HOME-02
- 목적: 썸네일이 없을 때 깔던 그라데이션 그림(버킷 아트 4장)이 목록에 여러 장 나란히 나오면 진짜 썸네일보다 눈에 띄어 질린다(사용자 의견). 바탕은 흰색 그대로 두고 대체만 차분하게 바꾼다.
- 변경: `BookmarkThumb`(내 링크 목록·카드)와 `TriageRow`(홈 최근 추가한 링크)에서 대체 그림을 빼고 회색 면(`bg-muted`) + 파비콘 타일만 그린다. 파비콘도 없으면 회색 면만. `shared/lib/fallback-art.ts` 삭제, 버킷 기본 그림이 쓰던 `pickBySeed`는 `shared/lib/pick-by-seed.ts`로 옮김. `BookmarkThumb`의 쓰이지 않는 `bookmarkId` 속성 제거. FEAT-010 문서 갱신. 시안: 캔버스 "썸네일 없을 때 — 회색 면 + 파비콘".
- 영향: 썸네일 없는 링크의 모양만 바뀐다. 진짜 썸네일·직접 올린 이미지·버킷 표지·API는 그대로.
- 검증: apps/web `vitest run` PASS(22 파일, 125건) · `tsc --noEmit` PASS · eslint(bookmarks·home·shared) PASS · `prettier --check`(바뀐 파일) PASS. 리눅스 VM 사본(`npm install --engine-strict=false`)에서 실행. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert.

## 2026-12-01 | docs: LINK-03 링크 수정 모달 항목·저장 방식 확정 (FEAT-011)

- Feature: FEAT-011, 화면 LINK-03
- 목적: ⋯ 메뉴 "수정"을 모달로 바꾸면서 모달에서 고칠 항목을 썸네일·제목·카테고리·태그로 정하고(사용자 결정 2026-11-30), UX 검토 결과(저장 방식 통일·닫기 확인·안내 줄이기·모바일 포커스)를 문서에 남긴다.
- 변경: `docs/screens/LINK-03-link-edit-modal.md` 다시 씀(버킷·삭제·머리 줄 제외, 네 항목 모두 [저장] 때 반영, 바뀐 게 있으면 바깥 누름 무시·닫기 확인, 이미지 미리보기 후 [저장] 때 올리기, ⋯ 메뉴 수정·삭제만). `docs/features/bookmark-edit-select.md`에 "후속 변경 (2026-12-01)" 추가. 시안(캔버스 LINK-03) 함께 갱신.
- 영향: 문서만. 코드·API 변경 없음. 구현 시 `PUT /api/bookmarks/:id/tags`가 새로 필요하고, 인라인 제목 수정·⋯ 메뉴 "이미지 바꾸기"(즉시 업로드)를 걷어낸다.
- 검증: `prettier --check` (두 문서) PASS. 테스트·빌드 미실행(문서 전용).
- 주의/롤백: 이 커밋 revert. 링크 주소 바꾸기는 보류(OPEN-QUESTIONS 후보), 버킷 칸은 버킷 기능 때.

## 2026-11-27 | feat: 내 링크 카테고리 칩 줄·필터·삭제 (FEAT-008 AC-04·11)

- Feature: FEAT-008 AC-04·11·17(일부), 화면 CAT-01·LINK-01
- 목적: 내 링크를 기존 기획(CAT-01·LINK-01)대로 카테고리별로 걸러 보고, 그 화면에서 카테고리를 만들고 지울 수 있게 한다(사용자 요청).
- 변경: API — `GET /api/bookmarks`에 `categoryId`·`uncategorized` 필터(함께 주면 400, 휴지통에도 적용, 기존 `bookmarks_active_category_idx` 사용), `GET /api/categories`에 `totalCount`·`uncategorizedCount`, `DELETE /api/categories/:id`(204, 링크는 FK SET NULL로 미분류, 없거나 남의 것 404). 마이그레이션 `20261127010000_add_bookmarks_category_id_index`(삭제 시 SET NULL이 표 전체를 훑지 않게). OpenAPI 클라이언트 재생성. web — 칩 줄 `CategoryChips`(전체·미분류·카테고리별 링크 수, + 카테고리, [관리]), 관리 모달 `CategoryManage`(고정·삭제, 링크가 있으면 확인, 0개면 바로), 목록 제목을 고른 칩 이름으로("정리한 링크" → "전체"), 링크 목록 무효화 때 카테고리 목록도 다시 받음(칩의 수). 문서 FEAT-008·CAT-01·LINK-01 갱신.
- 영향: 내 링크 화면, 카테고리 API 응답에 필드 두 개 추가(기존 필드 그대로), `GET /api/bookmarks` 선택 쿼리 추가. 홈·휴지통 동작은 그대로. 비용: 카테고리 목록 요청마다 COUNT 2회(사용자 범위, 인덱스 사용), 인덱스 1개 추가.
- 검증: apps/api `npm run test:integration` PASS(131, 새 6건) · `vitest run` PASS(177) · `tsc --noEmit`·eslint PASS. apps/web `vitest run` PASS(125, 새 10건) · `tsc --noEmit`·eslint PASS. `prettier --check .` PASS. 리눅스 VM, Prisma 엔진 다운로드가 막혀 마이그레이션 SQL은 psql로 적용했다(사용자 Mac에서 `npm run db:migrate` 필요). 웹 빌드는 Google Fonts에 닿지 않아 미실행. 브라우저 확인 미실행.
- 주의/롤백: 이 커밋 revert + `DROP INDEX "bookmarks_category_id_idx"`(migration.sql 주석). 지운 카테고리는 되돌릴 수 없다(링크는 미분류로 남는다). 이름 바꾸기·합치기·별칭·`tag` 필터는 다음 범위.

## 2026-11-27 | fix(web): 홈에서 만든 카테고리가 골라진 채로 남게

- Feature: FEAT-008 AC-13, FEAT-009
- 목적: 홈 최근 추가한 링크에서 카테고리를 만들면 그 카테고리가 골라져 있어야 하는데(사용자 요청) 그렇지 않았다. 원인 두 가지: ① 만들기 콜백이 오류 문구만 돌려줘 화면이 만든 카테고리 ID를 몰랐다 ② 적용 뒤 목록을 다시 받으면 "미분류 먼저" 순서 때문에 그 링크가 뒤로 밀려 다른 링크가 현재 카드가 되고, 줄에 key가 없어 이전 링크의 고른 값이 남았다.
- 변경: `CreateCategoryResult`(`{ ok, categoryId } | { ok: false, message }`)로 만들기 결과에 ID를 담는다(409면 기존 카테고리 ID). `TriageRow`(0개에서 만들기)와 `CategoryPicker`(맨 아래 만들기)가 그 ID를 고른다. `useTriageQueue`는 보고 있는 링크를 건너뛰기·저장 전까지 그 자리에 둔다. 홈 줄에 `key={link.id}`. 내 링크 칩 줄에서 쓸 만들기 전용 `useCreateCategory`를 함께 추가(아직 쓰는 곳 없음).
- 영향: 홈 최근 추가한 링크 줄, 고르기 부품. API 변경 없음.
- 검증: apps/web `npx vitest run` PASS(115 tests, 새 테스트 4개). 새 테스트 3개는 수정을 빼면 실패하는 것을 확인했다. `tsc --noEmit`·eslint PASS — 리눅스 VM. 브라우저 확인은 미실행.
- 주의/롤백: 이 커밋 revert. 보고 있는 링크가 목록에서 사라지면(삭제 등) 남은 것 중 맨 앞으로 넘어간다.

## 2026-11-27 | fix(web): 링크 저장 입력칸·[저장] 높이 52px → 48px

- Feature: FEAT-001 (화면 HOME-02 저장 카드)
- 목적: 링크 저장 칸과 [저장] 버튼만 52px 임의 리터럴이라 07-BRAND 기준(버튼·입력창 48px, 쓰는 칸도 "높이는 48px 그대로")보다 컸다(사용자 지적).
- 변경: `SaveBookmarkForm` 링크 칸 `h-[52px]` → `h-12`, [저장]은 높이 덮어쓰기를 지워 공통 버튼(`h-12`)을 따른다.
- 영향: 홈 저장 카드·모바일 저장 시트의 높이만. 터치 영역 44px 이상 유지. API 변경 없음.
- 검증: `npx vitest run src/features/bookmarks`(apps/web) PASS(25 tests) — 리눅스 VM. 화면 눈으로 확인은 미실행(브라우저 없음).
- 주의/롤백: 이 커밋 revert.

## 2026-11-22 | feat(web): 카테고리 고르기 부품(검색+목록+고정), 목록 줄에 카테고리·태그 칩

- Feature: FEAT-008 AC-13(고르기 부품) / screens LINK-01·HOME-02(분류 줄)
- 목적: 카테고리가 늘어나면 드롭다운으로는 찾기 어렵고, 새로 만들기가 메뉴 안에 숨어 있었다. 검색·고르기·만들기를 한 부품으로 모은다(사용자 결정). 목록 줄에서는 어느 카테고리·태그에 들어 있는지 바로 보이게 한다.
- 변경:
  - `features/categories/ui/CategoryPicker.tsx`(새 부품): 열면 전체 목록이 보이고(안 쳐도 고를 수 있다) 검색칸은 회색 면 알약. 글자를 넣으면 **공백·대소문자를 무시하고** 좁혀진다("모션" → "모션 그래픽"). 맨 아래에만 `새 카테고리 "..." 만들기`이고, **똑같은 이름이 이미 있으면 만들지 않고 그 카테고리를 고른다**. ↑↓·Enter·Esc·바깥 누름, 줄의 핀으로 고정·해제(AC-15). 모바일은 아래에 붙는 시트.
  - `lib/match.ts`(+단위 테스트 2건): 느슨한 찾기와 서버와 같은 기준의 똑같은 이름 판정.
  - `model/useCategories.ts`: `useSetCategoryPinned`(끝나면 목록을 다시 받아 순서를 맞춘다).
  - `TriageRow`: 드롭다운 → 고르기 부품. **고르기 전에 첫 카테고리를 자동으로 고르지 않는다**(실수 저장 방지). 고른 것이 없으면 [저장]을 막는다. 주소 아래 태그 칩 줄 추가.
  - `BookmarkList`: 분류 줄 추가 — 카테고리는 테두리 칩 + 폴더 아이콘, 태그는 회색 `#태그`. **미분류면 카테고리 칩을 그리지 않고**, 둘 다 없으면 줄 자체를 그리지 않는다. 버킷 칩은 버킷 기능과 함께.
  - 아이콘은 기능 경계를 지켜 `features/categories/ui/CatIcons.tsx`로 따로 뒀다(다른 feature 내부 import 금지 규칙).
- 영향: 홈의 카테고리 고르기 조작이 바뀐다(드롭다운 → 검색 가능한 목록). 목록 줄에 칩 한 줄이 늘어난다. API 변경 없음.
- 검증: 작업 환경에서 web vitest 111 PASS(새 5건, 기존 드롭다운 테스트 4건 교체), tsc·eslint·prettier PASS. 화면 눈으로 확인은 사용자 Mac.
- 주의/롤백: revert. 고르기 부품의 모바일 시트는 화면 아래에 붙는 방식이고, 시안의 "아래에서 올라오는 시트" 애니메이션은 넣지 않았다.

## 2026-11-22 | feat(api): 카테고리 정렬·고정, 링크 응답에 카테고리 이름 (FEAT-008 2차)

- Feature: FEAT-008 AC-14·15·16
- 목적: 카테고리를 찾기 쉽게 한다. 정렬 기준을 정하고, 자주 쓰는 것을 고정하고, 목록 줄에 카테고리 이름을 보여 줄 수 있게 한다(사용자 요청).
- 변경:
  - DB: `categories.pinned_at`(NULL = 고정 안 함). 새 마이그레이션 `20261122010000_add_category_pinned_at`(이미 적용된 1차 마이그레이션은 건드리지 않았다).
  - 정렬(AC-14): `lib/sort-categories.ts` — 고정 먼저(고정한 순서) → 첫 글자 종류(한글 → 영문 → 숫자 → 그 밖) → 한국어 이름순. DB collation은 쓰지 않는다(환경마다 결과가 달라진다). 단위 테스트 4건.
  - 고정(AC-15): `PATCH /api/categories/:id { pinned }`. 같은 값을 다시 보내도 성공(멱등), 사용자당 8개 상한(422 `CATEGORY_PIN_LIMIT`), 남의·없는 카테고리는 404. 응답에 `pinned` 추가.
  - 링크 응답(AC-16): `category: { id, name } | null` 추가. 화면이 카테고리 목록을 따로 받지 않아도 줄에 이름을 보여 줄 수 있다. `categoryId`는 당분간 함께 둔다.
  - 통합 테스트 4건 추가(정렬·고정 멱등·8개 상한·이름). 저장 응답 전체 비교 테스트에 `category: null` 추가.
- 영향: 링크 응답에 필드 하나 추가(클라이언트 재생성 필요). 카테고리 목록 순서가 바뀐다(이전에는 이름순만). 기존 데이터는 모두 `pinned_at` NULL이라 순서 외 영향은 없다.
- 검증: 작업 환경에서 prettier PASS. **API 테스트·타입 검사·마이그레이션·클라이언트 재생성은 사용자 Mac에서 실행 필요**(이 환경은 Prisma 엔진을 내려받을 수 없다).
- 주의/롤백: revert + 마이그레이션 되돌리기(`pinned_at` 컬럼 삭제). 고정 8개는 되돌리기 쉬운 값이다.

## 2026-11-22 | docs(screens): 카테고리 칩 줄·관리 모달(CAT-01), 태그 표시 통일

- Feature: FEAT-008 AC-17 추가 (문서·시안만)
- 목적: 카테고리 이름을 바꾸거나 정리할 곳을 정한다(사용자 질문). 목록 줄의 카테고리·태그 표시 규칙도 확정한다.
- 변경:
  - `docs/screens/CAT-01-category-manage.md` 추가: 내 링크 칩 줄(전체·미분류 먼저, 링크 수, `+ 카테고리`, [관리])과 관리 모달(핀·이름·링크 수·이름 바꾸기·합치기·삭제, 고정 묶음 먼저, 바닥에 개수와 고정 한도). **별도 관리 화면(`/categories`)은 만들지 않는다.**
  - 역할 분담: 고정(핀)은 고르기 부품에서도 바로, **이름 바꾸기·합치기·삭제는 관리 모달에서만**(고르다가 잘못 누르는 것을 막는다).
  - 이름 바꾸기가 409(같은 이름)를 받으면 오류로만 보여 주지 않고 **합치기를 권한다**(옮겨지는 링크 수를 적는다). 삭제 확인에는 링크가 미분류가 된다는 것을 적는다. 링크 0개면 확인 없이 삭제.
  - FEAT-008 AC-17로 같은 내용을 수용 기준에 넣었다.
  - 목록 줄 표시: **미분류면 카테고리 칩을 그리지 않는다**(사용자 결정 — 빈 자리나 "+ 카테고리" 점선 칩을 두지 않는다). 태그는 목록형·카드형·모바일에서 같은 모양으로 보여 주고, 홈의 최근 추가한 링크 줄에도 태그 칩을 둔다(홈은 카테고리 고르기가 따로 있어 태그만).
  - `docs/spec/06-SCREENS.md`: CAT-01을 "카테고리 칩 줄·관리(모달)"로, 경로를 내 링크 위 칩 줄 + 모달로, 기획서를 새 화면 문서로. `docs/screens/README.md` 목록에 CAT-01 추가.
  - 시안: 캔버스에 "CAT-01 카테고리 칩 줄·관리 모달" 보드 추가(칩 줄·목록·이름 바꾸기·합치기 권유·삭제 확인). 카드형·모바일·홈 보드에 태그 칩 추가.
- 영향: 문서·시안만. 코드는 다음 단계.
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert. 합치기는 되돌릴 수 없으므로 확인 문구에 링크 수를 반드시 적는다.

## 2026-11-22 | feat(web): 태그는 칩 줄(입력칸이 맨 앞), 라벨 간격 축소, 밑줄 반영 버그 수정

- Feature: FEAT-010(태그 입력) / 07-BRAND §6
- 목적: 밑줄로 바꾼 뒤에도 태그만 사각 상자로 남아 겉돌았다. 상자를 없애고 칩만 나열한다(사용자 요청: "입력창 자체를 칩 형태로", "칩 추가 입력은 항상 1번째 고정").
- 변경:
  - `TagInput`: 테두리 상자 제거, **칩 모양 입력칸을 맨 앞에 고정**하고 추가한 태그가 그 뒤로 붙는다. 입력칸은 높이 32px·알약이고 비어 있으면 점선 `input`, 포커스면 잉크 실선 + 안쪽 1px. 자리표시 "+ 태그". 칩 높이도 32px로 맞춤. 도움 문구에 Backspace 동작 추가.
  - `FormParts`: 라벨↔입력 간격 8px → 6px(짧은 칸 4px). 07-BRAND 원칙 4의 수치도 함께 고침.
  - **버그 수정**: `kp-field`와 `border` 유틸리티를 같이 써서 사각 테두리가 다시 그려졌다(화면에 밑줄이 반영되지 않음). `kp-field`가 `border-width: 0 0 1px`로 한 번에 정하게 하고 className에서 `border`를 뺐다.
  - 07-BRAND §6: "담는 칸 = 상자"를 "태그 = 칩 줄"로 바꾸고 입력칸 고정 위치를 적음. `standards/DESIGN.md` 한 줄도 갱신.
  - 시안: 내 링크 저장 카드·수정 중 줄·수정 모달·비교 보드를 칩 줄(입력칸 맨 앞)과 밑줄로 맞춤.
- 영향: 태그 입력과 폼 간격 모양만. 동작·API 변경 없음. 태그 추가·삭제 규칙(Enter·쉼표·Backspace·중복 무시)은 그대로.
- 검증: 작업 환경에서 web vitest 107 PASS, tsc·eslint·prettier PASS. 화면 눈으로 확인은 사용자 Mac(`/preview/links`·`/login`).
- 주의/롤백: revert. 점선 칩 입력은 비어 있을 때 눌러야 할 곳임이 덜 분명하므로 자리표시 "+ 태그"를 꼭 둔다.

## 2026-11-22 | feat(web): 쓰는 입력칸을 밑줄만으로 (07-BRAND 입력칸 세 가지)

- Feature: FEAT-007·009·011 공통(디자인 기준 변경) / 07-BRAND §6
- 목적: 폼에 1px 사각 테두리가 여럿 겹쳐 무겁게 보인다(사용자 제안). 하는 일로 입력칸 모양을 나눈다.
- 변경:
  - 기준: 07-BRAND §6에 "입력칸 세 가지"를 추가 — **쓰는 칸은 밑줄만**(한 줄 텍스트), **찾는 칸은 회색 면 알약**(검색), **담는 칸은 상자**(칩). 입력창 상태(포커스·오류)는 선 색을 바꾸고 안쪽 1px을 겹쳐 2px처럼 보이게 하며, 쓰는 칸은 아래쪽만(`inset 0 -1px 0`). `docs/standards/DESIGN.md`에도 한 줄 추가.
  - 코드: `globals.css`에 `@utility kp-field`(밑줄·반경 없음·배경 없음·좌우 여백 2px, 포커스·오류 처리) 추가. 적용: `FormParts.TextField`(로그인·가입 등 공용), `SaveBookmarkForm` 링크 주소 칸(아이콘 위치도 왼쪽 끝으로), `TitleEditor` 제목 칸, `TriageRow` 새 카테고리 이름 칸.
  - 그대로 둔 것: 위쪽 검색 막대(회색 면), 태그 칩 상자, 고르기 부품의 검색칸(아직 미구현).
  - 시안: 캔버스에 "입력칸 — 전체 테두리 vs 밑줄" 비교 보드 추가(A·B안, 포커스·오류, 그대로 두는 칸, 적용 범위).
- 영향: 로그인·가입·저장·제목 수정·카테고리 만들기 화면의 입력칸 모양만. 동작·API 변경 없음. 높이(48px)와 포커스 접근성(색 대비 3:1, 오류 문구 `aria-describedby`)은 유지.
- 검증: 작업 환경에서 web vitest 107 PASS, tsc·eslint·prettier PASS. 화면 눈으로 확인은 사용자 Mac에서 필요(`/preview/links`·`/login`).
- 주의/롤백: revert. 밑줄은 비어 있을 때 입력칸임이 덜 분명하므로 자리표시 문구를 꼭 둔다. 다크 모드 밑줄은 `--input`(#6E7383)을 쓴다.

## 2026-11-22 | docs(screens): 수정은 모달(LINK-03), 내 링크 줄에 카테고리·버킷 표시

- Feature: FEAT-011 후속 변경 / FEAT-008 AC-16 (문서·시안만)
- 목적: 내 링크 줄에서 어느 카테고리·버킷에 들어 있는지 보이게 하고, 수정은 줄 안이 좁아 모달로 옮긴다(사용자 요청). 구현 전에 문서로 확정한다.
- 변경:
  - `docs/screens/LINK-03-link-edit-modal.md` 추가: 모달이 링크 상세를 겸한다(별도 `/links/[id]` 화면은 만들지 않음). 주소 `?edit=<링크 id>`, 바깥 누름·Esc·취소로 닫되 저장 중에는 막음, 포커스 이동과 가두기, 구성(썸네일·주소·제목·카테고리·버킷·태그·삭제), 저장은 바뀐 항목만, 오류·저장 중·모바일 시트.
  - `docs/screens/LINK-01-my-links.md`: 분류 줄(카테고리 → 버킷 → 태그, 미분류·버킷 없음이면 안 그림, 버킷 PC 2개·카드와 모바일 1개 + `+N`) 예정 추가, ⋯ 메뉴 "수정"이 모달을 연다고 적음, 태그 편집은 `PUT tags`로 정정.
  - `docs/features/category-tag.md` AC-16: 링크 응답에 `category: { id, name } | null`을 담는다(화면이 카테고리 목록을 따로 받지 않아도 이름이 나온다). `categoryId`는 당분간 함께 둔다.
  - `docs/features/bookmark-edit-select.md` 후속 변경: 수정 모달과 분류 줄. AC-01~04의 동작·서버 계약은 그대로이고 그릇만 바뀐다. 구현 시 `TitleEditor` 인라인 사용과 테스트를 걷어낸다.
  - `docs/spec/06-SCREENS.md`: LINK-03을 "링크 상세·수정(모달)"로, 경로를 `?edit=<id>`로, 상태를 기획으로, 기획서를 새 화면 문서로. `docs/screens/README.md` 목록에 LINK-03 추가.
  - 시안: 캔버스에 "LINK-03 링크 상세·수정 모달" 보드 추가(PC·모바일·오류), 내 링크 보드 3개(목록형·카드형·모바일)에 분류 줄 추가.
- 영향: 문서·시안만. 코드는 다음 단계. 지금 구현된 인라인 제목 수정(FEAT-011 AC-01)은 교체 대상이 된다.
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert. 버킷 칩·추가는 버킷 서버가 없어 그릴 수만 있다.

## 2026-11-22 | docs: 카테고리 고르기 부품·정렬·고정 명세, D-20(카테고리는 링크당 하나 유지)

- Feature: FEAT-008 AC-13 개정 / AC-14·15 추가 (문서·시안만)
- 목적: 구현 전에 정책을 문서로 확정한다(2026-11-22 사용자 결정: UI → 문서 → 구현 순서로 끊어서 진행).
- 변경:
  - AC-13을 고르기 부품으로 개정: 검색칸 + 목록을 한 부품으로(열면 전체가 보이고 안 쳐도 고를 수 있음), 공백·대소문자를 무시하는 느슨한 찾기("모션" → "모션 그래픽"), 맨 아래에만 만들기, ↑↓·Enter·Esc 규칙(똑같은 이름이면 만들지 않고 고름), 카테고리 0개 안내, 모바일 시트.
  - AC-14 정렬: 고정 먼저(고정한 순서) → 한글 → 영문 → 숫자 → 그 밖 → 한국어 이름순. 서버가 정하고 DB collation은 쓰지 않는다.
  - AC-15 고정: `categories.pinned_at`, `PATCH /api/categories/:id { pinned }`(멱등), 사용자당 8개 상한(422 `CATEGORY_PIN_LIMIT`). 자동 추천은 없고 손으로 고정한다.
  - 데이터 계약(API·DB·오류 표)과 테스트 계획 갱신. 비범위에서 "유사 이름 차단"을 "막지 않고 목록에서 보여 준다"로 고침.
  - `docs/screens/HOME-02-home.md`: 1차 구현(드롭다운)과 교체 예정(고르기 부품·정렬·고정)을 나눠 적음. `docs/screens/LINK-01-my-links.md`: 미분류 모아보기와 선택 막대 "카테고리 변경"(같은 고르기 부품) 예정 추가.
  - OPEN-QUESTIONS D-20: 한 링크를 여러 카테고리에 넣지 않고 링크당 0~1개를 유지(ADR-015 유지). 여러 곳에 걸치는 묶음은 버킷, 자유 키워드는 태그가 맡는다.
  - `AGENTS.md`: 새 기능은 UI → 문서 → 구현 순서로 끊어서 한다는 규칙 추가.
  - 시안: 캔버스 "홈 1-B — 상태와 예외" 7번을 새 고르기 방식 6가지 경우로 다시 그림(닫힘·열림·좁힘·0개·20자 초과·모바일 시트).
- 영향: 문서·시안만. 코드는 다음 단계. 1차로 만든 드롭다운 고르기는 AC-13 개정에 따라 교체 대상이 된다.
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert. 고정 8개 상한은 되돌리기 쉬운 값이다.

## 2026-11-22 | feat(web): 홈 최근 추가한 링크는 미분류를 먼저 보여 준다

- Feature: FEAT-009 AC-04 (`docs/features/app-shell-home.md`)
- 목적: 정리할 것이 먼저 나와야 한다(사용자 요청). D-19대로 카테고리를 정한 링크도 목록에 남기되 순서만 바꾼다.
- 변경: `Home`에서 활성 링크를 미분류 먼저로 정렬(같은 묶음 안에서는 서버가 준 최근 저장 순). 테스트 1건 추가. FEAT-009 AC-04·`docs/screens/HOME-02-home.md`에 순서 규칙 적음.
- 영향: 홈 순서만. API·DB 변경 없음.
- 검증: 작업 환경에서 web vitest 홈 31 PASS, prettier PASS.
- 주의/롤백: revert.

## 2026-11-22 | feat: 카테고리 만들기·목록·링크에 적용 (FEAT-008 1차)

- Feature: FEAT-008 (`docs/features/category-tag.md` AC-01·02·07·08·09·12·13)
- 목적: 저장한 링크를 한 서랍에 넣을 수 있게 한다. 홈 "최근 추가한 링크"에서 카테고리를 고르거나 그 자리에서 만들어 바로 적용한다(사용자 요청: 카테고리 만들기 먼저).
- 변경:
  - DB: `categories`(`user_id`+`normalized_name` UNIQUE), `bookmarks.category_id`(FK `ON DELETE SET NULL`), 카테고리별 활성 목록 인덱스. 마이그레이션 `20261122000000_add_categories`. 별칭 테이블은 병합 범위로 미룸.
  - API: `GET /api/categories`(이름순·활성 링크 수), `POST /api/categories`(1~20자, 같은 이름은 409 + 기존 ID, 100개 초과 422, 동시 생성은 UNIQUE가 최종 권위). `PATCH /api/bookmarks/:id`에 `categoryId` 추가(보낸 항목만 고침, 남의·없는 카테고리는 404), 링크 응답에 `categoryId`.
  - 웹: `features/categories`(목록·만들고 적용·적용 훅), `TriageRow` 고르기 맨 아래 "새 카테고리"·0개면 [카테고리 만들기]·입력칸(Enter 저장, Esc 취소, 20자 초과 오류, 저장 중 비활성), `Home`에서 연결. 이미 정한 카테고리는 골라진 채로 보인다(D-19).
  - 회귀 수정: `title`·`categoryId`가 모두 선택이 되며 빈 본문 PATCH가 200이 됐다 → 고칠 항목이 없으면 400(FEAT-011 AC-03 유지). `bookmarks.int.test.ts` 응답 기대값에 `categoryId: null` 추가.
  - 문서: FEAT-008 Status·AC 체크·구현 결과, `docs/screens/HOME-02-home.md` 예정 → 구현.
- 영향: 링크 응답에 필드 하나 추가(클라이언트 재생성 필요). 카테고리를 지우면 링크는 남고 미분류가 된다. 내 링크 화면의 카테고리 칩·목록 필터·이름 변경·삭제·병합·태그 API는 다음 범위.
- 검증: 사용자 Mac에서 `npm run test:integration` 통과(카테고리 11건 포함 121건), `apps/api` typecheck·lint 통과, `openapi:generate` 재생성. 작업 환경에서 web vitest 106 PASS(새 11건: 화면 8 + 홈 연결 3), web tsc·eslint·prettier PASS. 작업 환경은 Prisma 엔진을 못 내려받아 API 테스트·빌드는 Mac에서만 실행.
- 주의/롤백: revert + 마이그레이션 되돌리기(테이블·컬럼 삭제). 이름 중복 판정은 정규화 값(앞뒤 공백·연속 공백·NFC·영문 소문자) 기준이라 "여행"과 "여 행"은 다른 카테고리다.

## 2026-11-22 | docs: D-19 결정 — 홈 "최근 추가한 링크"는 미분류만 걸러내지 않는다

- Feature: FEAT-009 AC-04 / FEAT-008 AC-13 (문서·시안만)
- 목적: 바로 앞 기록에서 미정으로 남긴 D-19를 정한다(사용자 결정). FEAT-008 카테고리 적용 구현 전에 기준을 확정해야 한다.
- 변경: 결정 내용은 "카테고리를 정한 링크도 목록에 남고, 고르기에 그 카테고리가 골라진 채로 보인다. 미분류만 걸러내지 않는다. 목록에서 빼는 일은 건너뛰기가 맡고, 미분류 개수는 D-17 [AI로 한 번에 정리] 버튼이 알려 준다." OPEN-QUESTIONS D-19를 결정으로 바꾸고, FEAT-009 AC-04·FEAT-008 AC-13·`docs/screens/HOME-02-home.md`(`[차이]` → `[구현]`)에 반영. 캔버스 보드 7번 제목을 "7. 최근 추가한 링크 — 카테고리 정하기"로 고치고 설명에 D-19를 적었다.
- 영향: 문서·시안만. 코드·API·DB 변경 없음. FEAT-008 구현에서 홈 목록에 미분류 필터를 넣지 않는다.
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert(시안은 캔버스에서 별도로 되돌린다).

## 2026-11-22 | docs: 홈 "최근 추가한 링크" 기준 정정, 버튼 순서 모순 수정, D-19 추가

- Feature: FEAT-009 AC-04·05·10 / FEAT-008 AC-13 (문서만)
- 목적: 섹션 이름을 "최근 추가한 링크"로 바꾼 뒤에도 문서 여러 곳이 "정리할 링크 = 카테고리 없는 링크"로 남아 있었다. FEAT-008 구현 전에 기준을 맞춘다.
- 변경: FEAT-009 AC-04를 "최근에 저장한 활성 링크"로 고치고 카테고리를 정한 링크를 뺄지는 미정(D-19)으로 표시, AC-05·10 이름 정정, Updated 줄에 화면 정책은 `docs/screens`가 기준임을 명시. FEAT-008 AC-13 이름 정정과 버튼 순서 모순 수정([고르기][건너뛰기][저장] → [카테고리 선택][저장][건너뛰기], 2026-11-21 결정). `docs/screens/HOME-02-home.md`에 `[차이]` 항목 추가. OPEN-QUESTIONS에 D-19 추가.
- 영향: 문서만. 코드·API·DB 변경 없음. D-19가 정해지기 전에는 홈 목록 필터를 구현하지 않는다.
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert. 캔버스 보드 7번 제목("7. 정리할 링크 — 카테고리 정하기")은 아직 옛 이름이다.

## 2026-11-27 | docs: FEAT-012 일정 트래커·FEAT-013 방문 일지 명세, ADR-019 실험실 구조(제안)

- Feature: FEAT-012, FEAT-013
- 목적: 2026-11-24 논의(청약·임장 일정을 노션 대신 Keepio에서 관리)를 구현 전 명세로 고정한다. 기존 #71(초안 5개 커밋)과 docs/labs-scope를 커밋 하나로 합치고, AI 작성자 표시를 뺐다(CI check-ai-attribution 실패 대응).
- 변경: `docs/features/application-tracker.md`(FEAT-012, Draft) 추가 — 맨 앞 "1차 범위" 절(링크 일괄 등록·내 링크/직접 넣기·날짜 미정, 달력/임박순·카테고리·상태 필터, 합격·불합격·포기 시 이후 단계 삭제, 대출 계산 외부 링크, 오늘 일정 팝업, 청약/임장 타입 / 삭제: 이메일 알림·댓글·새 공고 구독 / 보류 목록)과 그 아래 전체 아이디어 AC. `docs/features/visit-journal.md`(FEAT-013, Draft) 추가 — 템플릿(필드 7종·최대 10개·체크리스트·결과 선택지), 월별 목록, 비교표. `docs/decisions/ADR-019-labs-structure.md`(proposed) 추가 — 기본 앱(북마크)과 실험실 분리, MCP·발행 제외, 웹 전용. features README에 FEAT-012·013. 명세 안 열린 질문 번호는 D-21~D-27(D-19·20은 #67 카테고리에서 사용, OPEN-QUESTIONS에는 아직 안 올림).
- 영향: 문서만. 코드·DB 변경 없음.
- 검증: prettier PASS, HISTORY 앞에만 추가 비교 PASS, check-ai-attribution PASS — 리눅스 VM. pre-commit hook은 임시 인덱스 커밋이라 미실행.
- 주의/롤백: 문서 revert로 끝. #67과 HISTORY 맨 위가 겹치면 나중에 머지되는 쪽을 다시 쌓아야 한다.

## 2026-11-22 | test(api): 스마트스토어 표시 제목 기대값을 AC-18에 맞춤

- Feature: FEAT-010 AC-16·18
- 목적: CI 통합 테스트가 AC-18에 명시된 스마트스토어 가게 이름 대신 이전 일반 도메인 규칙을 기대해 실패했다.
- 변경: `bookmark-meta.int.test.ts` 설명과 기대값을 `nvnutra · 스마트스토어`로 정정했다. API 동작은 변경하지 않았다.
- 영향: 테스트만 변경. API·DB 변경 없음.
- 검증: `npm run test:integration -w @keepio/api -- src/bookmarks/bookmark-meta.int.test.ts` PASS(18 tests). `npm run verify` PASS. 초기 샌드박스 실행은 localhost 권한 제한으로 실패했으나, 승인된 로컬 실행에서 통과했다.
- 주의/롤백: 테스트 기대값만 되돌리면 기존 CI 실패가 재발한다. 실제 CI에서 통합 테스트 재실행이 필요하다.

## 2026-11-21 | docs(screens): 화면별 정책 문서 폴더 신설 (HOME-02·LINK-01·LINK-04·BKT-02)

- Feature: N/A (문서 구조)
- 목적: 화면을 보고 기획한 내용을 저장소 md로 읽고 개발할 수 있게 한다(사용자 결정). 지금까지 정책이 캔버스 메모와 artifact 기획서에 흩어져 있었다. 현재 구현된 동작을 최신 기준으로 두고, 확정 시안은 예정으로 적는다.
- 변경: `docs/screens/` 추가 — README(읽고 쓰는 법, 공통 규칙, `[구현]`·`[예정]`·`[차이]` 표기), TEMPLATE, 화면 문서 4개(HOME-02 홈, LINK-01 내 링크, LINK-04 AI로 한 번에 정리, BKT-02 버킷 상세). 코드·테스트에서 읽은 동작은 `[구현]`, 확정 시안·ADR-018·D-17은 `[예정]`, 코드와 시안이 다른 곳은 `[차이]`로 적었다. `06-SCREENS.md`: HOME-02 행 추가(LINK-01에서 홈 분리), LINK-01 이름·경로·FEAT 정리, 기획서 칸을 `docs/screens` 링크로, LINK-04·BKT-02 상태 기획. `AGENTS.md`: 화면 작업 전 해당 화면 문서를 읽는 규칙 한 줄.
- 영향: 문서만. 코드·API·DB 변경 없음. 이전 화면 기획서(artifact)·`02-DESIGN.md`와 다르면 `docs/screens`가 기준이다(내용 일괄 수정은 하지 않음).
- 검증: 미실행(문서 전용 변경, prettier 통과).
- 주의/롤백: revert. `[차이]` 항목(목록 제목 "정리한 링크" vs "전체", 모바일 + 버튼, 검색·정렬)은 아직 결정 전이다.

## 2026-11-21 | feat(web): 링크가 0개면 모두 선택 체크박스·모바일 선택 버튼 숨김

- Feature: FEAT-011 (`docs/features/bookmark-edit-select.md` AC-06 후속 변경)
- 목적: 고를 게 없는데 체크박스가 보이면 눌러도 반응이 없어 고장처럼 보인다. 비활성 대신 그리지 않는다(사용자 결정). 버킷 상세도 같은 규칙을 따른다.
- 변경: `AllLinks` 목록 제목 앞 모두 선택(전엔 비활성)과 모바일 "선택" 버튼을 링크 0개일 때 그리지 않음(선택 모드 중에는 "완료" 유지). 테스트 1건 추가. AC-06 문구 보강.
- 영향: 빈 목록 화면만. API 변경 없음.
- 검증: 미실행(작업 환경에서 vitest 네이티브 바인딩 로드 실패, Mac에서 실행 필요).
- 주의/롤백: revert.

## 2026-11-21 | style(web): 홈 버킷 카드 hover·이름 14px, 최근 추가한 링크 상세 12px

- Feature: FEAT-009 (`docs/features/app-shell-home.md` 후속 변경)
- 목적: 시안(홈 1-B)과 같은 hover 반응과 글자 크기로 맞춘다(사용자 요청).
- 변경: `BucketTiles` 버킷 이름 `text-base` → `text-sm`(14px). `TriageRow` 제목 아래 상세 줄 `text-sm` → `text-xs`(12px), 제목과 4px 간격. `BucketTiles` 썸네일에 hover 시 `-translate-y-0.5`(2px), 0.15초 전환. `prefers-reduced-motion`이면 움직이지 않음. `.gitignore`에 작업 결과물 폴더 `Claude outputs/` 추가.
- 영향: 화면 반응만. 동작·API 변경 없음. 카드는 아직 링크가 아니다(버킷 상세 미구현).
- 검증: 미실행(작업 환경에서 vitest 네이티브 바인딩 로드 실패, Mac에서 실행 필요).
- 주의/롤백: revert.

## 2026-11-21 | style(web): 홈 최근 추가한 링크 줄 제목 14px

- Feature: FEAT-009 (`docs/features/app-shell-home.md` 후속 변경)
- 목적: 섹션 제목(16px)보다 한 단계 작게 해 위계를 분명히 한다(사용자 결정, 2026-11-21 시안).
- 변경: `TriageRow` 링크 제목 `text-base` → `text-sm`(14px).
- 영향: 글자 크기만. 동작·API 변경 없음.
- 검증: 미실행(작업 환경에서 vitest 네이티브 바인딩 로드 실패, Mac에서 실행 필요).
- 주의/롤백: revert.

## 2026-11-21 | style(web): 페이지 제목 18px, 하위 제목 16px로 통일

- Feature: FEAT-009 (`docs/features/app-shell-home.md` 후속 변경)
- 목적: 화면 제목 크기를 시안(2026-11-21)과 같게 통일한다(사용자 결정).
- 변경: 페이지 제목 `text-title`(28px) → `text-lg`(18px): `/links`, `/preview/links`, `/trash`. 하위 제목 `text-xl md:text-[22px]` → `text-base`(16px): `HomeView` 섹션 제목, `AllLinks` 목록 제목. `docs/standards/DESIGN.md`에 규칙 한 줄 추가. 인증 화면은 `text-title` 유지(토큰 값 변경 없음).
- 영향: 글자 크기만. 동작·API 변경 없음.
- 검증: 미실행(작업 환경에서 vitest 네이티브 바인딩 로드 실패, Mac에서 실행 필요).
- 주의/롤백: revert.

## 2026-11-21 | docs(decisions): ADR-018 링크 원본 하나·버킷은 참조·발행은 라이브, D-17 AI 일괄 정리, D-18 발행 스냅샷

- Feature: N/A (버킷 기능 전 결정 기록)
- 목적: 버킷 상세(BKT-02) 시안 작업 중 정한 내용을 저장소에 남긴다. 버킷 모델이 생기기 전에 데이터 구조를 정해 둔다(사용자 결정).
- 변경: `docs/decisions/ADR-018-link-single-source-bucket-reference.md` 추가(원본 하나 + 버킷–링크 연결 테이블, 버킷별 순서는 연결 행, 삭제는 내 링크에서만·버킷은 빼기, 버킷 화면은 저장한 링크에서 고르기만, 공유 페이지는 라이브, 수정 시 안내 문구). `docs/OPEN-QUESTIONS.md`에 D-17(AI로 한 번에 정리: 카테고리만 제안·승인 후 적용·읽지 못한 링크는 사이트 기록 추천/직접 선택, 출시 후 1순위), D-18(발행 스냅샷, 보류) 추가.
- 영향: 문서만. 코드·API·DB 변경 없음.
- 검증: 미실행(문서 전용 변경).
- 주의/롤백: revert. 버킷 Feature 문서 작성 시 ADR-018을 따른다.

## 2026-11-21 | feat(web): 사이드바에서 카테고리 메뉴 제거, 최근 추가한 링크 전체 보기 → 내 링크

- Feature: FEAT-009 (`docs/features/app-shell-home.md` AC-12, 후속 변경)
- 목적: 카테고리별 보기는 내 링크의 카테고리 칩이 맡으므로 사이드바 "카테고리"는 같은 일을 하는 두 번째 입구라 뺀다. 홈에서 최근 링크를 더 보려면 내 링크로 간다(사용자 결정).
- 변경: `AppShell` 주요 메뉴에서 "카테고리"(준비 중) 삭제. `HomeView` 최근 추가한 링크의 "전체 보기"를 `/links` 링크로(버킷·공유용 링크는 준비 중 그대로). 테스트 갱신(카테고리·미분류 메뉴 없음, 전체 보기 주소).
- 영향: 사이드바 메뉴 하나 줄어듦, 홈 전체 보기 하나가 눌린다. API 변경 없음.
- 검증: 클라우드 복사본에서 web vitest 95 PASS, `tsc`·eslint PASS.
- 주의/롤백: revert.

## 2026-11-21 | feat(web): "전체 링크"를 "내 링크"로

- Feature: FEAT-009 (`docs/features/app-shell-home.md` 후속 변경)
- 목적: 이 화면은 저장·카테고리별 보기·수정·여러 개 선택(버킷 추가)까지 해서 "전체 링크"는 하는 일을 좁게 보이게 한다. 사용자 결정으로 "내 링크".
- 변경: `AppShell` 사이드바 메뉴, `/links`·`/preview/links` 화면 제목(`/links`도 보조기기 전용이던 제목을 화면에 보이게, 시안), 관련 주석·테스트 이름. 주소 `/links`와 모바일 탭 "링크"는 그대로.
- 영향: 화면 글자만. 동작·API 변경 없음.
- 검증: 클라우드 복사본에서 web vitest 95 PASS, `tsc`·eslint·prettier PASS.
- 주의/롤백: revert.

## 2026-11-21 | feat(web): 홈 "최근 추가한 링크"와 버튼 순서 [저장] [건너뛰기]

- Feature: FEAT-009 (`docs/features/app-shell-home.md` 후속 변경)
- 목적: "정리할 링크"는 기준이 모호해 이름을 "최근 추가한 링크"로 바꾸고, 시안대로 버튼 순서를 맞춘다(사용자 결정, 2026-11-21 시안).
- 변경: `HomeView` 섹션 이름, `TriageRow` 순서 [카테고리 선택 | + 카테고리 만들기] [저장] [건너뛰기]와 카테고리 0개일 때 저장(준비 중), 실제 홈도 카테고리 0개면 카테고리 만들기 표시(`Home.tsx`), 카드 이름(화면 읽기) "최근 추가한 링크". 테스트 이름·조회 갱신과 순서 테스트 2건 추가.
- 영향: 홈 첫 섹션 이름과 버튼. 동작(한 장씩·건너뛰기)·API 변경 없음. 카테고리 만들기·저장은 FEAT-008 전까지 누를 수 없다.
- 검증: 클라우드 복사본에서 web vitest 95 PASS, `tsc`·eslint·prettier PASS. 화면 확인은 사용자 Mac.
- 주의/롤백: revert.

## 2026-11-21 | feat: 링크 제목 수정과 여러 개 선택 (FEAT-011)

- Feature: FEAT-011 (`docs/features/bookmark-edit-select.md` 신규), FEAT-010 AC-05·06 후속
- 목적: 스마트스토어·쿠팡처럼 제목을 못 받는 링크를 저장한 뒤에 고칠 수 있게 하고, 여러 링크를 한 번에 고르고 지울 수 있게 한다(사용자 결정, 2026-11-21 시안).
- 변경: api `PATCH /api/bookmarks/:id { title }`(공백 정리, 1~100자, 비우면 null, 활성·본인만), 응답 `titleSource`(user·page·site). OpenAPI·api-client 재생성. web: ⋯ 메뉴 수정 → 줄 안 입력칸(Enter 저장·Esc 취소), 사이트 이름으로 보이는 링크에 "제목 넣기", 이미지 바꾸기를 ⋯ 메뉴로(썸네일 누르기는 선택), 썸네일 안 체크박스·모두 선택(중간 상태)·작업 막대(버킷·공유 페이지·카테고리는 준비 중)·여러 개 삭제(기존 DELETE 4개씩, 부분 실패는 고른 채로)·Esc 해제·모바일 "선택" 모드.
- 영향: 전체 링크 목록·카드. 휴지통은 그대로(복구만). 북마크 응답에 필드 추가(추가만). DB 변경 없음. 썸네일 위 "캡처 올리기/이미지 바꾸기" 버튼은 없어지고 메뉴로.
- 검증: 클라우드 복사본에서 api 단위 vitest 169 PASS, api `tsc`·eslint PASS, `nest build`→`openapi-export`→orval 재생성. web vitest 92 PASS(신규 9건), `tsc`·eslint·prettier PASS. api 통합 테스트(`bookmark-edit.int.test.ts` 4건)·`next build`·화면 확인·`openapi:check`는 사용자 Mac.
- 주의/롤백: revert. 모바일 뒤로 가기로 선택 모드 나가기는 아직(완료·Esc만).

## 2026-11-21 | feat(api): 쿠팡 링크 사이트 이름·주소 정리 (FEAT-010 AC-20)

- Feature: FEAT-010 (`docs/features/bookmark-meta.md` AC-20), spec 04 URL 정책
- 목적: 쿠팡도 서버 요청에 상품 페이지 대신 403을 줘 제목·사진을 못 받고, 짧은 주소(`link.coupang.com`)로 저장하면 무슨 링크인지 전혀 알 수 없었다(사용자 Mac에서 302 → 상품 주소 403 확인). 차단은 우회하지 않는다(D-16).
- 변경: `lib/site-name.ts`에 쿠팡 규칙(상품 주소 `쿠팡 상품`, 그 밖 `쿠팡`), `lib/normalize-url.ts`에 쿠팡 상품 주소 정리(`itemId`·`vendorItemId`만, 호스트 `www.coupang.com`). 짧은 주소는 AC-19(마지막 주소 기억)로 `쿠팡 상품`이 된다.
- 영향: 표시 제목과 새로 저장하는 쿠팡 상품 링크의 중복 판단. API·DB 형식 변경 없음. 기존 저장분은 다시 정규화하지 않는다.
- 검증: 클라우드 복사본에서 api 단위 vitest 169 PASS(esbuild 설정, 쿠팡 2건 추가), api `tsc`·eslint PASS.
- 주의/롤백: revert.

## 2026-11-21 | feat(api): 스마트스토어 가게 이름 제목, 짧은 주소의 마지막 주소 기억 (FEAT-010 AC-18·19)

- Feature: FEAT-010 (`docs/features/bookmark-meta.md` AC-18·19)
- 목적: 스마트스토어는 서버 요청을 막아(429) 제목을 못 받는다. 주소에 든 가게 이름이라도 보여 주고, `naver.me` 짧은 주소로 저장해도 같은 이름이 나오게 한다(사용자 결정, `naver.me`는 KeepioBot에 307로 상품 주소를 알려 주는 것을 사용자 Mac에서 확인).
- 변경: `lib/site-name.ts`(스마트스토어·브랜드스토어 가게 이름, 그 밖은 www.·m. 뺀 도메인), 표시 제목 대체를 `siteName(resolvedUrl ?? originalUrl)`로. `LinkPreviewHttpError`에 `finalUrl`, 썸네일 작업이 리다이렉트 마지막 주소를 `bookmarks.resolved_url`에 남김(마이그레이션 `20261121010000_add_bookmark_resolved_url`).
- 영향: 표시 제목(`displayTitle`)만 바뀌고 API 형식은 그대로(`resolved_url`은 응답에 넣지 않음). 열 때 쓰는 주소·중복 판단은 그대로. 기존 링크는 마지막 주소가 없어 원래 주소 기준.
- 검증: 클라우드 복사본에서 api 단위 vitest 167 PASS(esbuild 설정, `site-name.test.ts` 3건 추가), api `tsc`(Prisma 생성물을 손으로 맞춘 상태)·eslint PASS. 통합 테스트(AC-18·19 1건 추가)·`prisma generate`는 사용자 Mac.
- 주의/롤백: revert + `resolved_url` 칸 제거.

## 2026-11-21 | feat(web): 썸네일 이미지 바꾸기, "캡처 올리기"는 마우스를 올릴 때만

- Feature: FEAT-010 (`docs/features/bookmark-meta.md` AC-06, UX)
- 목적: 이미지가 이미 있어도 사용자가 썸네일을 바꿀 수 있게 하고, 목록의 안내 글자가 늘 떠 있어 산만하지 않게 한다(사용자 결정).
- 변경: `BookmarkThumb`이 활성 목록에서 어느 상태든 눌러 이미지를 올리거나 바꾼다(이미지가 있으면 "이미지 바꾸기", 없으면 "캡처 올리기"). 안내 글자는 마우스를 올리거나 키보드로 고를 때만 보이고, 올리는 중·마우스 없는 기기(터치)는 늘 보인다. 서버는 기존 업로드 API 그대로(어느 상태든 교체하고 이전 파일 삭제).
- 영향: 전체 링크 목록·카드의 썸네일. 휴지통은 그대로 바꿀 수 없다. 2026-11-21 시안에서 썸네일 안에 체크박스를 두고 이미지 바꾸기를 ⋯ 메뉴로 옮기기로 해서, 이 썸네일 누르기 동작은 제목 수정·선택 구현 때 메뉴로 옮긴다.
- 검증: 클라우드 복사본에서 web vitest 83 PASS(이미지 바꾸기 버튼 1건 추가), `tsc`·eslint PASS. 화면 확인은 사용자 Mac.
- 주의/롤백: revert.

## 2026-11-21 | feat(api): 추적 값 추가 제거·스마트스토어 주소 정리·사이트 이름 대체 제목 (FEAT-010 AC-16·17)

- Feature: FEAT-010 (`docs/features/bookmark-meta.md` AC-07·16·17), FEAT-001 AC-05, spec 04 URL 정책
- 목적: 스마트스토어 링크가 제목·썸네일 없이 `m.smartstore.naver.com`으로만 보였다. 원인은 스마트스토어가 서버 요청에 429 에러 페이지를 주는 것(사용자 Mac에서 KeepioBot·facebookexternalhit·브라우저 UA 모두 확인)이라 차단은 우회하지 않고(D-16), 같은 상품 중복 묶기와 대체 제목만 다듬는다(사용자 결정).
- 변경: `normalize-url.ts` 추적 값에 `utm_id`·`NaPm`·`gbraid`·`wbraid`·`msclkid` 추가, 스마트스토어 상품 주소는 쿼리 전부 제거 + `m.` 호스트를 PC로. `bookmarks.controller.ts` 표시 제목 대체에서 앞의 `www.`·`m.` 제거. FEAT-001·FEAT-010·spec 04 문서 갱신.
- 영향: 새로 저장하는 링크의 중복 판단(정규화 주소). 기존 저장분은 다시 정규화하지 않는다(개발 데이터뿐이라 마이그레이션 없음) — 같은 상품이 예전 주소로 이미 있으면 한 번은 따로 저장될 수 있다. 표시 제목 대체는 기존 링크에도 바로 반영. API·DB 형식 변경 없음.
- 검증: 클라우드 복사본에서 api 단위 vitest 164 PASS(esbuild 설정, 정규화 3건 추가), api `tsc`·eslint PASS. 통합 테스트(AC-16·17 1건 추가)는 사용자 Mac.
- 주의/롤백: revert.

## 2026-11-21 | feat: 썸네일이 없으면 아트워크 위에 사이트 파비콘 (FEAT-010 AC-15)

- Feature: FEAT-010 (`docs/features/bookmark-meta.md` AC-15)
- 목적: 보여 줄 썸네일이 없는 링크도 어느 사이트인지 알아보게 아트워크 가운데에 파비콘을 올린다(사용자 결정, 대안 B).
- 변경: 파서가 페이지 HTML에서 아이콘 주소를 고르고(`open-graph.ts`), `bookmarks.favicon_url` 칸(마이그레이션 `20261121000000_add_bookmark_favicon_url`)에 저장, 응답 `faviconUrl`(OpenAPI·api-client 갱신). 웹은 `FaviconTile`(faviconUrl → /favicon.ico → 없음)을 목록·카드·정리할 링크의 아트워크 위에.
- 영향: 북마크 응답에 필드 추가(추가만). 서버 요청 수는 그대로(파비콘을 받지 않음), 화면이 원본 사이트에서 아이콘을 불러온다(리퍼러 없음). 외부 파비콘 서비스 없음(D-16). 기존 링크는 `/favicon.ico`부터.
- 검증: 클라우드 복사본에서 api 단위 vitest 161 PASS(esbuild 설정), api `tsc`(Prisma 생성물을 손으로 맞춘 상태)·eslint PASS, web vitest 83 PASS·`tsc`·eslint PASS, prettier PASS. 통합 테스트·`prisma generate`·`openapi:check`는 실행하지 못함(엔진 다운로드 차단) — 사용자 Mac.
- 주의/롤백: revert + `favicon_url` 칸 제거. 마이그레이션 SQL·OpenAPI·api-client는 손으로 썼으므로 Mac에서 재생성 결과와 같은지 확인.

## 2026-11-21 | feat(web): 버킷 기본 썸네일 — 중성 톤 8장 중 하나

- Feature: FEAT-009 (홈 버킷), 07-BRAND §7 버킷 썸네일
- 목적: 기존 아트워크가 밝은 파스텔에 치우쳐 있어, 누구나 무난하게 쓸 중성 톤 8장(너무 어둡지 않게, 사용자 피드백)을 더하고 썸네일을 고르지 않은 버킷에 랜덤으로 보여 준다(사용자 결정).
- 변경: `public/bucket-art`에 8장(1200×750 WebP, 코드로 만든 원본), `bucket-art.ts`에 프리셋 8개·`DEFAULT_BUCKET_ART`·`bucketArtFor`, `BucketTile.art`를 선택으로, `fallback-art.ts`에 `pickBySeed`(기존 해시를 꺼냄). 예시·미리보기 버킷은 고정 그림 대신 기본 규칙. 07-BRAND·`app-shell-home.md` 갱신.
- 영향: 홈 버킷 썸네일(지금은 예시·미리보기만). 링크 썸네일 대체 그림은 그대로. API·데이터 변경 없음.
- 검증: 클라우드 복사본에서 web vitest 81 PASS(17 파일, 기본 그림·같은 ID 같은 그림·예시 3개 서로 다름 추가), `tsc --noEmit`·eslint PASS. 화면 확인은 사용자 Mac.
- 주의/롤백: revert. 이미지 8장 합계 약 0.95MB(장당 83~170KB).

## 2026-11-21 | feat(web): 홈을 확정 시안에 맞춤 — 버킷 카드·전체 보기·모바일 + 버튼

- Feature: FEAT-009 (`docs/features/app-shell-home.md` AC-06·07 갱신, AC-10~12 추가)
- 목적: 2026-11-21 확정한 홈 시안(LINK-01 홈 와이어프레임, 라이트·다크)과 구현을 맞춘다(사용자 요청).
- 변경: 버킷 카드를 썸네일 위 이름 + 아래 그라데이션 + 왼쪽 위 책갈피로(`BucketTiles`, `.kp-bucket-scrim`, 07-BRAND §7 "버킷 카드"에 책갈피 추가), 세 섹션 제목 끝 "전체 보기"(준비 중), "공유한 페이지" → "공유용 링크", 예시 화면(회색 "예시", 카테고리 만들기, 공유용 링크 예시), 정리할 링크 카드 그림자, 공유용 링크 회색 아이콘, 저장 카드 색 번짐 제거·PC 상시 표시, 모바일 + 버튼·시트·첫 안내(`MobileAddLink`), 검색 막대 회색 면.
- 영향: 홈과 `/links` 저장 카드 모양(공통 컴포넌트). `/?save=1`은 모바일에서 시트를 연다. API·데이터 변경 없음. 카테고리 만들기는 FEAT-008 전까지 준비 중.
- 검증: 클라우드 복사본(Node, `--engine-strict=false`)에서 web vitest 79 PASS(17 파일), `tsc --noEmit`·eslint·prettier PASS. `next build`·화면 확인은 실행하지 않음(네이티브 SWC 불가) — 사용자 Mac.
- 주의/롤백: revert. 시트의 클립보드 붙여넣기·저장 토스트·입력창 테두리 전환은 별도 작업.

## 2026-11-21 | docs: 버킷 카드 — 썸네일 위에 이름

- Feature: N/A (디자인 기준, 홈 LINK-01·BKT)
- 목적: 버킷 카드를 썸네일 + 이름으로 단순하게 하고, 아트워크 색이 늘거나 사용자 사진이 들어와도 이름이 읽히게 한다. 라이트·다크 모두 색 번짐은 넣지 않는다(사용자 결정, UI 무채색 유지).
- 변경: `docs/spec/07-BRAND.md` §7 "버킷 카드" 항목 추가(카드 틀 없음, 이름은 썸네일 안 아래쪽에 흰 글자 + 아래 62%만 완만한 검정 그라데이션, 설명 한 줄은 썸네일 아래·예시에서는 생략, 링크 개수·칩 없음, 번짐 없음, 설명 필드는 BKT-02에서), 버킷 썸네일 규칙의 "UI 그라데이션 없음"에 썸네일 안 그라데이션 예외 표시. 시안: 홈 PC·모바일, 1-B, 상태 시트(정리할 링크·버킷·공유용 링크 제목 줄 끝에 "전체 보기"도 맞춤).
- 영향: 문서만. 앱의 버킷 타일(`BucketTiles`)은 아직 이전 모양.
- 검증: `prettier --check`. `check-history.py`는 커밋 hook(사용자 Mac).
- 주의/롤백: revert.

## 2026-11-21 | style(web): 포커스 색을 레드에서 잉크로

- Feature: N/A (디자인 기준, D-09)
- 목적: 입력창 포커스를 테두리 색으로 바꾸기로 하면서(07-BRAND §6) 포커스 레드(`#E8392B`)와 오류 빨강(`#C62828`)이 둘 다 빨강 테두리가 돼, 칸을 누르기만 해도 오류처럼 보였다. "UI는 무채색" 원칙에 맞춰 포커스를 잉크로 바꾼다(사용자 결정).
- 변경: `globals.css` `--focus-ring` 라이트 `#e8392b` → `#20212a`, 다크 `#fb8070` → `#f3f3f7`(`primary`와 같은 값). `07-BRAND.md` 원칙 8·토큰 표(`neutral-800`/`neutral-100`, 대비 16.0/16.7)·레드 사용처·입력창 상태 값 갱신. `accent`(레드)는 그대로.
- 영향: 앱 전체 키보드 포커스 링 색(`focus-ring` 유틸리티를 쓰는 모든 요소). 잉크 주 버튼 둘레의 링은 2px 간격 덕분에 구분된다. 입력창 테두리 방식 전환은 아직(코드 별도 작업).
- 검증: `prettier --check`. 화면 확인·vitest·verify는 커밋 hook·사용자 Mac.
- 주의/롤백: revert 또는 두 값을 원래대로.

## 2026-11-21 | docs: 정리할 링크에서 카테고리 바로 만들기 (FEAT-008 AC-13)

- Feature: FEAT-008
- 목적: 카테고리가 하나도 없으면 홈 "정리할 링크"에서 고를 것이 없어 건너뛰기만 남았다. 그 자리에서 만들고 바로 적용하도록 한다(사용자 결정). 정리할 링크의 [저장] 버튼은 유지(카테고리를 정하는 영역).
- 변경: `docs/features/category-tag.md` AC-13 추가(0개면 "카테고리 만들기", 있으면 고르기 맨 아래 "새 카테고리", 같은 이름은 기존 카테고리 사용, 1~20자 오류 상태), UX 절·테스트 계획 보강. 시안은 홈 와이어프레임 상태 시트 7번.
- 영향: 문서만. 구현은 FEAT-008 승인 후.
- 검증: `prettier --check`. `check-history.py`는 커밋 hook(사용자 Mac).
- 주의/롤백: revert.

## 2026-11-21 | docs: 입력창 포커스·오류는 테두리 색을 바꾸는 규칙

- Feature: N/A (디자인 기준)
- 목적: 입력창에 포커스 링(바깥 2px)이 테두리와 겹쳐 두 줄로 보였다. 포커스·오류 때 기본 테두리 색을 상태 색으로 바꾸도록 기준을 정한다(사용자 결정).
- 변경: `docs/spec/07-BRAND.md` §6에 "입력창 상태"(기본 `input` → 포커스 `focus-ring` · 오류 `destructive`, 2px로 보이게 안쪽 1px 추가, 오류 우선, 오류 문구 필수). `docs/standards/DESIGN.md` 6번에 한 줄 연결. 버튼·링크의 포커스 링 규칙은 그대로.
- 영향: 문서만. 앱 코드(`globals.css`·입력 컴포넌트)는 아직 바깥 포커스 링을 쓰고 있어 반영 작업이 따로 필요하다.
- 검증: `prettier --check` (아래 커밋 hook), `check-history.py` — 커밋 hook(사용자 Mac).
- 주의/롤백: revert.

## 2026-11-21 | docs: 외부 링크 미리보기 API 도입 보류 (D-16)

- Feature: FEAT-010
- 목적: 봇 차단이 강한 사이트(쿠팡 등)는 서버 IP가 데이터센터라 호스팅을 바꿔도 막힌다. 외부 미리보기 API(주거용 프록시)를 검토했으나 막히면 제공하지 않기로 함(사용자 결정).
- 변경: `docs/OPEN-QUESTIONS.md`에 D-16(보류, 재검토 조건·후보) 추가.
- 영향: 문서만. 동작·비용 변화 없음.
- 검증: `prettier --check docs/OPEN-QUESTIONS.md docs/HISTORY.md` PASS(리눅스 VM). `check-history.py`는 커밋 hook(사용자 Mac)에서 실행.
- 주의/롤백: revert.

## 2026-11-21 | fix(api): 링크 미리보기에서 제목·썸네일을 더 자주 가져오기

- Feature: FEAT-010 (AC-12~14)
- 목적: 링크 저장 시 제목·썸네일이 간혹 안 보였다. 원인 조사 결과 (1) `og:title`·`og:image`만 읽어 og 태그가 없는 사이트는 `<title>`이 있어도 도메인·아트워크로 나옴, (2) 3MB를 넘는 페이지는 `<head>`의 태그까지 통째로 버림, (3) 일시적 실패(시간 초과·5xx)도 재시도 없이 바로 failed.
- 변경: `open-graph.ts` 대체 태그(이미지 og → twitter → `link rel=image_src`, 제목 og → twitter → `<title>`, 순위 고정). `safeFetch`에 `overLimit: "truncate"`(상한까지 받은 부분 반환)·결과 `truncated`, 페이지 요청만 사용. `isTransientFetchError`(시간 초과·연결 끊김·EAI_AGAIN·5xx·429) + `BookmarkThumbnailsService`가 페이지·이미지 각각 1초 뒤 1회 재시도(종료 중엔 안 함). FEAT-010 문서 AC-10 상한을 실제 값(3MB)으로 바로잡고 AC-12~14 추가, AI-LOG 1줄.
- 영향: 링크 미리보기 서버 작업만. API·DB 계약 변경 없음. 비용: 일시적 실패 링크에만 외부 요청 최대 1회 추가, 재시도 대기 중 동시 실행 자리 1개를 최대 1초 사용. DB·저장소·로그 양 변화 없음(실패 로그는 기존처럼 1줄).
- 검증: 리눅스 VM 사본(`npm ci --engine-strict=false`)에서 api 단위 테스트 21파일 159 PASS — 이 VM은 SWC 네이티브 모듈이 안 떠서 SWC 대신 esbuild 변환 임시 설정으로 실행. api `tsc --noEmit`·`eslint --max-warnings=0 src/bookmarks`·`prettier --check` PASS. 통합 테스트(`test:integration`, 신규 AC-14 2건 포함)는 미실행(VM에 PostgreSQL 없음) → 사용자 Mac·CI에서 확인.
- 주의/롤백: revert로 원래 동작. `<title>`을 쓰면서 og가 없는 사이트는 사이트 이름 같은 일반 제목이 들어올 수 있다(사용자 제목이 항상 우선). 재시도는 메모리 대기열 안이라 서버 재시작 시 사라지는 점은 그대로.

## 2026-11-20 | feat(api): 링크 미리보기 요청을 브라우저처럼 보내기

- Feature: FEAT-010
- 목적: 쿠팡 링크가 제목·썸네일을 못 가져왔다. 로컬 로그 `LinkPreviewHttpError: http 403` — 봇 이름(`KeepioBot`)을 밝힌 요청을 봇 차단 사이트가 거부. 어떤 사이트가 들어올지 모르니 사이트별 처리 대신 공통으로 차단을 줄인다(사용자 결정).
- 변경: 기본 `LINK_PREVIEW_USER_AGENT`를 크롬 데스크톱 값으로(`config/env.ts`, 환경 변수로 바꿀 수 있음). `safeFetch`에 `purpose`(document·image) — 브라우저가 붙이는 `sec-fetch-*`·`upgrade-insecure-requests` 헤더, `accept-language`를 브라우저 형식(ko-KR 우선)으로. 페이지 `accept`도 브라우저 값. 압축 응답 거부(identity)·SSRF 제한은 그대로. 테스트: env 기본값 갱신, safeFetch 헤더 확인 1개 추가.
- 영향: 링크 미리보기 서버 요청만. 차단이 강한 사이트(쿠팡 등 Akamai)는 여전히 막힐 수 있다 → 막히면 외부 미리보기 서비스(2단계)를 검토.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc는 커밋 hook(사용자 Mac)과 PR CI. 실제 쿠팡 통과 여부는 로컬에서 다시 저장해 확인 필요.
- 주의/롤백: revert 또는 `LINK_PREVIEW_USER_AGENT`를 예전 값으로 지정하면 원래 동작.

## 2026-11-20 | feat: 썸네일을 못 불러오면 링크 페이지의 원본 이미지로 (FEAT-010 AC-11)

- Feature: FEAT-010
- 목적: dev 배포(Render 무료)는 15분 쉬면 디스크가 초기화돼 보관한 썸네일이 사라지고, 서명 주소도 10~20분 뒤 만료돼 화면이 아트워크로 바뀌었다. 원본(유튜브 등)이 살아 있으면 그걸 보여 준다(사용자 제안). 근본 해결(R2)은 보류 중.
- 변경: DB `bookmarks.thumbnail_source_url varchar(2048)` 추가(마이그레이션 `20261120000000_add_bookmark_thumbnail_source_url`). 썸네일 수집이 og:image를 찾으면 이미지 받기 전에 원본 주소를 저장. 응답 `thumbnail.sourceUrl`(직접 올렸으면 null), OpenAPI·api-client 갱신(손으로 반영, Mac에서 `npm run openapi:generate`로 확인). 웹 `shared/lib/thumbnail-sources.ts` — 보관 파일 → 원본 → 아트워크 순서, `BookmarkThumb`(전체 링크 목록·카드)·`TriageRow`(홈 정리할 링크)가 깨질 때마다 다음 후보로. 다른 사이트에 리퍼러를 보내지 않음. 통합 테스트 3곳 기대값 갱신, 웹 테스트 1개 추가. FEAT-010 AC-11.
- 영향: 저장 응답·목록 응답에 필드 추가(추가만). DB 마이그레이션 필요(Render 빌드의 `db:deploy`가 적용). 기존 링크는 원본 주소가 없어 전과 같다.
- 검증: prettier PASS, `tsc --noEmit`(apps/web) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. prisma generate·API 빌드·vitest·통합 테스트는 VM에서 못 돌림(프리즈마 엔진 다운로드 차단·네이티브 바인딩) → 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: 코드 revert 후 컬럼은 남아도 무해(NULL 허용). 원본 이미지는 사용자의 브라우저가 원본 사이트에서 직접 받는다(사이트가 핫링크를 막으면 아트워크).

## 2026-11-19 | feat(web): 사이드바에 MCP 연결 메뉴(준비 중), 전체 링크 화면 제목 숨김, 접힌 사이드바 로고

- Feature: N/A (MCP 연결은 이후 기능)
- 목적: 나중에 만들 MCP 연결(AI 도구에서 내 링크 쓰기)을 메뉴 구조에 미리 보이게 한다(사용자 요청, 목록만).
- 변경: `AppShell.tsx` 주요 메뉴 끝에 "MCP 연결"(soon: 누르면 이동하지 않고 "준비 중"), `NavIcon.tsx`에 플러그 아이콘, `AppShell.test.tsx` 준비 중 메뉴 목록에 추가. 전체 링크 화면의 "전체 링크" 제목은 사이드바 선택 메뉴와 겹쳐 화면에서 숨기고 보조기기용(`sr-only` h1)으로만 둔다(`app/links/page.tsx`, 사용자 요청). 휴지통은 사이드바 메뉴가 아니라 계정 메뉴에서 들어가므로 제목 유지. 사이드바를 접으면 로고 자리에 검은 타일 아이콘이 보이던 것을 바탕 없이 코랄 북마크만 보이게 함(`KeepioIcon`에 `tile` 옵션, 기본은 타일 유지).
- 영향: PC 사이드바, 전체 링크 화면 위쪽. API 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc는 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert로 롤백.

## 2026-11-19 | fix(web): 링크 추가로 연 저장 카드를 전체 링크와 같은 모양으로

- Feature: FEAT-009
- 목적: 사이드바 "링크 추가"(`/?save=1`)로 연 저장 카드는 위에 닫기만 있는 줄이 하나 더 있어 전체 링크의 카드와 달라 보였다(사용자 확인).
- 변경: `SaveLinkCard` — `action`(닫기)을 별도 줄 대신 카드 오른쪽 아래, "추가 정보" 줄 끝에 띄운다. `note`가 있을 때만 안내 줄을 그린다.
- 영향: 화면만 바뀐다. 닫기 동작(홈으로)은 그대로.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc는 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert로 롤백.

## 2026-11-19 | feat(web): 예시 홈 저장 카드와 저장 폼 정리

- Feature: FEAT-009
- 목적: 예시 홈에서 할 일은 첫 링크 저장이다. "예시 숨기기" 버튼보다 바로 저장할 수 있는 입구가 낫다. 홈과 전체 링크의 저장 UI가 달라 하나로 맞춘다(사용자 결정).
- 변경: 전체 링크의 저장 카드(아트워크 + 폼)를 `bookmarks/ui/SaveLinkCard.tsx`로 빼서 홈(`?save=1`·예시 홈)과 전체 링크가 함께 쓴다(`note`·`action` 슬롯). `Home.tsx` — 링크가 0개면 정리할 링크 위에 저장 카드(예시 안내 문구 포함)를 연다. 숨기기 버튼과 `model/useSampleHome.ts` 삭제. 저장 폼 입력칸·저장 버튼 글자를 PC(md 이상)에서 14px로 줄임(모바일은 iOS 확대 방지로 16px 유지). 위쪽 검색칸이 넓은 화면에서 너무 커서 최대 폭 576→448px, 높이 48→40px, 글자 14px로 줄임(`AppShell.tsx`). 저장 폼 정리(사용자 제안): URL·제목·태그 입력칸의 왼쪽 시작점을 한 세로축으로 맞추고(라벨은 입력칸 위), 안내 문구 13px 연회색, URL 입력·저장 버튼 52px, "추가 정보"는 13px 텍스트 + 화살표(반짝이 아이콘 제거), 제목·태그 입력 44px(`TextField`에 `compact`), 폼 안 간격 12px로 통일. 저장 카드 내용의 왼쪽 여백을 160→28px로 당김(그라데이션은 뒤에 그대로). 전체 링크 목록형 제목이 너무 길게 이어져 PC 18px→16px, 최대 폭 672px에서 말줄임(`BookmarkList.tsx`). 예시 정리할 링크 제목 단축. 테스트 갱신(`?save=1` 닫기 테스트는 링크가 있는 상태로).
- 영향: 화면만 바뀐다. 서버·DB 변경 없음. 홈 저장 칸이 "링크 저장" 제목 박스에서 전체 링크와 같은 카드로 바뀐다. 예시 홈에서는 닫기가 없다.
- 검증: prettier PASS, `tsc --noEmit`(apps/web) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest는 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert 한 번이면 된다.

## 2026-11-19 | feat(web): 링크가 없을 때 홈을 예시로 채우기

- Feature: FEAT-009
- 목적: 처음 가입하면 홈이 텅 비어 보였다. 링크가 0개면 예시 정리할 링크 1장과 예시 버킷 3개로 채워 무엇을 하는 앱인지 보이게 한다(LINK-01 `Home-sample-pc` 시안, 사용자 승인).
- 변경: `features/home/lib/sample-data.ts`(예시 데이터, 썸네일은 버킷 아트워크만), `model/useSampleHome.ts`("예시 숨기기" 상태를 localStorage에 기억, 저장소를 못 쓰면 이번 방문만), `Home.tsx` — 모든 페이지를 받았고 링크가 0개이며 숨기지 않았을 때 안내 배너와 예시를 그린다. 테스트 2개 추가.
- 영향: 화면만 바뀐다. 서버·DB 저장 없음. 첫 링크를 저장하면 예시가 사라진다. 시안의 "최근 저장" 예시는 홈에 그 섹션이 생길 때 붙인다.
- 검증: prettier PASS, `tsc --noEmit`(apps/web) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest는 VM에서 네이티브 바인딩이 없어 못 돌림 → 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert 한 번이면 된다. 숨김 플래그 키는 `keepio.hideSampleHome`.

## 2026-11-19 | fix(web): 로그인 후 사이드바에서 기획·디자인 링크가 안 보이던 문제

- Feature: N/A
- 목적: 새 사이드바(#59)에서 개발용 "기획·디자인" 링크를 펼친 넓은 화면(1024px 이상)에만 그려, 접거나 창이 좁으면 사라졌다(사용자 확인, 로컬).
- 변경: `AppShell`의 `sidebarExtra`(아무 내용) 대신 `devLinks`(이름·주소 목록)를 받아 다른 메뉴와 같은 아이콘 + 이름 항목으로 그린다(접힘·좁은 폭은 아이콘만). `app/page.tsx`가 개발 환경일 때 `/preview/design`을 넘긴다.
- 영향: 로그인 후 사이드바(개발·dev 배포만). 배포(운영)에는 링크가 없다. API·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc는 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert로 롤백.

## 2026-11-19 | feat(api): 휴지통에 있는 링크를 다시 저장하면 새로 저장 (ADR-017)

- Feature: FEAT-001 · FEAT-002
- 목적: 삭제한 링크를 다시 넣으면 "삭제한 링크예요. 복구할 수 있어요."로 막혔다. 다시 넣는 사람은 새로 넣기를 기대한다(사용자 결정). 실수 삭제 복구를 위해 휴지통은 유지한다.
- 변경: `bookmarks.service.ts` save — 휴지통에만 있으면 409 대신 그 행을 영구 삭제(`purgeDeletedByUrl`, 태그 연결은 cascade)하고 썸네일 파일을 지운 뒤 새로 저장. 동시 저장·삭제로 충돌 직후 승자가 지워진 경우도 한 번 다시 넣는다. 통합 테스트 2개 갱신. ADR-017, FEAT-001 AC-07, OPEN-QUESTIONS D-01.
- 영향: 저장 API가 `BOOKMARK_DELETED`를 더 주지 않는다. 다시 저장한 링크의 휴지통 행은 복구할 수 없게 된다. DB 스키마 변경 없음. OpenAPI 저장 409 문서와 web 복구 안내 코드는 남아 있다(쓰이지 않음, api-client 재생성 때 정리).
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. 통합 테스트는 커밋 hook(사용자 Mac)과 PR CI.
- 주의/롤백: revert로 동작은 되돌아가지만 이미 영구 삭제된 행은 되돌릴 수 없다.

## 2026-11-19 | feat(web): 비로그인으로 홈에 오면 로그인 화면으로

- Feature: FEAT-006
- 목적: 로그인 전 첫 화면(랜딩)이 기능 위주 최소 화면이라 지금은 보여 줄 이유가 없다. 랜딩 시안이 나오기 전까지 비로그인 방문은 바로 로그인 화면으로 보낸다(사용자 결정). FEAT-006 AC-12(비로그인 홈 = 랜딩)를 임시로 바꾼다.
- 변경: `app/page.tsx` — `AuthSwitch`(랜딩/홈) 대신 `RequireAuth`(확인 중 로딩, 비로그인이면 `/login`으로 replace). `features/landing`은 지우지 않고 남겨 둔다(쓰는 곳 없음).
- 영향: 비로그인 `/` 방문. 로그인 상태는 그대로. 랜딩 아래의 개발용 "기획·디자인 보기" 링크는 사라지고, `/preview/design` 주소로 직접 연다. API·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc는 커밋 hook(사용자 Mac)과 PR CI. RequireAuth 동작은 기존 테스트가 다룬다.
- 주의/롤백: revert로 랜딩 복원. 랜딩 시안을 만들면 FEAT-006 AC-12와 함께 다시 정한다.

## 2026-11-19 | docs: 화면 목록에 전체 링크 디자인과 와이어플로우 연결

- Feature: FEAT-009
- 목적: 화면 목록(06-SCREENS)에 전체 링크 시안 반영 상태와 웹 MVP 와이어플로우를 연결해, 로그인·가입 화면처럼 한 표에서 찾게 한다.
- 변경: LINK-01을 홈·전체 링크(`/`·`/links`), 상태 개발, 기획서에 와이어플로우 C1·C5, Figma 열에 사용자 시안(2026-11-19). LINK-02 경로를 `/trash`로. 화면 목록 위에 와이어플로우 안내 한 줄.
- 영향: 문서만. 코드·API 변경 없음.
- 검증: prettier PASS, `scripts/check-history.py` PASS. 테스트 대상 아님.
- 주의/롤백: revert로 롤백. Figma 주소를 받으면 Figma 열을 링크로 바꾼다.

## 2026-11-19 | style(web): 링크 목록 썸네일을 자르지 않고 다 보이게 (FEAT-010)

- Feature: FEAT-010
- 목적: 썸네일 비율이 제각각(유튜브 16:9, 인스타 1:1·4:5)이라 상자에 맞춰 잘리면 내용을 알아보기 어렵다는 사용자 의견.
- 변경: 불러온 썸네일은 `object-contain`으로 상자 안에 다 보이게 하고, 남는 자리는 같은 이미지를 흐리게 깔아 채운다. 대체 아트·가져오는 중·캡처 올리기 상자는 그대로.
- 영향: `/links`·`/trash` 목록형·카드형 썸네일. 같은 주소를 두 번 그리지만 브라우저 캐시라 추가 요청 없음. API·데이터 변경 없음.
- 검증: 사용자 기기 VM(Node 22, 저장소 사본) bookmarks vitest 15 PASS, eslint·tsc PASS. 개발 서버 `/preview/links`에서 세로·가로 이미지로 바꿔 넣어 잘리지 않는 것을 화면 확인. `npm run verify` 미실행(사용자 Mac에서 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-19 | feat(web): 전체 링크 화면을 사용자 시안에 맞추기 (FEAT-009 후속)

- Feature: FEAT-009, FEAT-010
- 목적: 전체 링크(`/links`)를 사용자 시안(LINK-01, 2026-11-19)에 맞춘다.
- 변경: 저장 카드(색 번짐 `.kp-save-art`, 링크 칸 아이콘, 제목·태그는 "추가 정보 입력하기"로 펼침), "정리한 링크" 목록형/카드형 전환, 줄 끝 ⋯ 메뉴로 삭제, 썸네일 `variant`(row 160×96 / card 16:10), 디자인 미리보기 `/preview/links`. 검색·정렬·태그 필터·버킷 지정·개수는 서버가 생기면 붙인다(사용자 결정).
- 영향: 웹 화면만(`/links`, 홈 저장 칸 폼 모양, `/trash` 목록 모양). 삭제가 ⋯ 메뉴 안으로 한 단계 들어감. API·데이터 변경 없음. 비용 영향 없음.
- 검증: 사용자 기기 VM(Node 22, 저장소 사본에 `npm ci`) web vitest 66 PASS, eslint·tsc(`npm run typecheck`)·`prettier --check .` PASS. `/preview/links`를 PC 1280 라이트·다크·카드형, 모바일 390으로 화면 확인. `npm run verify`·`next build`는 미실행(VM에서 git 저장소 사본 없음·Prisma 엔진 다운로드 차단).
- 주의/롤백: revert로 롤백. 사용자 Mac에서 `npm run verify` 한 번 필요.

## 2026-11-19 | feat(web): 홈·앱 틀을 사용자 시안에 맞추고 썸네일 대체 아트 (FEAT-009 후속)

- Feature: FEAT-009, FEAT-010
- 목적: 사용자 시안(2026-11-19)과 화면을 맞춘다. 썸네일이 없거나 불러오지 못하면 빈 상자 대신 아트워크를 보여 준다.
- 변경: 사이드바 메뉴 재구성(카테고리 추가, 휴지통·설정·화면 모드는 계정 메뉴로), 위쪽 막대(검색·알림·계정), 홍보 카드, 정리할 링크 카드(테두리·카테고리 선택·저장), 버킷 4열 타일, 공유한 페이지 상자, `shared/lib/fallback-art.ts`(ID로 정하는 대체 아트), 링크 목록 썸네일 실패 시 아트 + 캡처 올리기, `--on-art` 토큰. AppShell `account` prop을 하나로, `categories` prop 제거.
- 영향: 웹 화면만(홈·전체 링크·휴지통의 틀). API·데이터 변경 없음. 준비 중 메뉴는 누를 수 없고 화면 읽기에서 "(준비 중)".
- 검증: 클라우드(Node 24.22.1) web vitest 63 PASS, tsc·eslint(--max-warnings=0)·`next build`·prettier PASS. `/preview/home` PC 1440·1100 라이트·다크, 모바일 390 화면 확인. 사용자 Mac `npm run verify` 미실행.
- 주의/롤백: revert로 롤백. 시안의 홍보 카드는 지금 저장 칸 열기로 연결(안내 모달이 생기면 바꾼다).

## 2026-11-19 | fix(web): 링크 저장 폼의 주소 입력칸이 찌그러지던 문제

- Feature: FEAT-010
- 목적: 저장 버튼이 기본 폭 100%라 같은 줄의 링크 주소 입력칸이 몇 픽셀로 줄고 라벨이 두 줄로 꺾였다.
- 변경: `SubmitButton`에 선택 `className`을 추가(기본 동작 그대로)하고, 저장 폼에서는 버튼을 내용 폭으로. 입력칸 쪽은 `min-w-0 flex-1`.
- 영향: `/links` 저장 폼과 홈 저장 패널. 인증 폼 버튼은 그대로(폭 100%).
- 검증: 클라우드(Node 24.22.1) web tsc·eslint PASS, vitest 61 PASS. 사용자 Mac 개발 서버 화면을 Chrome으로 열어 입력칸이 넓어진 것을 확인.
- 주의/롤백: revert로 롤백.

## 2026-11-19 | style(web): 링크 목록 썸네일 크기 키우기 (FEAT-010)

- Feature: FEAT-010
- 목적: 64×48 썸네일은 인스타 게시물 내용을 알아보기 어렵다는 사용자 의견.
- 변경: 목록 썸네일을 4:3 비율 그대로 모바일 96×72, PC(md 이상) 128×96으로. pending·failed(캡처 올리기) 상자도 같은 크기.
- 영향: `/links`·`/trash` 목록 행 높이가 늘어난다. API·데이터 변경 없음.
- 검증: 클라우드(Node 24.22.1) web tsc·eslint PASS, bookmarks 테스트 12 PASS. 사용자 Mac 개발 서버 화면을 Chrome으로 열어 PC 폭에서 커진 것을 확인.
- 주의/롤백: revert로 롤백.

## 2026-11-19 | fix(api): 썸네일 이미지가 404로 안 보이던 문제 (FEAT-010)

- Feature: FEAT-010
- 목적: 썸네일 파일은 저장됐는데 목록에서 보이지 않았다. 기본 보관 폴더 `.storage`처럼 점으로 시작하는 폴더가 경로에 있으면 express의 파일 전송(send)이 숨김 파일로 보고 404를 냈다.
- 변경: 썸네일 응답을 보관 폴더를 root로 한 상대 경로(키)로 보낸다. 통합 테스트의 보관 폴더를 `.storage` 아래로 바꿔 같은 조건을 재현.
- 영향: `GET /api/files/thumbnails/:key`만. 저장된 파일·DB 변경 없음. 이미 저장된 썸네일도 고친 뒤 바로 보인다.
- 검증: 클라우드(Node 24.22.1, PostgreSQL 16)에서 수정 전 FEAT-010 통합 AC-04 테스트가 404로 실패하는 것을 확인 후, 수정 후 api 통합 100 중 99 PASS(실패 1건은 `_prisma_migrations` 없는 환경 문제), 단위 151 PASS, tsc·eslint PASS. 사용자 Mac 수동 확인은 미실행.
- 주의/롤백: revert로 롤백(롤백하면 다시 404). 키는 서명 검증에서 무작위 hex 형식을 확인한 뒤에만 보낸다.

## 2026-11-19 | feat(web): 로고를 keepio 워드마크로 교체 (ADR-016)

- Feature: N/A
- 목적: 캐릭터 심볼이 로고와 마스코트를 함께 맡아 작게 쓰기 어렵고 캐릭터 표현도 묶였다. 로고는 워드마크, 캐릭터는 회사 마스코트로 분리한다(사용자 결정, 시안 Y2).
- 변경: `shared/ui/KeepioWordmark`(Young Serif `keepio`, i 점 레드 북마크, 마침표 없음 / 작은 마크: 잉크 타일 + 북마크) + 테스트 2개(next/font는 vitest.setup에서 목). `globals.css` `--logo-mark`(라이트 #EE5041·다크 #FB8070)·`--logo-tile`·`--logo-mark-on-tile`. 사이드바(펼침 워드마크, 접힘 작은 마크), 모바일 머리, 인증 화면 Lockup, 기획·디자인 페이지 로고 교체. `app/favicon.ico`·`icon.png`·`apple-icon.png` 새로. ADR-016, 07-BRAND 3·4·7장.
- 영향: 로고가 보이는 모든 화면과 브라우저 탭 아이콘. 캐릭터 무대(랜딩·인증·빈 상태)는 그대로. Young Serif 폰트 파일이 로고용으로 추가 로드된다(next/font 자체 호스팅, 외부 요청 없음). API·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·tsc·`next build`는 커밋 hook(사용자 Mac)과 PR CI. 화면은 배포 후 라이트·다크로 확인.
- 주의/롤백: revert로 롤백. 북마크 위치는 글자 크기 비율(em)로 잡아 크기를 바꿔도 따라가지만, 폰트가 늦게 뜨는 순간에는 대체 글꼴 위에 잠깐 어긋날 수 있다.

## 2026-11-19 | fix(api): 썸네일 파일이 404로 나가던 문제

- Feature: FEAT-010
- 목적: 썸네일 파일이 저장돼 있는데도 `/api/files/thumbnails/:key`가 404였다(로컬·배포 모두 엑스박스). 저장 폴더 기본값 `.storage`가 점으로 시작해 Express `sendFile`의 기본 설정(dotfiles: ignore)이 숨김 경로로 보고 거부했다.
- 변경: `bookmark-files.controller.ts` — `sendFile`에 `{ dotfiles: "allow" }`.
- 영향: 썸네일 응답만. key는 서명 검증을 거친 값이라 다른 숨김 파일이 노출되지 않는다. API 형식·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. `apps/api/.storage/thumbnails/`에 파일이 있는데 404인 것을 확인(사용자 로컬). 통합 테스트는 커밋 hook(사용자 Mac)과 PR CI에서.
- 주의/롤백: revert로 롤백. 기존 통합 테스트는 점 없는 임시 폴더를 써서 이 문제를 잡지 못했다. Render Free는 디스크가 재시작 때 지워지므로 그 전에 저장한 썸네일은 이 수정 뒤에도 없을 수 있다.

## 2026-11-19 | chore(web): dev 테스트 배포에서 기획·디자인 보기 열기

- Feature: N/A
- 목적: 기획·디자인 보기(`/preview/design`, `/preview/wireflow`)는 `NODE_ENV`로 막아 Vercel 배포(늘 production)에서는 볼 수 없었다. dev 테스트 배포에서도 보고 싶다(사용자 요청). 운영에서는 계속 숨긴다.
- 변경: `shared/lib/preview.ts` — 배포 빌드라도 `NEXT_PUBLIC_SHOW_DEV_TOOLS=true`면 연다(테스트 3개로 갱신). `/preview/wireflow` 라우트를 `force-static`으로(빌드 때 `docs/design/wireflow.html`을 읽어 정적 파일로, 배포 서버에는 docs/가 없음). `turbo.json` build env에 변수 추가. `docs/SETUP.md` 10장에 한 줄.
- 영향: 값을 넣은 Vercel 프로젝트(dev)에서만 랜딩·사이드바 링크와 `/preview/*`가 보인다. 값이 없는 배포·운영은 지금처럼 404. 로컬 개발은 변화 없음. API·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·`next build`는 커밋 hook(사용자 Mac)과 PR CI, 배포 확인은 merge 후 Vercel에서.
- 주의/롤백: revert하거나 Vercel 값을 지우면 다시 숨겨진다. 이 값은 빌드할 때 들어가므로 바꾸면 Redeploy. wireflow 사본을 고치면 다시 배포해야 반영된다.

## 2026-11-19 | fix(api): 태그 정렬을 DB collation과 무관하게

- Feature: FEAT-010
- 목적: 태그 "이름순"을 DB `ORDER BY`에 맡겨, 로컬 DB에서는 `Landing, 모션`인데 CI PostgreSQL에서는 `모션, Landing`이 되어 AC-01 통합 테스트가 CI에서만 실패했다.
- 변경: `bookmarks.repository.ts` — Prisma `orderBy` 제거, 응답 변환에서 이름의 유니코드 코드 포인트 순(영문·숫자 → 한글)으로 정렬.
- 영향: 북마크 응답의 태그 순서가 모든 환경에서 같아진다. 링크당 태그 수가 적어(상한 있음) 정렬 비용은 무시할 수준. API 형식·데이터 변경 없음.
- 검증: prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. 통합 테스트는 커밋 hook(사용자 Mac)과 PR CI에서 확인.
- 주의/롤백: revert로 롤백. 한글 자모 순 등 사용자 기대 순서가 따로 정해지면 이 비교 함수만 바꾼다.

## 2026-11-18 | feat: 링크 저장 시 제목·태그와 썸네일 (FEAT-010)

- Feature: FEAT-010
- 목적: 인스타그램 링크를 저장해도 주소만 보여 무엇이었는지 알 수 없었다. 저장할 때 넣은 제목·태그와 게시물 썸네일을 함께 남긴다.
- 변경: DB `bookmarks`에 title·page_title·thumbnail_key·thumbnail_status·thumbnail_source, `tags`·`bookmark_tags` 추가(마이그레이션 `20261118000000_add_bookmark_meta`). `POST /api/bookmarks`가 title·tags를 받고 응답·목록에 displayTitle·tags·thumbnail 추가. 저장 뒤 서버가 og:image를 받아 로컬 저장소(STORAGE_DIR)에 보관(SSRF 방어 요청), 실패 시 `PUT /api/bookmarks/:id/thumbnail`로 직접 올리기, 이미지는 서명 주소 `GET /api/files/thumbnails/:key`. 인스타 게시물 주소는 쿼리를 떼고 정규화. web 저장 폼에 제목·태그 입력, 목록에 썸네일·표시 제목·태그·캡처 올리기, pending 동안 3초 폴링.
- 영향: API 응답 필드 추가(기존 필드 그대로). 기존 북마크는 썸네일 없음(failed)으로 보인다. 새 환경 변수 STORAGE_DIR·LINK_PREVIEW_USER_AGENT(선택). 인스타 북마크 정규화가 바뀌어 기존 개발 데이터와 중복 판정이 다를 수 있다.
- 검증: 클라우드(Node 24.22.1, PostgreSQL 16) api 단위 151 PASS, 통합 99 중 98 PASS(실패 1건은 Prisma 엔진 다운로드 차단으로 `_prisma_migrations`가 없는 환경 문제), FEAT-010 통합 12 PASS. web 61 PASS, tsc·eslint·`next build`·`nest build`·`prettier --check .` PASS. `npm run verify`·`openapi:check`는 이 환경에서 미실행(turbo가 Prisma 엔진을 받지 못함) → Mac·CI에서 확인.
- 주의/롤백: revert + 마이그레이션 파일의 롤백 SQL(태그·제목·썸네일 정보 삭제, STORAGE_DIR 파일은 따로 삭제). 마이그레이션 SQL은 손으로 작성 → Mac에서 `db:migrate -- --create-only`로 스키마 차이 없음 확인 필요.

## 2026-11-19 | fix(build): turbo 빌드에 API_PROXY_TARGET 전달

- Feature: N/A
- 목적: Vercel 빌드(`turbo run build`)에서 `API_PROXY_TARGET`이 turbo strict env 모드에 걸려 next.config에 전달되지 않아 프록시(rewrites)가 비어 있었다. 같은 이유로 turbo 캐시 키에도 들어가지 않아, 값을 넣고 다시 배포해도 이전 빌드 결과가 재사용됐다.
- 변경: `turbo.json` build 작업 `env`에 `API_PROXY_TARGET`, `NEXT_PUBLIC_API_BASE_URL` 추가(전달 + 캐시 키).
- 영향: web·api 빌드의 turbo 캐시 키. 로컬·CI는 두 값이 없거나 고정이라 동작 변화 없음.
- 검증: `turbo.json` JSON 파싱 PASS, prettier PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. 배포 확인은 merge 후 Vercel 빌드에서 `/api/health`가 api로 넘어가는지로.
- 주의/롤백: revert로 롤백. 빌드에 쓰는 환경 변수를 새로 늘리면 이 목록에도 추가한다.

## 2026-11-19 | feat(web): 개발용 기획·디자인 보기 페이지 (임시)

- Feature: N/A
- 목적: claude.ai에 흩어진 기획(웹 MVP 와이어플로우)과 화면 시안을 개발 중 한곳에서 본다. 로그인 여부와 관계없이 열리고, dev 배포 전까지만 쓴 뒤 별도 문서 레포로 옮긴다(사용자 결정).
- 변경: `/preview/design` 단독 페이지(`app/preview/design`, 앱 틀과 별개, 왼쪽 목록 + 본문). `features/design-preview`: 목록(기획: 워크플로우 / 디자인: 디자인 전체·브랜드/로고·AUTH-01·AUTH-02). 워크플로우는 `docs/design/wireflow.html`(아티팩트 원본 사본, `.prettierignore` 추가)을 `app/preview/wireflow/route.ts`로 응답해 본문 iframe, claude.ai 시안은 claude.ai가 다른 사이트 안에 띄우는 것을 막아(frame-ancestors) 누르면 새 탭. 진입: 랜딩 아래 링크, 로그인 상태 사이드바 링크(`AppShell.sidebarExtra` 슬롯 추가). 모두 개발 환경에서만, 배포는 링크 없음·경로 404. `docs/standards/DESIGN.md`에 "새 기획·디자인은 같은 작업에서 목록에 추가" 규칙. 테스트: 라우트 2개, 보기 2개.
- 영향: 개발 서버의 랜딩·로그인 사이드바에 링크 하나씩, `/preview/*` 두 경로. 배포 빌드·API·데이터 변경 없음.
- 검증: prettier(바뀐 파일) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. vitest·eslint·tsc·`npm run verify`는 미실행(VM의 node_modules가 Mac용 네이티브 바이너리). 사용자 Mac 커밋 hook과 PR CI에서 확인.
- 주의/롤백: revert로 롤백. 걷어낼 때 `features/design-preview`, `app/preview/design`·`wireflow`, `docs/design`, 랜딩·`page.tsx` 링크, `AppShell.sidebarExtra`, DESIGN.md 규칙을 함께 지운다. 아티팩트를 고치면 wireflow 사본은 다시 복사.

## 2026-11-19 | chore(web): 테스트 배포에서 web 주소로 api를 부르도록 프록시

- Feature: N/A
- 목적: 지인 공유용 테스트 배포(Vercel web + Render api + Neon DB, dev 전용, 사용자 결정)에서 web과 api 도메인이 달라 refresh 쿠키(SameSite=Lax)가 실리지 않고, 소셜 로그인 콜백(`API_ORIGIN/api/auth/oauth/*/callback`)이 web 주소에서 404였다.
- 변경: `apps/web/next.config.ts` — `API_PROXY_TARGET`이 있으면 `/api/:path*`를 api 서버로 rewrites. 없으면(로컬·CI) 그대로. `docs/SETUP.md` 10장 "테스트 배포" — 서비스 조합, 빌드·시작 명령, 환경 변수, 주의사항.
- 영향: 배포 web만(환경 변수를 넣은 경우). 로컬 개발·CI 동작과 API·데이터 변경 없음. 브라우저 → Vercel → Render로 한 단계 늘어 api 응답이 그만큼 느려질 수 있다. 비용: Vercel·Render·Neon 무료 플랜, 프록시 요청은 Vercel 대역폭에 포함.
- 검증: prettier(바뀐 파일) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. `next build`·`npm run verify`는 미실행(VM node_modules가 Mac용). 배포 확인은 merge 후 Vercel 환경 변수 설정·Redeploy에서.
- 주의/롤백: revert하거나 Vercel의 `API_PROXY_TARGET`을 지우면 프록시가 꺼진다. 운영 호스팅을 정하면(D-12) 이 방식을 다시 판단한다.

## 2026-11-19 | ci: Dependabot PR은 HISTORY 검사 건너뛰기

- Feature: N/A
- 목적: Dependabot은 HISTORY를 쓰지 않아 열린 PR 5개가 모두 HISTORY 검사에서 30초 만에 실패하고, 테스트·빌드는 한 번도 돌지 않았다. 매번 사람이 항목을 붙이는 수고를 없앤다(사용자 결정).
- 변경: `ci.yml` HISTORY 보존 검사 단계에 `dependabot/` 브랜치 제외 조건. `docs/standards/HISTORY.md` 6번을 예외 규칙으로(메이저 업데이트는 merge 전 릴리스 노트 확인).
- 영향: Dependabot PR의 CI 판정만. 사람이 올리는 PR은 그대로 검사. Dependabot 의존성 변경은 HISTORY에 남지 않고 Git 로그·PR로만 추적된다.
- 검증: `python3 -c yaml.safe_load`로 `ci.yml` 문법 PASS, prettier(바뀐 파일) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. 실제 CI 동작은 이 PR이 dev에 들어간 뒤 Dependabot PR을 rebase해서 확인해야 한다(미실행).
- 주의/롤백: revert로 롤백.

## 2026-11-19 | chore: PR 올리기는 AI가 묻지 않고 하고, 설치 스크립트 허용 목록 추가

- Feature: N/A
- 목적: 작업마다 브랜치·커밋·push·PR 생성 승인을 묻는 것이 번거롭다(사용자 결정). PR 흐름과 CI 게이트는 그대로 두고 손작업만 AI가 맡는다. 또 npm이 install script를 `allowScripts` 허용 목록으로 관리하기 시작했고 npm 12부터 목록에 없는 스크립트를 막으므로, 지금 쓰는 패키지를 미리 허용한다.
- 변경: `AGENTS.md`·`BRANCHING.md` — 지시받은 작업은 브랜치 생성~PR 생성까지 AI가 묻지 않고 진행, merge는 사용자, `stg`·`prod` PR은 지시 시에만. `package.json`에 `allowScripts`(@prisma/engines, prisma, @swc/core, argon2, esbuild, fsevents, unrs-resolver, @scarf/scarf, 버전 고정) 추가. `package-lock.json`은 npm이 `@types/react-dom`을 `devOptional`로 바꾼 한 줄.
- 영향: 작업 절차와 설치. hook·CI·앱 코드 변경 없음. 버전 고정이라 해당 패키지를 올리면 `npm install-scripts approve <pkg>`를 다시 해야 한다.
- 검증: `npx prettier --check`(바뀐 파일) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM(Node 22). 사용자 Mac에서 `npm install`·`npm install-scripts approve --all` 정상 완료. `npm run verify`는 미실행(VM Node 22가 engines 조건 미달, 문서·설정만 변경).
- 주의/롤백: revert로 롤백. `@scarf/scarf`는 설치 통계 전송용이라 막으려면 `npm install-scripts deny @scarf/scarf`.

## 2026-11-17 | chore(web): Next.js와 eslint-config-next를 16.4.5로

- Feature: N/A
- 목적: 개발 서버가 Next.js 16.4.3을 알려진 보안 취약점 대상으로 경고한다. dependabot PR #45(next만 올림)는 `next`가 앱 폴더로 내려가 루트의 `eslint-config-next` 16.4.3이 `next`를 못 찾아 lint가 깨진다.
- 변경: `apps/web`의 `next`와 `eslint-config-next`를 함께 16.4.5로(정확한 버전 고정 유지), `package-lock.json` 갱신. 코드 변경 없음.
- 영향: web 빌드·개발 서버·lint. api는 영향 없음.
- 검증: 클라우드(Node 24.22.1)에서 `npm ci` 후 web eslint(--max-warnings=0) PASS, tsc PASS, vitest 57 PASS, `next build` PASS. #45 lockfile만으로는 eslint가 `next/dist/compiled/babel/eslint-parser`를 못 찾아 실패하는 것을 먼저 확인. `npm run verify`(전체)는 미실행.
- 주의/롤백: revert로 롤백. 이 PR이 머지되면 dependabot #44·#45는 닫는다.

## 2026-11-17 | docs: 개발 시작 순서와 DB 꺼짐 문제 해결 안내

- Feature: N/A
- 목적: 새 Mac에서 Docker(OrbStack)가 없어 DB가 꺼진 채 구글 로그인을 하자 api가 `INTERNAL_ERROR`를 냈다. 매번 DB를 켜는 순서와 증상별 해결을 한곳에 남긴다.
- 변경: SETUP 3-3 OrbStack 실행 명령을 `open /Applications/OrbStack.app`으로(`open -a`가 앱을 못 찾는 경우), 4장에 "개발 시작 순서", 9장에 P1001·소셜 로그인 INTERNAL_ERROR·`docker: command not found` 행 추가.
- 영향: 문서만.
- 검증: prettier(SETUP·HISTORY) PASS, `python3 scripts/check-history.py` PASS — 리눅스 VM. 명령 순서는 사용자 Mac에서 실행 중.
- 주의/롤백: revert로 롤백.

## 2026-11-17 | fix(web): 개발 표시 배지가 사이드바 테마 버튼을 가리지 않게

- Feature: FEAT-009
- 목적: 개발 서버에서 Next 개발 표시 배지(왼쪽 아래)가 사이드바 맨 아래의 라이트·다크 전환 버튼과 접기 버튼을 덮어, 홈에서 테마 전환이 안 되는 것처럼 보였다.
- 변경: `apps/web/next.config.ts`에 `devIndicators: { position: "bottom-right" }`. 앱 코드 변경 없음.
- 영향: 개발 서버 화면만. 배포 빌드에는 배지가 없어 영향 없음.
- 검증: 클라우드 개발 서버(Node 24.22.1, Next 16.4.3) `/preview/home` 1440px에서 버튼이 보이고 눌러 `data-theme`이 light → dark로 바뀌는 것을 Playwright로 확인. `python3 scripts/check-history.py` PASS. `npm run verify`는 미실행(설정 한 줄).
- 주의/롤백: revert로 롤백. 모바일 폭에서는 배지가 오른쪽 아래 하단 탭과 겹칠 수 있음(개발 전용).

## 2026-11-16 | feat(web): 앱 틀(사이드바·하단 탭)과 홈 화면 디자인 (FEAT-009)

- Feature: FEAT-009
- 목적: 로그인 뒤 화면을 와이어(E1·E3)대로 바꿔 정리 → 버킷 → 공유 구조를 보이게 한다. 서버가 없는 부분은 가짜 데이터 없이 숨기고, 디자인은 개발 전용 미리보기로 확인한다(사용자 결정).
- 변경: `features/app-shell`(사이드바 접기·펴기, 하단 탭, 모바일 머리, 준비 중 메뉴), `features/home`(검색 자리, 정리할 링크 한 줄 카드·건너뛰기, 버킷 아트워크 타일, 공유한 페이지 목록, 미리보기 샘플), `auth` AccountMenu, `shared/ui/KeepioMark`(BrandArt에서 이동), `shared/lib/preview`, 라우트 `/`·`/links`·`/trash`·`/preview/home`, `globals.css` 그림자·칩 얼굴 배경 토큰, `public/bucket-art` 임시 이미지 4장. 문서: FEAT-009, features 목록.
- 영향: 로그인 후 첫 화면. 저장·목록·삭제·복구 기능은 `/links`·`/trash`로 옮겼을 뿐 그대로. API·데이터 변경 없음.
- 검증: 클라우드(Node 24.22.1) — prettier·eslint(--max-warnings=0)·tsc PASS, vitest 57 PASS(AppShell 3·Home 6·preview 2 추가), `next build` PASS, 배포 빌드에서 `/preview/home` 404 확인, 개발 서버 미리보기를 PC·다크·접힘·모바일로 화면 확인. Mac `npm run verify`는 커밋 전 사용자 실행.
- 주의/롤백: revert로 롤백. 버킷 이미지는 원본(1000px 이상 WebP)이 오면 같은 이름으로 교체.

## 2026-11-16 | docs: 카테고리는 링크당 하나로 (ADR-015, FEAT-008 명세)와 캐릭터 규칙

- Feature: FEAT-008
- 목적: 카테고리의 목적은 "쉽게 찾기"이므로 링크가 늘 한 곳에만 있게 한다(사용자 결정). 구현 전에 확정 문서의 N:M을 바꾸고 삭제·병합 규칙을 남긴다.
- 변경: ADR-015 추가(카테고리 0~1개, 영구 삭제 → 미분류, 병합 시 별칭). FEAT-008 명세(Draft, AC-01~12). PRD 도메인 표·AI 정책 4번·"카테고리·태그·버킷 정책" 섹션, PRODUCT Confirmed, OPEN-QUESTIONS D-02·D-03 결정과 D-15(소유 주체) 추가, spec 04 모델·제약·API, spec 02 단일 선택, spec 06 CAT-01·LINK-01 상태와 기획서 링크. spec 07 캐릭터 규칙(말 없음, 홈 사용 범위, 4컷 모션 PC 전용, 리빌 푸터는 움직임만 참고), 버킷 썸네일은 사진 기반 추상 아트워크(캐릭터 없음)와 6장 그림자 카드는 화면당 하나.
- 영향: 문서만. dev의 #38(ADR-014 레퍼런스 라이브러리)과 번호가 겹쳐 ADR-015·D-15로 바꾸고, #38이 바꾼 PRD 도메인 표·04 표에 카테고리 0~1개를 다시 반영했다. 카테고리 기능은 미구현이라 데이터 영향 없음.
- 검증: `npx prettier --check docs` PASS, `scripts/check-history.py` PASS — 리눅스 VM(Node 22). `npm run verify`는 미실행(문서만 변경).
- 주의/롤백: revert로 롤백. N:M으로 되돌릴 때의 마이그레이션은 ADR-015에 기록.

## 2026-11-16 | feat(web): 인증 화면 디자인 v3·v4와 라이트·다크 전환 버튼 (FEAT-007)

- Feature: FEAT-007
- 목적: 사용자 디자인 리뷰(AUTH v2→v3 라이트, v4 다크)를 반영해 첫 화면의 캐릭터 배치·배경을 다듬고, 라이트와 다크가 같은 브랜드로 보이게 한다. 비교를 위해 테마 전환 버튼을 둔다.
- 변경: `BrandArt` 무대 배치(PC 7개·모바일 3개/2개, 크게 잘리는 캐릭터 하나), 다크 유리알 캐릭터 제거(같은 평면 에셋), `StageWash` 비대칭 색 번짐(`globals.css` `kp-wash-*`, `--wash-*`·`--border-subtle`·`--text-headline` 토큰, 다크 기본 색 조정, 미사용 `bg-stage` 삭제), `AuthStage` 모바일 왼쪽 정렬·로고 표시, 로그인 안내 위치, 동의 영역 표시·터치 영역, Google 버튼 라이트 Neutral 테마, `ThemeToggle`·`shared/lib/theme`(dark 변형을 `html[data-theme]` 우선으로), 레이아웃 head에 테마 부트 스크립트. 문서: 07-BRAND 7.1, FEAT-007 후속 변경.
- 영향: 인증 화면 전부(로그인·가입·인증·비밀번호·콜백)와 다크 토큰을 쓰는 화면(배경·표면·글자 색 소폭 변화). API·데이터 변경 없음.
- 검증: 클라우드(Node 24.22.1) — `prettier --check`·`eslint --max-warnings=0`·`tsc --noEmit` PASS, `vitest run` 46 PASS(ThemeToggle 2 추가), `next build` PASS, Playwright로 PC 3크기·모바일 390에서 라이트·다크 무스크롤 확인, 라이트 화면 v3와 픽셀 동일 확인. Mac `npm run verify`는 커밋 전 사용자 실행.
- 주의/롤백: revert로 롤백. 다크용 `*-symbol-dark.svg`는 더 이상 쓰지 않음(파일은 남김).

## 2026-11-15 | docs: 제품 방향을 레퍼런스 라이브러리로, 이미지·AI 요약·MCP를 1차 범위에 (ADR-014)

- Feature: N/A
- 목적: 단순 북마크는 차별점이 약하다는 사용자 판단에 따라 "AI가 꺼내 쓸 수 있는 내 레퍼런스 라이브러리"로 방향을 정하고, 승인된 결정 1~8을 spec에 반영한다.
- 변경: ADR-014 추가(방향·타깃·기능 판단 기준·항목 구조·이미지 분류·MCP·발행 이미지 공개·워크스페이스 소유·AI 요약·유튜브·인스타 정책). spec 01(목표·판단 기준·도메인·범위·AI 정책·비기능·제외), spec 04(workspaces·bookmark_images·api_tokens, bookmarks/buckets 필드, 제약, 예정 API), spec 05(1·2차 범위표·주차별 목표·Phase 3~5·핵심 테스트) 갱신. ADR-013 상태에 일부 대체 표시. OPEN-QUESTIONS D-05 부분 결정, D-13·D-14 추가.
- 영향: 문서만. 코드·DB 변경 없음. 1차 범위가 늘어 12월 일정 부담이 커짐(이미지 업로드·요약·MCP). 실제 스키마·API·MCP 도구는 각 Feature 문서에서 확정한다.
- 검증: `prettier --check` (변경 문서 7개) PASS, `python3 scripts/check-history.py` PASS, pre-commit hook 통과 — 리눅스 VM(Node 22). `npm run verify` 미실행(문서만 변경, VM에서 Mac node_modules 실행 불가).
- 주의/롤백: revert로 롤백. 워크스페이스 소유 구조는 데이터가 쌓인 뒤 되돌리기 어려우므로 구현 전 Feature 문서에서 마이그레이션 계획을 확정한다.

## 2026-11-14 | docs: 완료 보고 형식·디버깅 순서·검토한 대안 칸 추가

- Feature: N/A
- 목적: 외부 워크플로(Superpowers)를 검토해 Keepio 규칙에 빠진 부분만 보완한다. 검증 환경 누락(VM/Mac 차이)과 증상 위주 수정을 막고, 이미 쓰는 "선택지+추천+근거" 방식을 문서 규칙으로 고정한다.
- 변경: `docs/standards/QUALITY.md`에 Done report(명령·환경·결과, 미실행은 사유 기재)와 Debugging(재현→가설→검증→수정→회귀 테스트, 3회 실패 시 중단·보고) 섹션 추가. `docs/features/FEATURE-TEMPLATE.md`에 "검토한 대안" 섹션 추가.
- 영향: 문서만. 기존 FEAT 문서는 소급 수정하지 않고 새 기능부터 적용.
- 검증: `npx prettier --check` (변경 문서 3개) PASS, `scripts/check-history.py` PASS — 리눅스 VM(Node 22). `npm run verify`는 미실행(문서만 변경, VM에서 Mac node_modules 실행 불가).
- 주의/롤백: revert로 롤백.

## 2026-11-14 | fix(web): PC 회원가입 화면도 스크롤 없이 한 화면에 (FEAT-007)

- Feature: FEAT-007
- 목적: PC 노트북 높이(720~768px)에서 회원가입 화면에 스크롤이 생겨 한눈에 보이지 않는 문제(사용자 요청).
- 변경: `AuthStage` 폼 화면(compact)의 PC 위아래 여백·카드 안 간격 축소, 회원가입 폼 간격 `md:gap-3`, 동의 체크 행 PC 높이 36px(모바일은 44px 유지).
- 영향: PC의 회원가입·이메일 로그인·찾기·재설정 화면 간격. 모바일 변화 없음.
- 검증: 작업 컨테이너(Node 24.22.1)에서 web `eslint` 0건·`tsc` PASS·`vitest` 44 PASS, Playwright로 `/signup`·`/login`·`/login?method=email` 문서 높이 = 화면 높이 확인(1280×800·1366×768·1440×720, 모바일 390×844). `npm run verify` 미실행(Mac 확인 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | feat(web): FEAT-007 인증 화면 디자인 적용 — 시작·이메일 회원가입·인증 결과

- Feature: FEAT-007
- 목적: 확정 시안(캐릭터 무대 B안)대로 로그인·가입 화면을 다시 그린다. 화면만, 서버 변경 없음.
- 변경: 07-BRAND 역할 토큰(라이트·다크)을 `globals.css`에 반영(D-09 부분 확정), 공용 입력·버튼 모양 변경, 시작 화면(소셜 + 이메일 접기·펼치기 `?method=email` + 최근 사용 배지 + 회원가입 링크), 이메일 회원가입(필수 동의 3개·발송 안내·재발송 60초), 인증 완료 축하 모션, 찾기·재설정·콜백 화면 레이아웃, 소셜 문구 "카카오 로그인"·"Google 로그인", 카카오는 키 발급 전에도 버튼 표시(누르면 준비 중 안내), PC 이메일 모드는 제목을 한 줄로 줄여 스크롤 없음. FEAT-007 명세 추가, 화면 목록·D-09·DESIGN 토큰 현황 갱신.
- 영향: `/login`·`/signup`·`/verify-email`·`/forgot-password`·`/reset-password`·`/auth/callback`. `/signup`에서 소셜 버튼 제거(시작 화면으로 일원화). 공용 입력·버튼과 토큰 변경으로 홈·북마크 화면 모양도 바뀜. API·DB 변경 없음. 브라우저 저장소에 로그인 방법 이름만 저장.
- 검증: 작업 컨테이너(Node 24.22.1, 저장소 사본 `npm ci`)에서 web `eslint` 0건, `tsc` PASS, `vitest` 44 PASS(카카오 준비 중 안내 포함), `next build` PASS, `npm run format:check` PASS, Playwright 캡처로 시안 비교. `npm run verify` 전체는 미실행(Mac 로컬 확인 필요). 커밋 전 hook은 실행하지 않음(`--no-verify`, 사용자 요청: 작업 VM이 Mac용 node_modules로 `test:related`를 실행할 수 없음). hook의 포맷 검사·HISTORY 검사는 직접 실행해 PASS, 관련 테스트는 위 전체 테스트로 대신함.
- 주의/롤백: revert로 롤백. 동의 기록·카카오 공식 에셋·약관 페이지는 후속 작업.

## 2026-11-13 | docs: 축하 순간 캐릭터 모션 규칙 (spec 07)

- Feature: N/A
- 목적: 인증 완료 화면에 캐릭터 모션을 넣자는 사용자 제안을 규칙으로 남겨 다른 축하 순간에도 같은 움직임을 쓴다.
- 변경: 07-BRAND 8장에 축하 모션(순차 등장·문구 올라옴·주기적 점프, 감소 모션 시 정지) 추가.
- 영향: 문서만.
- 검증: `npm run format:check` PASS. 모션은 시안 밖에서 시간대별 렌더로 확인.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 로그인·가입 첫 화면 통합 반영 (화면 목록)

- Feature: N/A
- 목적: 소셜 버튼이 로그인·가입을 겸하므로 첫 화면을 하나로 합친 결정(AUTH-02 기획서 결정 8, 사용자 제안)을 화면 목록에 반영한다.
- 변경: `docs/spec/06-SCREENS.md` AUTH-01 이름 "시작(로그인·가입 공용)", AUTH-02 이름 "이메일 회원가입"·상태 `디자인`.
- 영향: 문서만. 웹 `/signup` 화면은 구현 시 이메일 가입 폼만 남기고 소셜 버튼은 `/login`으로 일원화한다(후속 기능 작업).
- 검증: `npm run format:check` PASS.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 화면 목록에 AUTH-02 기획서 연결, AUTH-01 상태를 디자인으로

- Feature: N/A
- 목적: 가입 화면 기획서 작성과 로그인 시안(B안) 확정을 화면 목록에 반영한다.
- 변경: `docs/spec/06-SCREENS.md` AUTH-02 상태 `기획`·기획서 링크, AUTH-01 상태 `디자인`.
- 영향: 문서만.
- 검증: `npm run format:check` PASS.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 모바일 여백 24px과 대표 캐릭터 눈 움직임 규칙 (spec 07)

- Feature: N/A
- 목적: 모바일 로그인 버튼 영역이 꽉 차 보인다는 피드백과, 대표 캐릭터 눈을 움직이고 싶다는 요청 반영.
- 변경: 07-BRAND 6장에 모바일 화면 여백(좌우 24·위 72), 7장에 눈 움직임 규칙(인라인 SVG + CSS, GIF 미사용, 감소 모션 시 정지).
- 영향: 문서만. 시안(AUTH-01 v0.4)에 같은 값과 모바일 이메일 폼 접기(점진적 공개)를 반영.
- 검증: `npm run format:check` PASS. 눈 애니메이션은 시안 밖에서 렌더해 확인.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 모바일 첫 화면은 패밀리 심볼 하나로 (spec 07)

- Feature: N/A
- 목적: 모바일에서 흩어진 캐릭터가 좁은 화면을 산만하고 피로하게 만든다는 사용자 피드백 반영.
- 변경: 07-BRAND 7.1 모바일 규칙을 "패밀리 심볼 하나를 문구 위 가운데에"로 변경(다크는 유리알 심볼 3개를 같은 배치로).
- 영향: 문서만.
- 검증: `npm run format:check` PASS. 다크 배치는 렌더해 육안 확인.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 무대 배경 다크 대비 설명 정정 (spec 07)

- Feature: N/A
- 목적: 직전 커밋에서 다크 무대 배경 가운데가 `background`와 같다고 잘못 적은 부분을 고친다.
- 변경: `stage` 토큰 설명을 "라이트는 가운데 = background, 다크는 가운데가 살짝 밝음(본문 대비 14.49:1)"으로 정정.
- 영향: 문서만.
- 검증: 대비 WCAG 공식으로 계산. `npm run format:check` PASS.
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 첫 화면 무대형 레이아웃 확정과 패밀리 심볼 에셋 추가 (spec 07 v0.4)

- Feature: N/A
- 목적: 로그인 시안 B안(가운데 카드 + 캐릭터 무대)을 사용자가 확정해 첫 화면 레이아웃 원칙으로 남긴다.
- 변경: 07-BRAND 7.1 "첫 화면 레이아웃: 캐릭터 무대" 추가, 모드별 캐릭터 에셋 규칙(다크는 유리알 `*-symbol-dark.svg`, 높이 약 1.55배), `stage` 배경 그라데이션 토큰 추가. 사용자가 만든 `apps/web/public/svg/keepio-symbol-family-light.svg`(패밀리 심볼) 추가.
- 영향: 문서와 정적 SVG 1개. 코드에서 아직 참조하지 않음. 코드 토큰은 D-09 확정 전까지 변경 없음.
- 검증: `npm run format:check` PASS. SVG는 렌더해 라이트·어두운 배경에서 육안 확인. `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 빌드 불가, 로컬 실행 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 브랜드 기준 v0.3 — 레퍼런스 원칙 반영과 소셜 버튼 가이드 규칙 (spec 07)

- Feature: N/A
- 목적: 사용자가 준 브랜드 레퍼런스(피클)의 원칙을 기준 문서에 반영하고, 소셜 로그인 버튼을 제공자 가이드에 맞춘다.
- 변경: 07-BRAND 성격 키워드에 "친근하다" 추가, 원칙 8 "UI는 무채색, 색은 캐릭터가" 추가, 글자 크기 단계(24·32·40·48)와 큰 제목 자간 규칙, 반경(우리 버튼 알약형·입력창/소셜 12·카드 24), 캐릭터 사용 범위(표현 영역 안에서 패밀리 여럿 허용). 소셜 버튼 규칙: 제공자 가이드 우선, 문구 "카카오 로그인"·"Google 로그인", 반경 12px(카카오 가이드·Google 브랜딩 가이드 2026-11-13 확인).
- 영향: 문서만. 이미 구현된 웹 소셜 버튼 문구("Google로 계속하기"·"카카오로 계속하기", FEAT-004)는 가이드와 달라 후속 코드 작업 필요. 코드 토큰은 D-09 확정 전까지 변경 없음.
- 검증: `npm run format:check` PASS. `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 빌드 불가, 로컬 실행 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 주 버튼 토큰을 잉크색으로, 브랜드 레드는 accent로 분리 (spec 07 v0.2)

- Feature: N/A
- 목적: 로그인 시안에서 레드 주 버튼이 소셜 버튼·캐릭터와 경쟁하고 강조색 비율(10%)을 넘어 차분한 잉크색으로 바꾼다(사용자 피드백).
- 변경: 07-BRAND `primary`를 `neutral-800`/`neutral-100`으로, `primary-foreground` 대비 갱신, `accent`(red-500/red-300) 토큰 추가, 원칙 1에 "화면의 주인공을 먼저 정한다" 보강, 3층 브랜드 토큰을 `accent` 기준으로 변경. standards DESIGN 제안 토큰 목록에 `accent` 추가.
- 영향: 문서만. 코드 토큰은 D-09 확정 전까지 변경 없음. 시안 캔버스(AUTH-01 v0.2)에 같은 값 반영.
- 검증: 대비는 WCAG 공식으로 재계산(라이트 버튼 16.0:1, 다크 13.69:1). `npm run format:check` PASS. `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 빌드 불가, 로컬 실행 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 브랜드·디자인 기준 후보 추가 (spec 07)

- Feature: N/A
- 목적: 시안이 감이 아니라 원칙에 근거하도록 브랜드 성격·디자인 원칙·토큰 기준을 한 문서로 둔다.
- 변경: `docs/spec/07-BRAND.md` 추가(브랜드 키워드, 디자인 원칙 7개, 색 3층 구조와 라이트·다크 역할 토큰 14개 및 대비 수치, 글자·간격·모양·움직임·말투, 토큰 운영 원칙, 패밀리 서비스 방식, 피드백 방식). 02-DESIGN·standards DESIGN·README·AGENTS에 링크.
- 영향: 문서만. 코드 토큰(`globals.css`)은 D-09 확정 전까지 바꾸지 않음. standards에 없던 `muted-foreground`·`input` 토큰과 `ai` 값 변경(`#7F77DD`→`#6B63D6`)은 제안 상태.
- 검증: 대비 수치는 WCAG 상대 휘도 공식으로 계산(Python). `npx prettier --check` PASS(변경 파일). `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 빌드 불가, 로컬 실행 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 화면 ID 규칙과 화면 목록 추가

- Feature: N/A
- 목적: 화면마다 고유 ID를 붙이고 기능(FEAT)·기획서·Figma·경로를 한 표에서 연결해 전체 흐름을 한눈에 본다.
- 변경: `docs/spec/06-SCREENS.md` 추가(ID 규칙 `영역-번호`, 상태 값, 1차·2차 화면 24개). `docs/README.md` 스펙 목록과 `AGENTS.md` 스펙 원본 목록에 링크 추가.
- 영향: 문서만. 코드·API·DB·비용 영향 없음. 예정 화면의 경로는 `(제안)`으로 표시했고 확정 아님.
- 검증: `npx prettier --check` PASS(변경 파일). `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 빌드 불가, 로컬 실행 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-13 | docs: 웹 먼저 출시로 2026 MVP 범위 확정 (ADR-013)

- Feature: N/A
- 목적: 2026-12-31 MVP 출시 목표에 맞춰 범위를 줄이고, 모바일 앱을 2차로 미룬 결정과 이유를 남긴다.
- 변경: ADR-013 추가. spec 05에 2026 MVP 범위 표·주차별 목표 추가, 모바일 PoC를 Phase 5(2차)로 이동, Phase 3 템플릿·블록 범위 축소, Phase 4 완료 조건을 웹 기준으로 변경. spec 01 MVP 범위에 1차/2차 구분. OPEN-QUESTIONS D-08(2차로 이동)·D-12(12월 둘째 주까지 결정) 갱신. AGENTS.md 현재 단계 문장 갱신과 결정 제안 방식 단락 추가(사용자 요청).
- 영향: 문서만. 코드·API·DB·비용 영향 없음. 이후 기능 작업은 1차 범위만 대상으로 한다.
- 검증: `npm run format:check` PASS. `npm run verify` 전체는 미실행(작업 VM이 macOS용 node_modules로 `nest build`를 실행하지 못함, 로컬 실행 필요). 코드 변경 없음.
- 주의/롤백: revert로 롤백.

## 2026-11-11 | feat(web): 사용자 제작 로고로 교체, 다크 버전·GIF를 새 심볼 모양으로 재생성

- Feature: N/A
- 목적: 사용자가 직접 만든 로고·심볼을 정식으로 쓴다.
- 변경: 헤더 `Logo`를 사용자 로고 `keepio-logo.svg`(심볼 + 워드마크 패스, 105×30) 한 장으로 교체해 Outfit 폰트(`next/font/google`)와 vitest 폰트 mock 제거. 라이트 심볼 5색을 사용자 원본(64×88)으로 교체, 이전 라이트 앱 아이콘 5개 삭제. 다크 글로우 심볼·다크 앱 아이콘 5색과 레드 다크 GIF를 새 심볼 모양으로 재생성(기존 다크 팔레트 유지). 레드 라이트 GIF를 사용자 심볼로 재생성(흰 배경, 240px, 3.4초 반복).
- 영향: 로그인 홈 헤더 표시. 빌드 시 Google Fonts 다운로드 불필요. `public/svg`의 라이트 아이콘 경로 제거(코드 참조 없음 확인).
- 검증: `npm run verify` PASS(8/8), `npm run build --workspace=@keepio/web` PASS. 새 SVG `xmllint` 통과, 렌더 육안 확인. GIF 메타데이터(무한 반복, 총 3,400ms)와 프레임 육안 확인. 헤더 브라우저 확인 미실행(로그인 필요).
- 주의/롤백: revert로 롤백.

## 2026-11-11 | feat(web): 로그인 홈 상단에 로고와 서비스명

- Feature: N/A(FEAT-006 AC-12 홈 헤더 보강)
- 목적: 상단에 서비스 정체성(심볼 + keepio)을 보이게 한다.
- 변경: `shared/ui/Logo` — 레드 라이트 심볼(`next/image`, SVG라 `unoptimized`, 장식이라 `alt=""`) + Outfit 700 워드마크(`next/font/google`, 빌드 때 받아 자체 호스팅). `AccountHeader` 상단 줄을 왼쪽 로고, 오른쪽 my-아이디·로그아웃으로 재배치. vitest에는 Next 폰트 변환이 없어 `vitest.setup.ts`에서 `next/font/google` mock.
- 영향: 로그인 홈 헤더만. 랜딩(비로그인)은 그대로. 워드마크 색은 시안 `#1A1A22` 대신 기존 `foreground` 토큰(색 리터럴 금지 규칙). 빌드 시 Google Fonts 다운로드 필요.
- 검증: web 테스트 40 PASS, `npm run verify` PASS(8/8), `npm run build --workspace=@keepio/web` PASS. 브라우저 육안 확인 미실행(로그인 필요, 사용자 확인 예정).
- 주의/롤백: revert로 롤백.

## 2026-11-11 | chore(web): 로고 컬러 세트 SVG와 대표 컬러(레드) 눈 굴리는 GIF

- Feature: N/A
- 목적: 디자인 시안(keepio 컬러 세트)의 로고를 앱에서 정적 파일로 쓸 수 있게 둔다. 대표 컬러는 레드.
- 변경: `apps/web/public/svg/` — 5색(red·yellow·tangerine·blue·purple) × 심볼 라이트/다크(글로우)·앱 아이콘 라이트/다크 SVG 20개. 시안 값 그대로, 그라데이션 id는 파일마다 고유(인라인 충돌 방지), 다크 심볼은 글로우가 잘리지 않게 viewBox 확장. 레드 심볼 GIF 2개(라이트 흰 배경, 다크 `#0A0C14` 배경, 240px, 3.4초 반복: 왼쪽·오른쪽·위 보기와 고개 기울임, 깜빡임).
- 영향: 정적 파일 추가만. 코드 변경 없음. GIF 크기 약 245KB/464KB.
- 검증: SVG 20개 `xmllint` 통과, 일부 PNG 렌더 육안 확인. GIF 메타데이터 확인(반복 무한, 총 3,400ms), 프레임 육안 확인. 생성 스크립트는 저장소에 두지 않음.
- 주의/롤백: 워드마크(“keepio” 글자)는 폰트 의존이라 SVG에 넣지 않음. revert로 롤백.

## 2026-11-10 | docs(feature): FEAT-002 구현 완료 기록과 브라우저 확인

- Feature: FEAT-002
- 목적: 구현·검증 결과를 기록하고 PR을 연다.
- 변경: `bookmark-list-delete.md` Implemented(AC 체크, 구현 결과·남은 위험), Feature 목록, QA 보고서.
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행(직전 커밋에서 PASS).
- 주의/롤백: revert로 롤백.

## 2026-11-10 | feat(bookmarks): 링크 목록·삭제·휴지통 복구 API와 홈 화면(my-아이디 헤더 + 북마크)

- Feature: FEAT-002, FEAT-006(AC-12)
- 목적: 저장한 링크를 보고 지우고 되돌린다. 홈은 사용자 요청대로 상단 my-아이디·로그아웃, 그 아래 북마크.
- 변경: API — `GET /api/bookmarks`(status active|deleted, limit 기본 20·최대 50, 키셋 커서 `(시각, id)`), `DELETE /api/bookmarks/:id`(멱등 204), `POST /api/bookmarks/:id/restore`(멱등 200, 같은 링크가 활성이면 409 `BOOKMARK_ALREADY_SAVED` + 활성 ID — 부분 UNIQUE가 판정), 다른 사용자·없는·형식 오류 ID는 404 `BOOKMARK_NOT_FOUND`. 응답에 `deletedAt`, 409 응답 모델 이름 `BookmarkConflictErrorResponse`. 활성 목록 부분 인덱스 `(user_id, created_at DESC, id DESC) WHERE deleted_at IS NULL`. FEAT-001의 "저장 충돌 직후 승자 삭제" 분기가 이제 도달 가능해 500 대신 409 `BOOKMARK_DELETED`. 웹 — `features/bookmarks`(저장 폼·409 복구 버튼·목록·더 보기·삭제·휴지통 복구, `useInfiniteQuery`, 성공 시 목록 키만 무효화), `AccountHeader`(my-아이디·로그아웃·인증 전 안내, `AccountPanel` 대체), 홈 구성. 두 번째 사용처가 생긴 폼 부품·서버 문구 헬퍼를 `shared`로 이동(오류 영역 id 지정 가능, 실패 시 응답 반환).
- 영향: 북마크 응답에 필드 추가(호환). 인덱스 1개(북마크당 항목 1개). 홈 진입 시 `/api/me`·활성 목록 1회.
- 검증: api 단위 125 PASS(커서 6 포함). `npm run test:integration` PASS(88, 목록·삭제·복구 18 — 정렬·동시각 id 순·페이지 사이 저장 중복/누락 없음·검증 400·멱등·동시 복구 10개 → 활성 1·교차 사용자 404·FEAT-001 409 연계·토큰 없음 401). 변이 검사: 삭제 소유자 조건 제거 → AC-07 실패, 키셋 조건 제거 → AC-02 실패, 복구 UNIQUE 처리 제거 → AC-06 2건 실패, 복구 후 PASS. web 40 PASS(북마크 8, 홈 헤더). `npm run verify` PASS(8/8), `npm run build` PASS. 브라우저 수동 확인 전.
- 주의/롤백: 코드는 revert. DB는 마이그레이션 끝 롤백 블록(`DROP INDEX`, 데이터 영향 없음). 삭제된 행은 보관 기간 결정(D-07) 전까지 남는다.

## 2026-11-10 | docs(feature): FEAT-002 링크 목록·삭제·복구 명세 확정, FEAT-001 상태 정정

- Feature: FEAT-002, FEAT-001
- 목적: 인증 작업 전에 보관해 둔 FEAT-002 Draft를 되살려 현재 구조(실제 JWT 인증)에 맞추고 남은 결정을 확정한다.
- 변경: `bookmark-list-delete.md` Approved — 휴지통 목록 포함, 페이지 기본 20·최대 50, 오류 문구 2개, 최소 웹 화면 포함(저장·목록·더 보기·삭제·휴지통 복구, AC-09~13 추가), 인증 참조를 D-11에서 FEAT-003으로, AC-07에서 FEAT-003 AC-17 검증 마무리. Feature 목록에 FEAT-002, FEAT-001 Draft → Implemented 정정(구현 PR #23 이후 갱신 누락).
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | docs(feature): FEAT-004 구현 완료 기록과 실제 Google 로그인 확인

- Feature: FEAT-004
- 목적: dev rebase 후 재검증 결과와 브라우저 확인을 기록하고 PR을 연다.
- 변경: `auth-social.md` Implemented(AC 체크, 구현 결과·남은 위험), Feature 목록, QA 보고서.
- 영향: 문서만.
- 검증: dev rebase 후 api 단위 118·통합 70·web 31 PASS, `npm run verify` PASS(8/8), `npm run build` PASS.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | feat(auth): Google·Kakao 소셜 로그인과 계정 연결

- Feature: FEAT-004
- 목적: 비밀번호 없이 Google·Kakao로 가입·로그인하고, 같은 이메일의 기존 계정과 안전하게 이어지게 한다.
- 변경: API — `OAuthGateway`(제공자 통신 추상화) + `OpenIdOAuthGateway`(`openid-client` 6.8.8: discovery·PKCE S256·ID 토큰 검증, timeout 5초), `OAuthService`·`OAuthController`(`/providers`, `/:provider/start`, `/:provider/callback` — 성공 `/auth/callback`, 취소 `/login`, 실패 `/login?oauth=failed`), state·nonce·PKCE verifier를 담는 HMAC 서명 HttpOnly 쿠키(10분, JWT_SECRET에서 용도 분리 키), `AuthRepository.resolveOAuthUser`(한 트랜잭션: 연결 찾기 → 인증된 이메일로 연결(인증 안 된 기존 계정이면 비밀번호 삭제·세션 폐기·인증 기록) → 새 계정, UNIQUE 충돌 시 1회 재시도). `oauth_accounts` 마이그레이션(UNIQUE provider+subject, subject 길이 CHECK). 환경 변수 `GOOGLE_*`·`KAKAO_*`(둘 다 있어야 켜짐)·`API_ORIGIN`. 웹 — 로그인·가입 화면 소셜 버튼(서버 목록 기준), `/auth/callback`(refresh 1회 후 홈), `/login?oauth=failed` 고정 문구(ADR-012, 주소 문구 미사용). `api-client`에 `apiUrl`. `webOrigin` 헬퍼로 AuthService와 공유. 의존성: `openid-client` 6.8.8, `jose`는 루트 overrides로 6.2.13 고정(6.2.15+는 공개 14일 전).
- 영향: 새 테이블 1개(소셜 계정당 1행), 로그인 1회당 제공자 token 호출 1회(+ 첫 로그인 discovery·JWKS). 로그인·가입 화면이 진입 시 `/providers` 1회 호출. 인증 안 된 기존 계정과 연결되면 그 계정의 비밀번호가 사라진다(의도, AC-08).
- 검증: api 단위 118 PASS(흐름 쿠키 9, 환경 변수 소셜 3 포함). `npm run test:integration` PASS(70, 소셜 15 — 시작 쿠키·state·nonce·PKCE 위조·제공자 혼용·취소·계정 결정 4가지·동시 콜백 10개 → 연결 1·계정 1). 변이 검사: UNIQUE 충돌 재시도 제거 → AC-10 3/3 실패, AC-08 비밀번호 삭제 제거 → AC-08 실패, 복구 후 PASS. web 31 PASS(버튼·콜백·실패 문구, 기존 로그인 테스트가 요청 순서를 가정하던 것을 경로 기준으로 수정). `npm run verify` PASS(8/8). `npm run build` PASS(`/auth/callback` 포함). 실제 Google 로그인은 미검증(다음 단계 수동).
- 주의/롤백: 코드는 revert. DB는 마이그레이션 끝 롤백 블록(`oauth_accounts`·enum drop — 소셜 전용 계정은 로그인 수단을 잃는다). `openid-client`를 올릴 때 `jose` overrides를 함께 재검토. Kakao의 `email_verified` 제공 여부는 실제 키로 확인 전(없으면 Kakao는 항상 이메일 없는 새 계정).

## 2026-11-10 | docs(auth): FEAT-004 소셜 로그인 명세와 리디렉션 실패 문구 예외 (ADR-012)

- Feature: FEAT-004
- 목적: Google·Kakao 로그인을 붙이기 전에 흐름·계정 연결 정책·실패 안내를 확정한다(사용자 결정: 인증 안 된 기존 계정은 연결하되 비밀번호·세션 무효화, 실패 문구는 shared 고정 문구).
- 변경: `auth-social.md` Approved(AC 13개 — 서버 처리 Authorization Code + PKCE + OIDC, `/providers`·start·callback, 계정 결정 4가지, 동시 콜백, 웹 버튼·콜백 화면·실패 안내, `oauth_accounts`, `openid-client` 6.8.8). ADR-012(리디렉션 흐름 실패는 주소에 고정 값만, 웹 shared 고정 문구). FRONTEND 오류 규칙, spec 03 소셜 로그인, spec 04 테이블·API. Feature 목록.
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | docs(feature): FEAT-006 구현 완료 기록과 브라우저 확인 결과

- Feature: FEAT-006
- 목적: 구현·검증 결과를 기록하고 PR을 연다.
- 변경: `auth-web.md` Implemented(AC 체크, 구현 결과·남은 위험), Feature 목록, QA 보고서(브라우저 수동 확인 범위와 미확인 항목 명시).
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행(직전 커밋에서 PASS).
- 주의/롤백: revert로 롤백.

## 2026-11-10 | feat(web): 비로그인 홈을 랜딩으로, 로그인 홈은 계정 화면

- Feature: FEAT-006
- 목적: 사용자 요청 — 로그인 상태면 홈, 아니면 랜딩. 02-DESIGN 정보 구조("로그인 전: 랜딩")와도 맞춘다.
- 변경: `AuthSwitch`(같은 주소에서 확인 중 로딩 / 로그인 / 비로그인 화면 선택), `features/landing`(제품명·태그라인·한 줄 설명·사용 흐름·시작하기/로그인, 최소 UI). `/`는 `AuthSwitch(AccountPanel | Landing)`. 로그아웃하면 같은 주소에서 랜딩. `RequireAuth`(비로그인 시 `/login`)는 이후 보호 화면용으로 유지. FEAT-006 AC-12 갱신.
- 영향: 비로그인 사용자는 `/`에서 `/login`으로 이동하지 않고 랜딩을 본다. 랜딩은 로그인 확인(refresh 1회) 뒤에 그려져 검색 엔진에는 로딩 문구만 보인다(출시 전 재검토).
- 검증: web 25개 PASS(홈 화면 전환·로그아웃 후 랜딩·랜딩 링크 추가). `npm run verify` PASS(8/8). `npm run build` PASS.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | feat(web): 로그인·가입·이메일 인증·비밀번호 재설정 화면과 토큰 처리

- Feature: FEAT-006
- 목적: FEAT-003 이후 북마크 API가 Access Token 없이 401이라 웹이 실제로 로그인하고 토큰을 다뤄야 한다.
- 변경: `features/auth` — Access Token 메모리 저장소(`session-store`, 상태 checking/authenticated/anonymous), `refreshSession`(진행 중 Promise 공유로 동시 refresh 1회), `authFetch`(토큰 첨부, 401 UNAUTHENTICATED면 refresh 1회 후 원 요청 1회 재시도, `/api/auth/*`·다른 401 코드 제외), `useOneTimeUrlToken`(메일 링크 토큰을 읽고 즉시 `history.replaceState`로 제거), 화면(로그인·가입·인증·비밀번호 찾기·재설정·계정/로그아웃·RequireAuth·AuthBootstrap, 기능 위주 최소 UI). 라우트 5개 + 홈. `api-client`의 `apiFetch`에 fetch 주입 지점(`configureApiClient({ fetch })`), `providers`가 `authFetch`·`AuthBootstrap` 연결. `shared/lib/network-error`(ADR-009 서버 무응답 고정 문구).
- 영향: 모든 API 호출이 `authFetch`를 거친다(토큰이 없으면 이전과 같은 요청). 앱 시작 시 refresh 1회. 오류 문구는 서버 message 그대로.
- 검증: web 단위·컴포넌트 23개 PASS(authFetch 8: 첨부·재시도 1회·무한 반복 없음·인증 API 제외·동시 5개에 refresh 1회·실패 시 초기화 / 화면 13: 서버 문구 alert·aria 연결·제출 중 비활성·StrictMode에서 인증 요청 1회·주소 토큰 제거·보호 화면 로딩/리다이렉트·로그아웃). `npm run verify` PASS(8/8). `npm run build` PASS(라우트 7개 정적). 실제 API에 웹 출처 CORS 사전 요청 확인(Allow-Origin·Credentials·authorization 헤더). 빌드에서 `useSyncExternalStore`가 서버 컴포넌트 경로에 섞인 것을 발견해 `"use client"` 훅 파일로 분리.
- 주의/롤백: revert로 롤백. 실제 브라우저 흐름(쿠키·새로고침 유지)은 미검증 — 수동 확인 후 Feature 문서 Implemented. 다른 탭 로그아웃은 즉시 반영되지 않는다(비범위).

## 2026-11-10 | docs(feature): FEAT-006 웹 로그인 화면과 토큰 처리 명세

- Feature: FEAT-006
- 목적: FEAT-003 이후 북마크 API가 Access Token 없이 401이라 웹에 로그인 화면과 토큰 처리가 필요하다(FEAT-003 Q-6 후속).
- 변경: `auth-web.md` Approved — Access Token 메모리 보관, 401 시 refresh 1회 + 원 요청 1회 재시도, 동시 refresh 묶기, 앱 시작 시 refresh로 새로고침 유지, 메일 링크 토큰 즉시 주소 제거, 가입·인증·로그인·비밀번호 찾기·재설정·홈/로그아웃 화면(기능 위주 최소 UI). 번호는 FEAT-004·005가 ADR-011에서 소셜·패스키로 예약되어 006. Feature 목록에 추가.
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | fix(auth): 메일을 백그라운드로 보내 응답 시간으로 가입 여부가 드러나지 않게

- Feature: FEAT-003
- 목적: 비밀번호 재설정 요청·인증 메일 재발송이 가입된 이메일일 때만 메일 발송을 기다려 응답이 수백 ms 느렸다. 응답 본문은 같아도 시간으로 가입 여부를 알 수 있었다(AC-03·AC-14 취지 위반, 리뷰 중 발견).
- 변경: `MailDispatcher`(메모리 큐, 동시 발송 4, 대기 1000 상한 초과 시 버리고 마스킹 로그, 실패는 로그만, 종료 시 최대 10초 drain). `AuthService`는 `enqueue`만 하고 기다리지 않는다. `MailModule`이 `MailDispatcher`를 내보낸다. 통합 테스트는 큐를 비운 뒤 메일을 확인하고, 발송이 멈춘 상태에서도 202가 바로 오는 회귀 테스트 추가.
- 영향: 가입·재발송·재설정 응답이 메일 발송 시간과 무관해졌다. 비정상 종료 시 대기 중 메일이 유실될 수 있다(사용자 재발송, Outbox 도입 시 이전). 재설정·재발송의 남은 차이는 가입된 이메일의 토큰 INSERT 1회(수 ms).
- 검증: api 단위 105개 PASS(발송 큐 6). `npm run test:integration` PASS(55). 실제 서버: signup 202(0.09s), 없는 이메일 재설정 202(0.01s), SIGTERM 시 콘솔 메일 출력 후 정상 종료·오류 없음, 테스트 계정 삭제. `npm run verify` PASS(8/8).
- 주의/롤백: revert로 롤백(동기 발송으로 돌아가며 시간 차 노출이 다시 생긴다). 데이터 영향 없음.

## 2026-11-10 | docs(feature): Feature 목록의 FEAT-003 상태를 Implemented로

- Feature: FEAT-003
- 목적: 직전 커밋에서 목록 표 갱신이 빠졌다(표 정렬로 치환 패턴이 맞지 않음).
- 변경: `docs/features/README.md` FEAT-003 Status Approved → Implemented.
- 영향: 문서만.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-11-10 | feat(auth): 만료 토큰 정리 작업, argon2 OWASP 권장 설정, FEAT-003 완료

- Feature: FEAT-003
- 목적: FEAT-003 마지막 단계. 토큰 행이 계속 쌓이지 않게 정리하고, 작은 서버의 메모리 부족 장애를 막고, 검증 결과를 기록해 기능을 완료한다.
- 변경: `AuthCleanupTask`(매일 03:00 KST, 만료 후 1일 지난 `refresh_tokens`·`email_tokens`를 1000행 단위로 반복 삭제, 실패는 로그만) + `ScheduleModule`. 저장소에 묶음 삭제 raw SQL(`DELETE … WHERE id IN (SELECT … LIMIT n)`, Prisma `deleteMany`는 개수 제한 불가). argon2id를 OWASP 권장 m=19MiB·t=2·p=1로(사용자 결정). Feature 문서 Implemented(AC 체크, `INVALID_ORIGIN` 승인, 구현 결과), Feature 목록, QA 보고서.
- 영향: 비밀번호 해시 1회 메모리 64MiB → 19MiB(동시 4개 기준 약 256MiB → 76MiB). 기존 64MiB 해시도 그대로 검증된다(파라미터가 해시에 저장). 정리 작업은 하루 1회 DB 삭제 쿼리만 추가.
- 검증: `npm run verify` PASS(8/8). api 단위 99개 PASS. `npm run test:integration` PASS(54, cleanup 2 포함 — 기준 시각 경계·묶음 반복 삭제). 빌드한 서버를 띄워 health·signup·콘솔 인증 링크·login·me·refresh 확인 후 테스트 계정 삭제.
- 주의/롤백: revert로 롤백. 데이터 영향 없음(정리 작업은 만료 후 1일 지난 행만 지운다). 여러 인스턴스에서 동시에 돌아도 결과는 같다.

## 2026-11-10 | feat(auth): 가입·이메일 인증·로그인·refresh·로그아웃·비밀번호 재설정 API와 요청 제한

- Feature: FEAT-003
- 목적: FEAT-003 구현 4단계. 이메일/비밀번호 인증의 공개 API를 연다.
- 변경: `AuthController`(signup·email-verification(+resend)·login·refresh·logout·password-reset(+confirm)), `MeController`(`GET /api/me`). `AuthService` — 가입은 항상 해시 1회·메일 1통(새 가입이면 인증, 기존이면 "이미 가입" 안내), 로그인은 없는 계정에도 더미 검증, 재설정은 토큰 사용·비밀번호 교체·이메일 인증·전체 Refresh 폐기를 한 트랜잭션. `AuthRepository` — 가입 `INSERT … ON CONFLICT (email) WHERE email IS NOT NULL DO NOTHING`(raw), 메일 토큰 조건부 사용 처리. 메일 본문(`auth-mail.ts`), 발송 실패는 마스킹 로그만. Refresh 쿠키(`keepio_refresh`, HttpOnly·Secure·SameSite=Lax·Path=/api/auth), refresh·logout의 Origin 검사(403 `INVALID_ORIGIN`, 명세에 추가·승인 대기). 요청 제한 `AuthThrottlerGuard`(IP 분당 10, 로그인 이메일 15분 5, 메일 이메일 시간당 3을 라우트 합산, 429 `TOO_MANY_ATTEMPTS`), refresh·logout은 제외. `setupApp`에 cookie-parser·`trust proxy`(TRUST_PROXY_HOPS). OpenAPI·클라이언트 재생성.
- 영향: 새 공개 API 9개. 메일 발송은 운영에서만 실제 호출(개발 콘솔, 테스트 메모리). 요청 제한은 메모리라 재시작 시 초기화되고 서버를 늘리면 인스턴스별로 센다. 같은 NAT(사무실 등) 뒤 사용자는 IP 제한(분당 10회 로그인)을 함께 쓴다.
- 검증: api 단위 PASS. `npm run test:integration` PASS(52: auth 26, session 10, bookmarks 14, health 2). AC-04 가입 10개 동시(도착 후 일괄) 계정 1개. 변이 검사: 가입 `ON CONFLICT` 제거 시 AC-04 3회 모두 실패, 복구 후 PASS. `npm run verify` PASS(8/8).
- 주의/롤백: revert로 롤백. 데이터는 이 커밋에서 스키마 변경 없음. argon2 기본 파라미터(64MiB)라 동시 해시 수(libuv 스레드 4)만큼 메모리를 쓴다(최대 약 256MiB).

## 2026-11-10 | feat(auth): JWT Guard로 교체하고 Refresh Token 회전·재사용 감지 세션 서비스 추가

- Feature: FEAT-003
- 목적: FEAT-003 구현 3단계. D-11 임시 Guard(개발용 헤더)를 실제 인증으로 바꾸고, 로그인 수단과 무관한 세션 발급·회전·폐기를 만든다.
- 변경: `AccessTokenService`(HS256 고정, iss·aud·15분, sub는 UUID만). `UserGuard`는 Bearer JWT 서명만 검증(DB 조회 없음), `x-dev-user-id` 제거. `SessionService` — issue(새 묶음), rotate(조건부 `updateManyAndReturn` + 새 토큰 INSERT를 저장소 메서드 안 트랜잭션으로, 만료 시각 승계), 유예 10초 후 재사용 시 묶음 폐기, revoke(멱등). `AuthModule`에 `JwtModule`. OpenAPI bearer 보안 스키마와 북마크 `@ApiBearerAuth()`. BACKEND.md(트랜잭션은 저장소 메서드 안에서만, Guard·테스트 토큰 규칙), D-11 종료.
- 영향: 북마크 API가 Access Token 없이는 401. 웹은 아직 토큰을 보내지 않는다(웹 화면·토큰 처리는 별도 작업). 생성 클라이언트 코드는 변경 없음(openapi.json만). `AppModule`을 띄우는 단위 테스트는 `JWT_SECRET`이 필요하다(health 테스트에 stub).
- 검증: api 단위 93개 PASS. `npm run test:integration` PASS(26: bookmarks 14, session 10, health 2). AC-12 20개 동시 회전(도착 후 일괄 진행) 승자 1·묶음 미폐기. 변이 검사: 회전 조건 `usedAt: null` 제거 시 AC-12 3회 모두 실패, 복구 후 PASS. `npm run verify` PASS(8/8).
- 주의/롤백: revert로 롤백(임시 Guard 복원). 데이터 영향 없음. 로그아웃 후 Access Token은 최대 15분 유효(Q-3 수용). AC-17은 현재 북마크 API가 저장뿐이라 저장 경로로만 검증했다.

## 2026-11-10 | feat(api): 인증 테이블 마이그레이션, 이메일·비밀번호·토큰 함수, mail 모듈

- Feature: FEAT-003
- 목적: FEAT-003 구현 2단계. 세션·가입 로직이 기댈 테이블과 순수 함수, 메일 발송 추상화를 먼저 만든다.
- 변경: 마이그레이션 `add_auth` — `users.email`(NULL 허용, 부분 UNIQUE)·`email_verified_at`, `password_credentials`, `refresh_tokens`(family·만료 인덱스), `email_tokens`, enum `email_token_purpose`. SQL CHECK: 이메일은 소문자·trim·3~254자, 토큰 해시 32바이트. 인증 데이터는 사용자 삭제 시 CASCADE. `auth/lib` — 이메일 정규화, 비밀번호 정책(8~128자, 코드 포인트 기준)·argon2id 해시·더미 검증, 256비트 토큰 생성·SHA-256 해시·형식 검사. `common/mask-email`. `mail` 모듈 — `MailSender` 추상 클래스, 운영 Resend(5초 AbortSignal), 개발 콘솔 출력, 테스트 메모리 기록.
- 영향: DB 테이블 3개·enum 1개·`users` 컬럼 2개 추가. 기존 `users` 행은 email NULL. 아직 API에서 쓰지 않는다. `migrate dev`가 비대화형 환경에서 실행되지 않아 마이그레이션은 `migrate diff --from-config-datasource`(최신 상태 개발 DB 기준)로 만들고 CHECK·롤백 블록을 덧붙였다.
- 검증: `npm run db:deploy`·`db:migrate:test` 적용 PASS. 적용 후 `migrate diff` 결과 빈 마이그레이션(CHECK·부분 인덱스 유지) 확인. api 단위(lib·mail·common) 39개 PASS. `npm run verify` PASS(8/8). `npm run test:integration` PASS.
- 주의/롤백: 코드는 revert. DB는 마이그레이션 끝 롤백 블록(테이블 3개·enum drop, `users` 컬럼·인덱스·CHECK drop, `_prisma_migrations` 행 삭제). 운영 데이터 없음.

## 2026-11-10 | chore(api): 인증 의존성 추가와 JWT·메일·프록시 환경 변수 검증

- Feature: FEAT-003
- 목적: FEAT-003 구현의 첫 단계. 의존성과 시작 시 환경 변수 검증(AC-19)을 먼저 넣어 이후 커밋이 기댈 설정을 확정한다.
- 변경: api 의존성 `argon2`·`@nestjs/jwt`·`@nestjs/throttler`·`@nestjs/schedule`·`cookie-parser`·`resend`(+`@types/cookie-parser`), 정확한 버전 고정. `loadEnv`에 `JWT_SECRET`(모든 환경 필수, 32바이트 이상, 기본값 없음), 운영 필수 `WEB_ORIGIN`·`RESEND_API_KEY`·`MAIL_FROM`, `TRUST_PROXY_HOPS`(0~10, 기본 0). CI job env에 테스트 전용 `JWT_SECRET`, turbo `globalPassThroughEnv`에 새 변수. `.env.example`·SETUP 환경 변수 표.
- 영향: 로컬 `.env`에 `JWT_SECRET`이 없으면 api 시작·통합 테스트·openapi 생성이 실패한다(`openssl rand -base64 48`로 추가). 아직 코드에서 새 의존성을 쓰지 않는다. `argon2`는 install script가 npm 정책으로 막혔지만 패키지의 prebuild(darwin-arm64·linux-x64 포함)로 해시·검증 동작을 확인했다.
- 검증: `JWT_SECRET=<임시값> npm run verify` PASS(8/8). `JWT_SECRET=<임시값> npm run test:integration` PASS. api 단위 env·guard 20개 PASS.
- 주의/롤백: revert로 롤백. 데이터 영향 없음.

## 2026-11-10 | docs(auth): FEAT-003 이메일/비밀번호 인증 명세와 로그인 방식 결정 (ADR-011)

- Feature: FEAT-003
- 목적: 사용자가 이메일/비밀번호·소셜·패스키 로그인을 모두 원해 D-04(로그인 제공자/토큰 저장)를 확정하고, 공통 세션 기반이 되는 첫 기능을 명세한다.
- 변경: `auth-email-password.md` Approved(AC 19개, API 9개, 오류 문구, 테이블 3개 추가, 결정 Q-1~Q-7). ADR-011 accepted(직접 조립: JWT Access 15분 + 해시 저장·회전 Refresh 쿠키, Google·Kakao·패스키 순서, Apple은 iOS 출시 시, 메일 Resend). OPEN-QUESTIONS D-04 결정(모바일 저장소만 PoC 후). spec 03 인증 및 보안, spec 04 테이블·API 목록. Feature 목록에 FEAT-003.
- 영향: 문서만. 이후 FEAT-003 구현이 이 명세를 기준으로 한다. 쿠키 전송을 위해 웹·API 같은 사이트 배포가 전제가 된다(D-12 호스팅 결정 시 반영).
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백. FEAT-002 Draft는 별도 브랜치에 있어 번호 FEAT-002를 비워 둔다.

## 2026-10-30 | feat(bookmarks): 링크 저장 API — URL 정규화와 동시 저장 중복 방지

- Feature: FEAT-001
- 목적: `POST /api/bookmarks`로 링크를 저장하고, 같은 링크(정규화 기준)는 동시에 100번 요청돼도 하나만 남게 한다. 첫 도메인 모듈.
- 변경: `users`·`bookmarks` 테이블(UUID, 부분 UNIQUE `(user_id, normalized_url) WHERE deleted_at IS NULL` — Prisma `partialIndexes` preview, 길이 CHECK는 SQL). `bookmarks` 모듈(정규화 순수 함수, `ON CONFLICT DO NOTHING` + 승자 재조회, 201/200, 409 `bookmarkId`). `auth` 모듈(D-11 개발·테스트 전용 `UserGuard`, 운영 항상 401). `ApiException` 추가 필드. OpenAPI·클라이언트 재생성. BACKEND(raw SQL 규칙, 부분 인덱스·CHECK·롤백 블록, 트랜잭션은 필요한 첫 기능에서), QUALITY(동시성 테스트는 경합을 강제), OPERATIONS(수익 전 반복 비용은 사용자 승인), spec 04, AI-LOG 3건.
- 영향: 새 테이블 2개, 북마크당 행 1개·인덱스 2개. 외부 호출 없음. `UserGuard`가 헤더를 믿으므로 인증(D-04) 전에는 배포하지 않는다(운영에서는 항상 401).
- 검증: `npm run verify` PASS(8/8). `npm run test:integration` PASS(14: bookmarks 12, health 2). `npm run build` PASS. api 단위 41개 PASS. AC-03 100개 동시 요청 88~209ms(로컬 6회), 100개 모두 INSERT 도달 assert. `ON CONFLICT` 제거 변이 5회 모두 실패. 스키마 변경 없이 다시 만든 마이그레이션이 비어 있음(Prisma가 CHECK·부분 인덱스를 지우지 않음) 확인 후 삭제.
- 주의/롤백: 코드는 revert. DB는 마이그레이션 끝의 롤백 블록(`DROP TABLE bookmarks; DROP TABLE users;` + `_prisma_migrations` 행 삭제). 운영 데이터 없음. `partialIndexes`는 preview라 Prisma 업그레이드 때 마이그레이션 diff를 확인한다.

## 2026-10-30 | docs(feature): FEAT-001 명세 확정, 기능 구현 단계 시작

- Feature: FEAT-001
- 목적: 사용자 지시로 기본 세팅에서 기능 구현 단계로 전환하고, FEAT-001의 남은 결정을 확정해 승인받는다.
- 변경: AGENTS 현재 단계를 "기능 구현(Phase 1)"으로. `bookmark-save.md` Approved — 추적 파라미터 8개, 입력·정규화 결과 2048자 상한(B-tree 인덱스 항목 한계), 신규 201/기존 200, 오류 문구 표(ADR-009), 빈 값은 INVALID_URL·필드 없음은 VALIDATION_FAILED. spec 04 URL 정책에 같은 내용.
- 영향: 문서만. 이후 FEAT-001 구현이 이 명세를 기준으로 한다.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백. 추적 파라미터 목록을 바꾸면 기존 저장분의 정규화 결과가 달라진다.

## 2026-10-30 | docs(git): PR은 목적 단위로 묶고 배포 전에는 승격하지 않음 (ADR-010)

- Feature: N/A
- 목적: 작은 정리마다 PR을 열어 merge 부담이 크고 동시 PR끼리 HISTORY가 충돌했다. 배포 환경이 없어 승격 PR은 하는 일이 없다(사용자 결정).
- 변경: `BRANCHING.md` 10번(기능·요청 묶음 = 브랜치 하나 = PR 하나, 열린 PR이 같은 목적이면 커밋 추가), 환경 절(배포 환경 전 승격 중단). ADR-010.
- 영향: 이후 작업 흐름만. 작업 브랜치 → `dev` PR·CI 필수·보호 규칙은 그대로. `stg`는 승격 재개 때까지 `dev`보다 뒤처진다.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-10-30 | fix(git): AI 작성자 표시 검사가 생성 문구를 링크 형태로만 잡도록

- Feature: N/A
- 목적: 직전 커밋의 첫 CI에서 PR 본문의 패턴 설명(링크 없는 "Generated with [Claude")이 오탐으로 실패했다.
- 변경: `check-ai-attribution.sh` 생성 문구 패턴에 링크(`](http`)를 요구. 실제 자동 표시는 항상 `Generated with [Claude Code](https://…)` 형태다.
- 영향: 규칙을 설명하는 PR·커밋 본문이 통과한다. trailer 검사는 그대로.
- 검증: 메시지 fixture 10개 기대대로(차단 5 / 통과 5, 링크 없는 생성 문구 설명 추가). 실제 PR #22 제목·본문 `--stdin` 통과. `origin/dev` 전체 검사는 여전히 28개 탐지.
- 주의/롤백: revert로 롤백.

## 2026-10-30 | chore(git): 커밋·PR의 AI 작성자 표시를 hook과 CI로 차단

- Feature: N/A
- 목적: GitHub 기여자 그래프에 claude가 다시 올라가지 않게 한다(사용자 결정: 무조건 차단). PR #11의 설정(`attribution`)은 Claude Code 자동 표시만 끄므로, AI가 직접 쓰거나 다른 환경에서 커밋하면 다시 들어갈 수 있었다. squash merge는 PR 커밋 메시지를 그대로 dev 커밋에 옮긴다.
- 변경: `scripts/check-ai-attribution.sh`(줄 맨 앞의 `Co-Authored-By: …claude/anthropic` trailer, `Generated with [Claude` 링크 문구 탐지, 대소문자 무시). `.githooks/commit-msg`. CI에 PR 커밋·제목·본문 검사 단계. `BRANCHING.md` AI 에이전트 규칙, `QUALITY.md` 로컬 게이트, AI-LOG 1건(표 열 너비 재정렬 포함).
- 영향: 이후 모든 커밋과 PR. dev에 이미 있는 커밋은 CI 검사에서 제외한다 — 제외하지 않으면 표시 금지 전 커밋(`stg`에만 있는 #9)이 다음 stg→prod 승격 PR을 영구히 막는다. 기존 28개 커밋의 표시와 그래프 숫자는 그대로 남는다(히스토리 재작성 안 함).
- 검증: 첫 커밋 시도에서 이 커밋 본문의 설명 문장("Co-Authored-By: Claude 등을 거부한다")이 오탐으로 거부됨 → 줄 시작 고정으로 수정. 메시지 fixture 9개 기대대로(차단 5: 표준 trailer·소문자·Generated 링크·anthropic 이메일·들여쓴 trailer / 통과 4: 주석 줄·본문의 "Claude Code" 단어·사람 공동 작성자·규칙 설명 문장). 실제 이력: `origin/stg --not origin/prod`는 231e3b2로 실패, `origin/dev`를 제외하면 통과, `origin/dev` 전체는 28개 모두 탐지. `--stdin` 통과·차단 확인. trailer를 넣은 실제 `git commit`이 commit-msg hook에서 거부되고 HEAD가 그대로임을 확인. `npm run format:check` PASS. CI 단계는 이 PR에서 처음 실행.
- 주의/롤백: revert로 롤백. 검사가 오탐하면 hook을 우회하지 말고 패턴을 고친다.

## 2026-10-30 | feat(api): 오류 응답 message를 사용자 문구로 (ADR-009)

- Feature: N/A
- 목적: 프론트가 오류 문구를 만들거나 바꾸지 않고 서버 `message`를 그대로 보여주게 한다(사용자 결정). 문구를 한 곳에서 관리하고, 서버가 권위 있는 값을 주는 원칙과 맞춘다.
- 변경: `api-exception.filter.ts`의 고정 문구(검증 실패·404·500)를 한국어 사용자 문구로 바꾸고, 도메인 예외가 아닌 HTTP 예외는 Nest 원래 메시지 대신 공통 문구를 쓴다. `ApiErrorResponse.message`에 OpenAPI 설명 추가 → `openapi:generate`. ADR-009, `BACKEND.md` Errors, `FRONTEND.md` Errors, `FEATURE-TEMPLATE.md` 오류 문구 표.
- 영향: 모든 오류 응답의 `message` 값이 바뀐다(`code`·형태는 그대로). 현재 `message`를 읽는 클라이언트 코드는 없다. 이전에 그대로 나가던 비도메인 HTTP 예외 메시지가 더 이상 노출되지 않는다.
- 검증: `npm run test:related -w @keepio/api` PASS(2 files, 9 tests, 403 비노출 테스트 추가). `npm run verify` PASS(8/8). 통합 테스트는 로컬 미실행(DB 쿼리 변경 없음, CI에서 실행).
- 주의/롤백: revert로 롤백. 문구는 계약이 아니므로 테스트·클라이언트가 문구로 분기하지 않는다.

## 2026-10-30 | docs(standards): 백엔드 모듈 구조·마이그레이션·테스트 관례 정리

- Feature: N/A
- 목적: 첫 도메인 모듈(FEAT-001) 전에 `apps/api` 안에서 모듈을 어디에 어떻게 만들지 문서로 고정한다. 지침 점검에서 찾은 공백과 불일치를 정리한다(사용자 승인).
- 변경: `BACKEND.md`에 Structure(`src/<domain>/` 평면 배치 — 기존 `health`·Nest CLI 기본과 같음, 파일 역할·이름, service는 repository 경유, 모듈 간 `exports`만 사용, 사용자 식별은 guard+decorator)와 Migrations and tests(raw SQL 제약은 같은 마이그레이션에, 적용된 마이그레이션 수정 금지, down 없음 → 롤백은 HISTORY에) 추가. 모듈 목록은 spec 03을 원본으로. 트랜잭션 전달 방식·롤백 기록 형식은 FEAT-001에서 정해 반영. `FRONTEND.md` 버전 표기를 메이저만(실제 React 19.3.1과 어긋나 있었음). spec 03 폴더 구조에 아직 없는 `worker`·`mobile`·`shared`를 `(예정)`으로 표시.
- 영향: 문서만. git 미추적 빈 폴더 `apps/api/src/modules/health`를 로컬에서 삭제(커밋 영향 없음).
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-10-30 | docs(decisions): spec·standards를 최종 상태로, ADR은 변경 이유 기록
- Feature: N/A
- 목적: ADR이 쌓여도 spec·standards만 읽으면 현재 규칙을 알 수 있게 한다(사용자 결정, ADR-008).
- 변경: AGENTS.md·docs/README.md 우선순위 문구 변경. ADR-001~007을 spec·standards와 대조해 빠진 두 건 반영: spec 03 검증(class-validator)·테스트(Vitest+SWC), PRD "MVP 제외"에 버킷 중첩·비교/결정 화면. ADR-008 추가.
- 영향: 문서만. 이후 결정 변경 PR은 spec·standards 본문도 함께 고친다.
- 검증: Prettier 검사(pre-commit). 문서 전용이라 verify 미실행.
- 주의/롤백: revert로 롤백.

## 2026-10-30 | chore(claude): .env 읽기·--no-verify를 permissions.deny로 차단
- Feature: N/A
- 목적: AGENTS에 문장으로만 있던 금지(비밀 파일 읽기, hook 우회)를 Claude Code 설정으로 실행 단계에서 막는다. 토큰·보안 강의 내용 중 과하지 않은 것만 적용(사용자 결정). sandbox·AGENTS 축약·HISTORY 읽기 hook·서브에이전트·headless는 보류.
- 변경: `.claude/settings.json` `permissions.deny`에 `Read(./.env)`, `Read(./apps/*/.env.local)`, `git commit --no-verify`/`-n`, `git push --no-verify`. `BRANCHING.md` 9번(HISTORY 충돌 시 rebase + `--force-with-lease`). AI-LOG 3건.
- 영향: Claude Code 세션만. 사람의 터미널 작업과 CI는 그대로. deny는 등록한 형태만 막으므로 최종 기준은 계속 CI다.
- 검증: 설정 적용 후 같은 세션에서 Read(.env) 거부, Bash `head -c 0 .env` 거부, 스테이징 없는 상태의 `git commit --no-verify` 거부 확인. Prettier 검사. 코드 변경 없어 verify는 pre-commit 범위만.
- 주의/롤백: revert로 롤백.

## 2026-10-30 | fix(harness): 세팅 검증에서 찾은 게이트 공백 7건
- Feature: N/A
- 목적: 기능 구현 전 세팅 검증(사용자 요청)에서 찾은 공백을 게이트로 막는다. 결과: `docs/qa/TEST-REPORT.md`.
- 변경: web 경계 lint를 `no-restricted-imports` 문자열 패턴에서 `import/no-restricted-paths`(해석된 경로, basePath 고정, feature 목록은 `src/features` 폴더에서 생성)로 교체 — G1·G2·G3 차단, G7 오탐 해소. `eslint-plugin-import` 2.32.0을 web 직접 devDependency로 추가(이미 eslint-config-next 경유 설치, 사용자 승인). pre-commit이 HISTORY 검사 실패 이유를 출력(G4). `ci-scope.sh` 전체 검사 조건에 `prisma.config.ts`·`.nvmrc` 추가(G5·G6). `FRONTEND.md` Boundaries 갱신, AI-LOG 3건.
- 영향: 같은 feature 안의 `@/features/<self>/...` 별칭 import는 더 이상 막히지 않는다(AGENTS 규칙은 "다른 기능"만 금지). 에디터 ESLint는 새 feature 폴더를 만든 뒤 재시작해야 경계가 반영된다(CLI·hook·CI는 매번 새로 읽음). `.nvmrc`·`prisma.config.ts` 변경 PR은 CI 전체 검사로 시간이 늘어난다.
- 검증: 경계 fixture 15개(차단 7·통과 8) 기대대로, apps/web/src cwd에서 basePath 효과 확인(없음 0건/있음 3건). G4 메시지 출력 확인. scratch worktree에서 G5·G6 전체 검사, web만·docs만 회귀 확인. `npm run verify` PASS(8/8, web lint 포함 3개 새로 실행). `npm run build` PASS(3/3). 통합 테스트는 로컬 미실행(api 코드 변경 없음, CI에서 실행).
- 주의/롤백: revert로 롤백. 롤백하면 G1~G7이 다시 열린다.

## 2026-10-30 | chore(github): PR 템플릿 추가와 레포 설명 통일
- Feature: N/A
- 목적: PR 본문 형식을 고정해 설계 근거와 실측 결과가 PR마다 남게 한다. GitHub 레포 설명이 README·스펙의 서비스 정의와 달라 README 기준으로 맞춘다(사용자 결정).
- 변경: `.github/pull_request_template.md`(목적·변경 요약·설계 결정과 근거·검증·측정·위험/롤백). `BRANCHING.md` PR 본문 항목을 템플릿과 맞춤. GitHub 레포 설명을 README 첫 문장으로 변경(git 밖 설정).
- 영향: 이후 웹에서 여는 PR 본문 기본값. 코드·CI 영향 없음.
- 검증: Prettier 검사(pre-commit). 레포 설명은 `gh repo view`로 확인. 이 PR 본문을 템플릿 형식으로 작성(`gh pr create`는 템플릿을 자동 적용하지 않으므로 웹 PR 화면의 기본값 적용은 미확인).
- 주의/롤백: revert로 롤백. 레포 설명은 `gh repo edit --description`으로 되돌린다.

## 2026-10-29 | docs(learning): 초기 세팅 학습 노트 01
- Feature: N/A
- 목적: 사용자 요청 — 기본 세팅 완료 시점의 구조를 파트별(공통·web·api·api-client·게이트·Git·의존성·배포·AI 하네스)로 학습용 정리.
- 변경: `docs/learning/01-initial-setup.md`(스냅샷 문서, dev f8065b6 기준). 규칙은 복사하지 않고 원본 문서·코드로 링크. `docs/README.md`에 학습 노트 목록 추가.
- 영향: 문서만. 낡으면 새 노트를 추가하고 기존 노트는 고치지 않는다.
- 검증: 문서의 상대 링크 전부 존재 확인(스크립트). PR #14 merge 후 Dependabot undici 경보 8건 모두 fixed 확인(API). pre-commit만 실행.
- 주의/롤백: revert로 롤백.

## 2026-10-29 | chore(deps): Dependabot에서 @types/node·TypeScript·ESLint 메이저 제외
- Feature: N/A
- 목적: #5(@types/node 26)·#4(TypeScript 7)·#6(ESLint 10)은 보류·불일치로 닫는다. 같은 PR이 매주 다시 열리지 않게 한다(사용자 결정).
- 변경: `dependabot.yml` npm `ignore`에 세 패키지의 semver-major.
- 영향: 세 패키지의 minor·patch는 계속 제안된다. 메이저는 별도 검토 작업으로 올린다(TypeScript 7은 ESLint 플러그인 호환, ESLint 10은 eslint-config-next 지원 확인 필요).
- 검증: Prettier 검사. Dependabot 반영은 다음 주간 실행에서 확인(미실행).
- 주의/롤백: revert로 롤백.

## 2026-10-29 | chore(deps): jsdom 30, @types/node 24(Node 버전 정합), React 19.3.1 단일화
- Feature: N/A
- 목적: Dependabot #7(jsdom) 반영. #5(@types/node 26)는 고정 Node 24와 맞지 않아 닫고, 기존 web의 `^20`도 Node 24와 어긋나 있어 24로 맞춘다(사용자 결정). 직전 커밋의 React 19.3.0이 peer 해결로 두 벌 설치되는 문제를 고친다.
- 변경: web jsdom 28.1.0→30.1.2(요구 Node `^24.15.0` 충족), web @types/node `^20`→24.19.2, api `^24.19.2`→24.19.2(정확한 버전). react·react-dom 19.3.0→19.3.1(web·api-client, 공개 15일) — lock의 react 계열 항목을 지우고 재설치해 루트 한 벌만 남김. AI-LOG 2건.
- 영향: web·api-client·테스트 환경. 런타임 React 사본 1개.
- 검증: lock에 react·react-dom 19.3.1 루트 1벌만 존재 확인. `npm run verify` PASS(8/8, format·openapi:check 포함). `npm run build` PASS(3/3). 통합 테스트는 로컬 미실행(api 코드 변경 없음, CI에서 실행).
- 주의/롤백: revert로 롤백.

## 2026-10-29 | chore(deps): minor·patch 7개(turbo 2.11, React 19.3, testing-library)
- Feature: N/A
- 목적: Dependabot #3 반영.
- 변경: turbo 2.9.18→2.11.8, react·react-dom 19.2.4→19.3.0(web·api-client), @types/react 19.3.0, @types/react-dom 19.3.0, @testing-library/react 16.3.3, @testing-library/user-event 14.6.8. 이번에 올린 패키지는 범위(`^2`, `^19`, `^16.3.2` 등)를 정확한 버전으로 고정(의존성 정책).
- 영향: web·api-client·빌드 도구. Next 16.4.3의 peer `react ^19.0.0` 충족. 모든 버전 공개 16~63일.
- 검증: 버전별 공개일 npm 조회, `npm ls` invalid·UNMET 없음. verify·build는 이 브랜치 마지막 커밋에서 실행.
- 주의/롤백: revert로 롤백.

## 2026-10-29 | chore(ci): actions/checkout·setup-node v4 → v7
- Feature: N/A
- 목적: Dependabot #1·#2 반영(한 브랜치로 모아 HISTORY 충돌·반복 CI를 피한다, 사용자 결정).
- 변경: `ci.yml`의 `actions/checkout@v7`, `actions/setup-node@v7`.
- 영향: CI만. checkout v7의 깨지는 변경은 `pull_request_target`·`workflow_run`에서 fork PR 체크아웃 차단 — 이 저장소는 사용하지 않는다. setup-node v7은 ESM 전환·캐시 출력 추가.
- 검증: 릴리스 노트(v5~v7) 확인. 실제 동작은 이 브랜치 PR의 CI로 확인.
- 주의/롤백: revert로 롤백.

## 2026-10-29 | fix(deps): undici 7.29.1 취약점 해소(orval 경유, 범위 지정 override)
- Feature: N/A
- 목적: Dependabot 경보 5건(undici 7.x < 7.30.1, high 4·medium 1). 취약 버전은 orval 8.43.0 → `@scalar/json-magic@0.15.7` 경로에만 있다(개발용 코드 생성 도구, 서버 미포함). #12는 orval을 4일 된 8.45.0(`^` 범위)으로 올려 14일·정확한 버전 규칙에 어긋나므로 닫는다(사용자 결정).
- 변경: 루트 `overrides`에 `"@scalar/json-magic@0.15.7": { "undici": "7.30.1" }`(7.30.1은 공개 14일). lock에서 해당 경로 7.29.1 항목 제거 후 재설치.
- 영향: dev 의존성만. orval 8.43.0 유지. `@scalar/json-magic@0.17.0`의 undici 8.12.3(패치 버전 8.12.2 이상)은 그대로.
- 검증: `npm ls undici --all`에서 7.29.1 사라짐, 0.15.7 경로 7.30.1, 8.12.3 경로 불변 확인. 첫 시도(`orval > @scalar/json-magic` 중첩 override)는 8.12.3 경로까지 7.30.1로 끌어내려 invalid가 되어 버전 지정 키로 바꿈. verify·openapi:check는 이 브랜치 마지막 커밋에서 실행. 승격 PR #13(dev→stg) — PR 경로·HISTORY 보존 검사·verify 통과, stg merge 방식 merge commit만 허용 API로 확인, 사용자 merge(974e1c1).
- 주의/롤백: orval을 올릴 때 이 override가 불필요해지면 제거한다. revert로 롤백.

## 2026-10-29 | chore(claude): 커밋·PR의 AI 작성자 표시 끄기
- Feature: N/A
- 목적: 사용자 결정 — 커밋·PR에 Claude 공동 작성자·"Generated with" 표시를 남기지 않는다. AI 하네스(AGENTS·게이트·AI-LOG) 자체는 포트폴리오 사례로 유지하고, 과거 커밋 이력은 다시 쓰지 않는다.
- 변경: `.claude/settings.json`에 `attribution.commit`·`attribution.pr` 빈 값. `/finish` 커밋 메시지 초안에서 attribution 항목 제거(표시를 넣지 않는다고 명시).
- 영향: Claude Code가 만드는 커밋·PR에 작성자 표시가 붙지 않는다. 코드·CI 영향 없음.
- 검증: `jq -e .attribution .claude/settings.json`로 JSON·값 확인. 실제 커밋에 표시가 붙지 않는지는 이 커밋 메시지로 확인. PR #9 merge(231e3b2) 확인 — squash 메시지에 기존 커밋의 공동 작성자 줄이 남았고 과거 이력 유지 결정에 따라 그대로 둠.
- 주의/롤백: 설정은 Claude Code 세션 재시작 후 반영될 수 있다. revert로 롤백.

## 2026-10-29 | docs(git): 브랜치 전략 PR 검증 결과, 검증용 PR 분리 규칙
- Feature: N/A
- 목적: 직전 항목(ADR-007)에서 PR로 미룬 검증 결과를 기록하고, 검증 중 생긴 AI 실수를 규칙으로 막는다.
- 변경: BRANCHING.md AI 에이전트 절에 "검증용 PR은 별도 브랜치·커밋" 1줄. AI-LOG 1건.
- 영향: 문서만. 이 커밋으로 PR #9의 필수 체크 막힘이 풀린다(새 커밋에는 #9 CI 결과만 붙음).
- 검증: PR #9(작업 브랜치→dev) CI `verify` 통과, 처음 merge 상태 CLEAN. 임시 PR #10(작업 브랜치→stg)은 "chore/branch-strategy → stg 는 허용되지 않는 경로다(ADR-007)"로 실패·BLOCKED 확인 후 닫음. GitHub API로 dev 규칙 deletion·non_fast_forward·pull_request·required_status_checks 활성 확인. #10이 같은 커밋을 써서 #9도 BLOCKED가 됐고, #9 CI 재실행(통과)으로는 풀리지 않음을 확인. dev→stg 승격 PR은 #9 merge 후 미실행(대기).
- 주의/롤백: revert로 롤백.

## 2026-10-29 | chore(git): dev·stg·prod 브랜치 전략과 PR 필수화, 보안 설정 (ADR-007)
- Feature: N/A
- 목적: main 직접 push 구조라 CI 실패 코드도 들어갔다. 실무 흐름(작업 브랜치→dev→stg→prod)을 프로젝트 규칙으로 고정하고 CI 통과를 merge 조건으로 강제한다(사용자 결정). public 저장소인데 비밀값 감지가 꺼져 있었다.
- 변경: 규칙 `docs/standards/BRANCHING.md`, ADR-007. `ci.yml` 트리거를 dev·stg·prod 대상 PR·주간·수동으로(push 재실행 제거), PR 경로 검사 단계 추가. pre-commit이 보호 브랜치(dev·stg·prod·main) 커밋 차단. AGENTS(작업 브랜치·사용자 merge), `/finish`(push·PR 별도 승인, merge 안 함), HARNESS-PLAN·QUALITY·SETUP. GitHub: main→dev 이름 변경(기본 브랜치), stg·prod 생성, ruleset 2개(dev: squash만 / stg·prod: merge commit만, 공통 PR 필수·`verify` 필수·강제 push·삭제 금지·승인 미요구·우회 없음). Secret scanning·push protection·취약점 알림·Dependabot 보안 업데이트 켬.
- 영향: 보호 브랜치 직접 push 불가, 모든 변경은 PR. CI는 PR당 1회. 서버 비용 없음(환경은 D-12).
- 검증: pre-commit을 로컬 `stg` 브랜치에서 실행해 차단(exit 1), 작업 브랜치에서는 통과 경로 확인. GitHub API로 기본 브랜치 dev, ruleset 2개 생성, 보안 설정 enabled 응답 확인. 이 PR의 CI 필수 체크·승격 PR·잘못된 경로 PR 결과는 PR에서 확인 후 다음 항목에 기록.
- 주의/롤백: 로컬 클론은 `git branch -m main dev && git branch -u origin/dev dev` 필요. 롤백은 ruleset 삭제, dev→main 이름 변경, `ci.yml` 트리거 복원.

## 2026-10-29 | docs(agents): 비용이 필수 요소를 줄이는 근거가 아님을 명시
- Feature: N/A
- 목적: 사용자 지시 반영 — 비용 최적화가 보안·정확성 같은 필수 요소까지 줄이는 근거로 읽히지 않게 한다.
- 변경: AGENTS.md "지시 범위와 목표"에 1줄 추가 — 필수 요소(보안, 데이터 무결성, 정확성, 장애 대응용 로그·백업·관측, 접근성)는 빼거나 줄이지 않고 더 효율적인 방법을 찾으며, 애매하면 사용자에게 묻는다.
- 영향: 문서만.
- 검증: 문서 전용, pre-commit만 실행. 직전 커밋에 amend하려 했으나 HISTORY 보존 검사가 기존 항목 수정을 막아 별도 커밋으로 남김(검사 의도대로 동작).
- 주의/롤백: revert로 롤백.

## 2026-10-29 | docs(agents): 미지시 작업 사전 확인, 올바른 코드·성능 우선, 서버 자산 비용 영향 명시
- Feature: N/A
- 목적: 사용자 지시 반영 — 지시하지 않은 작업은 크기와 관계없이 먼저 묻고, 구현 완료보다 올바른 코드·성능을 우선하며, 서버 자산 전체를 비용으로 고려한다. 기존 지침은 큰 변경만 승인 대상이었고 비용은 캐시 위주로만 적혀 있었다.
- 변경: AGENTS.md "지시 범위와 목표" 3줄. TASK-TEMPLATE에 "비용 영향" 항목 분리(`/task` 계획 양식). 폴더 구조는 검토 후 현행(`apps/`·`packages/`) 유지로 결정 — 변경 없음.
- 영향: 문서만.
- 검증: 문서 전용, pre-commit만 실행. 직전 항목(ci: 바뀐 패키지만 검사)의 GitHub 실행 결과 보충 — main push(78e3431) 전체 검사 PASS, web만 바꾼 임시 PR #8에서 web만 검사·DB 통합 건너뜀 PASS(1분 15초), PR은 merge 없이 닫고 브랜치 삭제.
- 주의/롤백: revert로 롤백.

## 2026-10-29 | ci: 바뀐 패키지만 검사(turbo --affected), 주 1회·수동 전체 검사
- Feature: N/A
- 목적: web·api(이후 모바일)가 한 저장소에 있어 CI가 매 push마다 전체를 검사했다. 로컬(pre-commit=staged 파일, verify=turbo 캐시)은 이미 변경 범위만 돌고 있었다.
- 변경: `scripts/ci-scope.sh`(비교 기준·전체 검사 조건 판단, turbo 인자와 api 포함 여부 출력). `ci.yml`에 범위 단계, verify·통합·build에 `--affected`, DB 마이그레이션·통합 테스트는 api 범위일 때만, `schedule`(월 03:00 KST)·`workflow_dispatch` 전체 검사. HARNESS-PLAN CI 정책, QUALITY 표.
- 영향: CI만. web만 바꾸면 api lint·typecheck·test·build·DB 통합을 건너뛴다. format:check·openapi:check는 매번 전체.
- 검증: turbo 2.9.18에서 변경별 affected 확인 — web 파일→web, api 파일→api, api-client→api-client·web, turbo.json→전체, docs·prisma→없음(그래서 prisma는 전체 검사로 처리). 스크립트를 기준 없음·0 커밋·문서만·CI 변경 커밋으로 실행해 기대 출력 확인. web만 바꾼 상태의 build dry-run에 api 제외, 범위가 비었을 때 turbo exit 0 확인. GitHub Actions 실행 결과는 push 후 확인.
- 주의/롤백: turbo는 api 변경을 web에 연결하지 않는다(생성 코드 경유) — openapi:check가 매번 전체로 이 연결을 검사한다. 놓친 경우는 주간 전체 검사로 잡는다. revert로 롤백.

## 2026-10-28 | docs(readme): 현재 상태를 기본 세팅 완료 기준으로 갱신
- Feature: N/A
- 목적: README "현재 상태"가 초기 스켈레톤 기준(web 빈 페이지·테스트 1개, packages 없음)에 머물러 실제와 달랐다.
- 변경: 단계(기본 세팅 완료, 보류 항목 D-08·D-09·D-12), web Provider·API 주소, api ADR-006, `packages/api-client` 항목 추가.
- 영향: 문서만.
- 검증: 저장소 파일(`apps/`, `packages/`, ADR 목록)과 대조. pre-commit만 실행.
- 주의/롤백: revert로 롤백.

## 2026-10-28 | docs(agents): Anti-Laziness·Anti-Hallucination 규칙, 현재 단계(기본 세팅) 명시, 배포·모바일·디자인 보류
- Feature: N/A
- 목적: 사용자 지시 반영 — 근거 확인·완전 구현·실제 검증·최종 보고 규칙을 AI 공통 규약에 추가하고, 지금은 기본 세팅 단계임을 AI가 읽는 문서에 고정한다.
- 변경: AGENTS.md에 "Anti-Laziness & Anti-Hallucination" 절(사용자 제공 원문)과 현재 단계 문단 추가. `/finish` 최종 보고 항목을 Final Report 형식에 맞춤. OPEN-QUESTIONS D-08(모바일 구현 단계에서)·D-09(사용자가 직접 세팅) 보류 표시, D-12(배포 호스팅·CD, 맨 마지막) 추가. HARNESS-PLAN CI 계획에서 배포를 D-12 이후로.
- 영향: 문서·스킬 정의만. 기존 CI(검사)는 유지.
- 검증: 문서 전용, pre-commit만 실행.
- 주의/롤백: "현재 단계" 문단은 기능 구현을 시작할 때 갱신해야 한다. revert로 롤백.

## 2026-10-28 | feat(web): TanStack Query Provider·기본 정책, API 주소 설정
- Feature: N/A
- 목적: 첫 화면 기능이 바로 생성된 api-client 훅을 쓸 수 있게 하고, 요청 정책을 한곳에서 고정한다(FRONTEND.md Network / state).
- 변경: `app/query-client.ts`(refetchOnWindowFocus false, 쿼리 retry 1, 뮤테이션 retry 0, 캐시 수치는 기본값), `app/providers.tsx`(컴포넌트 수명당 QueryClient, `configureApiClient`, 운영 빌드에서 `NEXT_PUBLIC_API_BASE_URL` 없으면 실패), layout에 Providers. web 의존성 `@tanstack/react-query` 5.104.3·`@keepio/api-client`, `transpilePackages`. `apps/web/.env.example`, CI에 검증용 API 주소, SETUP 설치 단계·문제 해결 1행, FRONTEND 정책 1줄.
- 영향: 화면 변화 없음. web 운영 빌드에 `NEXT_PUBLIC_API_BASE_URL` 필요.
- 검증: web 테스트 2개 PASS(Providers 기본 정책 포함). turbo로 환경 변수만 넘긴 빌드 PASS, 값 없이 빌드 시 의도대로 실패 확인. `npm run build` PASS(3/3), `npm run verify` PASS(8/8).
- 주의/롤백: staleTime 등 캐시 수치는 측정 후 결정. revert로 롤백.

## 2026-10-28 | feat(api): 공통 오류 응답·요청 ID·접근 로그·환경 변수 검증 (ADR-006)
- Feature: N/A
- 목적: 기능 구현 전에 모든 API가 공유할 오류 계약·관측성·설정 검증을 고정한다.
- 변경: `common/api-error.ts`(`ApiErrorResponse`, `ApiException`), `common/api-exception.filter.ts`(전역 필터), `common/request-context.ts`(x-request-id 검증·생성, AsyncLocalStorage, 쿼리 제외 접근 로그), `config/env.ts`(`loadEnv`). main은 `loadEnv`·운영 JSON 로거, PrismaService는 `loadEnv` 사용. `/health` DB down은 예외 대신 503 상태로 같은 본문. OpenAPI에 `ApiErrorResponse` 추가 → api-client 재생성. `@types/express` 5.0.6 추가. ADR-006, BACKEND 규칙 2줄, `.env.example` NODE_ENV, FEAT-001 오류 형태 참조, AI-LOG 1건.
- 영향: 모든 오류 응답 본문 형태 변경(소비자 없음). `/health` 응답 형태·상태 코드 유지.
- 검증: api 단위 12개 PASS(env 4, 오류·요청 ID 5, health 3), 통합 2개 PASS(실제 PG). 404 쿼리 미노출 테스트가 수정 전 코드에서 실패함을 확인. 운영 모드 실제 기동 — JSON 로그, 접근 로그 쿼리 제외, `/health` 200, 잘못된 DATABASE_URL로 exit 1·비밀값 미출력. `npm run verify` PASS(8/8).
- 주의/롤백: 로그 수집 서비스는 미정(배포 단계). `setup-app.ts`에서 필터·미들웨어 제거로 롤백.

## 2026-10-28 | chore(deps): Dependabot 주간 업데이트, 공개 14일 경과 릴리스만
- Feature: N/A
- 목적: 수동으로 지키던 "공개 직후 버전 회피" 원칙을 자동화하고, 보안 패치가 방치되지 않게 한다.
- 변경: `.github/dependabot.yml`(npm 주간·minor/patch 묶음·PR 최대 5개, github-actions 월간, 둘 다 `cooldown` 14일). standards/HISTORY에 Dependabot PR도 HISTORY 항목 필수(리뷰어가 추가) 명시, OPERATIONS에 의존성 정책 1줄.
- 영향: push 후 GitHub이 매주 PR을 연다. 머지 전 CI와 HISTORY 항목이 필요하다.
- 검증: Prettier 검사. Dependabot 설정 유효성은 push 후 GitHub의 Dependabot 탭에서 확인 필요(미실행).
- 주의/롤백: Dependabot이 PR 브랜치에 사람이 커밋하면 자동 rebase를 멈춘다(충돌 시 `@dependabot recreate`). 파일 삭제로 롤백.

## 2026-10-28 | docs(harness): HARNESS-PLAN을 현재 상태로 갱신, blame 제외 커밋 등록
- Feature: N/A
- 목적: 계획 단계에 머물러 있던 하네스 문서를 실제 구현과 남은 일 기준으로 맞추고, 일괄 포맷 커밋이 `git blame`을 가리지 않게 한다.
- 변경: HARNESS-PLAN 단계별 상태 표·현재 CI 정책(브랜치 보호 미적용 명시). `.git-blame-ignore-revs`(f99f5f3), `prepare`에서 `blame.ignoreRevsFile` 설정.
- 영향: 문서·로컬 git 설정만.
- 검증: `npm run prepare` 후 `git config blame.ignoreRevsFile` 값 확인. pre-commit 실행.
- 주의/롤백: GitHub 웹 blame은 저장소 루트의 같은 파일을 자동 인식한다. revert 후 `git config --unset blame.ignoreRevsFile`.

## 2026-10-28 | feat(api-client): OpenAPI 내보내기, Orval 클라이언트 생성, 명세 불일치 게이트 (Phase 0-2)
- Feature: N/A
- 목적: 웹이 API 응답을 추측하지 않고 생성된 타입·훅만 쓰게 하고, 코드와 명세가 어긋나면 verify에서 막는다(ADR-005).
- 변경: api `createOpenApiDocument` 분리, `openapi-export.ts`(Nest preview 모드, DB 불필요). `packages/api-client`(Orval 8.43.0 react-query+fetch, mutator `apiFetch`, 생성물 커밋, typecheck). 루트 `openapi:generate`(turbo로 api 빌드 → 내보내기 → 생성 → prettier), `openapi:check`(`scripts/check-openapi.sh`, 해시 비교) → verify에 포함. ADR-005, FRONTEND(Next 16.4.3 표기 정정, 클라이언트 규칙)·BACKEND·SETUP·README 갱신, ADR-003에 "위반 예제는 검증 대상 게이트까지 도달" 원칙 추가, AI-LOG 2건.
- 영향: verify가 api 빌드를 포함해 몇 초 늘어남. 웹 소비 코드·QueryClientProvider는 아직 없음(첫 소비 기능에서 정책과 함께 추가). 새 의존성 orval 8.43.0, @tanstack/react-query 5.104.3(peer) — 둘 다 공개 약 2주 경과 버전으로 고정.
- 검증: `npm run verify` PASS(8/8), `npm run build` PASS(3/3). `HealthResponse`에 선택 속성 추가 후 재생성 없이 `openapi:check` exit 1, 복원 후 exit 0. Prisma 생성 코드를 지운 깨끗한 상태에서 `openapi:check` 통과(turbo가 db:generate 선행). 2회 연속 생성 결과 동일(결정적).
- 주의/롤백: Node는 nvm v24.22.1 사용(셸 기본 v24.19.0은 engine-strict로 거부). 생성물 손수정 금지. revert로 롤백.

## 2026-10-28 | docs: D-01(삭제 URL 재저장 → 409 복구 안내)·D-11(임시 사용자 Guard) 결정 반영
- Feature: FEAT-001
- 목적: FEAT-001 구현을 막던 정책 두 가지를 사용자 결정으로 확정한다.
- 변경: OPEN-QUESTIONS D-01·D-11 결정 기록, PRD 비즈니스 규칙 1줄, spec 04 URL 정책 문장 확정, FEAT-001 AC-07 확정·미확정 목록 축소(추적 파라미터·길이 상한, 신규/기존 응답 구분 2건 남음).
- 영향: 문서만. 409 응답은 FEAT-001에서 새 계약으로 추가된다.
- 검증: 문서 전용, pre-commit만 실행.
- 주의/롤백: revert로 롤백.

## 2026-10-28 | docs: FEAT-001 링크 저장 명세 초안, D-10 백오피스·D-11 임시 사용자 식별 등록
- Feature: FEAT-001
- 목적: 첫 도메인 기능의 수용 기준과 미결정을 구현 전에 고정하고, 백오피스 논의를 결정 대기 목록에 남긴다.
- 변경: `docs/features/bookmark-save.md`(Draft, AC-01~07, 미확정 4건), features README 목록, OPEN-QUESTIONS에 D-10(백오피스 범위·시점)·D-11(인증 전 사용자 식별) 추가.
- 영향: 문서만. FEAT-001 구현은 D-01·D-11 결정과 승인 후.
- 검증: 문서 전용, pre-commit만 실행.
- 주의/롤백: 응답 형태·추적 파라미터 목록은 미확정으로 표시(추측 금지). revert로 롤백.

## 2026-10-28 | chore(skill): /task가 현재 git 상태와 기존 파일을 먼저 확인하도록 보강
- Feature: N/A
- 목적: 대화 기억에 의존해 이미 끝난 작업을 다시 계획하고 기존 파일을 덮어쓴 실수의 재발 방지.
- 변경: `.claude/skills/task/SKILL.md`에 0단계(git status·log, HISTORY 파일 직접 확인, 중복 작업이면 보고) 추가, 기존 경로는 읽고 계획·ADR/Feature 번호는 현재 파일 목록 기준 규칙 추가. AI-LOG에 사례 기록.
- 영향: 스킬 정의·문서만.
- 검증: pre-commit(HISTORY·포맷·관련 테스트) 실행. 코드 변경 없어 verify 미실행. 스킬 동작은 다음 `/task` 실행에서 확인 필요.
- 주의/롤백: 이 세션의 중복 ADR 커밋은 push 전이라 reset으로 제거(이력 없음). revert로 롤백.

## 2026-10-26 | fix(ci): postgres 서비스 healthcheck 인자 제거
- Feature: N/A
- 목적: 첫 CI 실행(run 40294677023)이 서비스 컨테이너 생성 단계에서 실패해 이후 단계가 전혀 실행되지 않았다.
- 변경: `--health-cmd 'pg_isready -U keepio'` → `--health-cmd pg_isready`. runner가 따옴표 안 공백을 나눠 `-U`를 docker 옵션으로 해석(`unknown shorthand flag: 'U'`, exit 125).
- 영향: CI 설정만. healthcheck는 접속 수락 여부만 확인(인증 사용자 지정 불필요).
- 검증: 로컬에서 같은 옵션으로 postgres:16 컨테이너 실행해 `healthy` 도달 확인. GitHub Actions 재실행 결과는 push 후 확인(미실행).
- 주의/롤백: 로컬 CI 재현은 GitHub 서비스 컨테이너 단계를 흉내 내지 못한다. revert로 롤백.

## 2026-10-26 | chore(test): 실제 PostgreSQL 통합 테스트와 CI 활성화
- Feature: N/A
- 목적: Phase 0 "NestJS + PostgreSQL 프로젝트 구성"의 3단계. 백엔드 제약을 실제 DB로 검증하는 경로와, 로컬 hook을 우회해도 막히는 최종 게이트(CI)를 갖춘다.
- 변경: api `vitest.int.config.mts`(`*.int.test.ts`만, 파일 순차 실행)·`vitest.int.setup.ts`(`DATABASE_URL_TEST` 필수, DB 이름 `_test` 아니면 거부), `health.int.test.ts`(실제 DB /health 200, baseline 적용 확인). 루트 `test:integration`(turbo, 캐시 없음)·`db:migrate:test`(`PRISMA_TARGET=test`). turbo `globalPassThroughEnv`(DATABASE_URL·DATABASE_URL_TEST·DB_POOL_MAX·PRISMA_TARGET). `prisma.config.ts`는 URL이 없어도 generate 진행. `ci.example.yml` → `ci.yml`(main push·PR, 읽기 권한, 동시 실행 취소, 20분 제한, PR HISTORY 검사, npm ci → verify → db:migrate:test → test:integration → build). SETUP·README 반영.
- 영향: push 시 GitHub Actions 실행 시작(아직 push 안 함). 단위 테스트·verify는 DB 없이 동작.
- 검증: 로컬 `test:integration` 2 passed, 단위 3 passed(분리 확인). dev DB를 `DATABASE_URL_TEST`로 지정하면 setup이 거부. git 추적 파일만 복사한 깨끗한 폴더에서 CI 단계 재현 — `npm ci`·`verify`·`db:migrate:test`·`test:integration`(2 passed)·`build` PASS(Node 24.22.1, 로컬 PG 16 keepio_test). 재현 중 format 누락 3파일과 turbo 환경 변수 차단을 발견해 수정. 환경 변수 없이 verify PASS, migrate는 "Connection url is empty", 통합 테스트는 "DATABASE_URL_TEST is not set"으로 실패 확인. `check-history.py origin/main` OK. GitHub Actions 실제 실행은 미실행(push 전).
- 주의/롤백: CI의 postgres 서비스·Ubuntu 환경은 로컬 재현과 다를 수 있어 첫 실행 결과 확인 필요. 새 DB 환경 변수는 `globalPassThroughEnv`에 추가해야 turbo 작업에 전달된다. revert로 롤백(CI 비활성화).

## 2026-10-26 | chore(db): Prisma 7 + PostgreSQL 16 로컬 DB, /health DB 상태, 개발 환경 문서
- Feature: N/A
- 목적: Phase 0 "NestJS + PostgreSQL 프로젝트 구성"의 2단계. api가 실제 DB에 연결되고, 처음 보는 사람도 설치·실행할 수 있게 한다.
- 변경: `docker-compose.yml`(postgres:16, keepio·keepio_test DB). 로컬 포트를 다른 프로젝트와 겹치지 않는 7710번대로 통일 — web 7710(`--port`), api 7711(기본값·`.env`), DB 127.0.0.1:7712, 루트 `prisma/`(빈 baseline 마이그레이션)·`prisma.config.ts`, `.env.example`. api `PrismaModule`(adapter-pg, `DB_POOL_MAX` 상한, 연결 timeout 5초, 종료 시 `$disconnect`), `/health`가 `SELECT 1`(2초 timeout)로 DB 확인 — up 200 / down 503. main.ts가 루트 `.env`를 있을 때만 로드. 루트 `db:*`·`dev:api`(turbo 경유) 스크립트, turbo `//#db:generate`를 api build·dev·typecheck·test 앞에 실행. 생성 코드는 git·Prettier·ESLint 제외. `docs/SETUP.md`(설치·버전·명령·문제 해결), README·docs/README 링크, ADR-004에 Prisma 결정 추가.
- 영향: `/health` 응답에 `db` 필드 추가(계약 신규, 소비자 없음). api 실행에 DB와 `.env` 필요. 새 의존성 prisma·@prisma/client·@prisma/adapter-pg 7.10.1(11일 경과).
- 검증: `npm run verify` PASS(7/7, 생성 코드 삭제 상태에서 시작해 generate 자동 실행 확인), `npm run build` PASS(3/3), `npm audit` 0건. 단위 테스트 3개(up 200, down 503, OpenAPI) PASS. 실제 기동 — DB up 200 `{"status":"ok","db":"up"}`, 컨테이너 정지 시 503 `{"status":"error","db":"down"}`, 재시작 후 200 자동 복구, SIGTERM 정상 종료. `prisma migrate deploy` dev·test DB 모두 적용, `db:status` up to date. `npm run dev:api`를 생성 코드·dist 없는 상태에서 실행해 /health 200. 포트 변경 후 `db:up`(7712)·`db:status` up to date, `dev:api` 7711 /health 200, `dev:web` 7710 200, CORS `Access-Control-Allow-Origin: http://localhost:7710` 확인. Prisma 엔진 install script 보류 상태에서 generate·migrate 동작 확인. 실제 DB 통합 테스트(`*.int.test.ts`)는 미실행(다음 커밋).
- 주의/롤백: `docker compose down -v`는 로컬 데이터 삭제. baseline 마이그레이션은 `SELECT 1`만 실행. Prisma 8은 RC 단계라 보류. revert 후 `docker compose down`으로 롤백.

## 2026-10-26 | chore(api): NestJS 12 앱 뼈대와 Vitest·ESLint 게이트
- Feature: N/A
- 목적: Phase 0 "NestJS + PostgreSQL 프로젝트 구성"의 1단계. DB 없이 실행·검증 가능한 API 기반을 만들고 기존 게이트(verify, 편집 훅, pre-commit)에 편입한다.
- 변경: `apps/api`(`@keepio/api`, ESM) — `GET /health`, `/docs` OpenAPI, 전역 ValidationPipe(whitelist·forbidNonWhitelisted·transform), `WEB_ORIGIN` 설정 시에만 CORS, `enableShutdownHooks`. Vitest + unplugin-swc, typescript-eslint + 테스트 규칙 + kebab-case 파일·폴더. 편집 훅·pre-commit을 web/api 공통으로 확장. turbo build outputs에 `dist/**`, `.gitignore`·`.prettierignore`에 dist. 루트 `overrides.multer 2.5.0`. ADR-004, AGENTS·README·QUALITY 반영.
- 영향: 신규 패키지만, web 동작 변화 없음. 공유 devDependency 호이스팅으로 typescript-eslint 8.61.1 → 8.71.2, eslint 9.39.4 → 9.39.5(web lint 통과 확인). 기본 포트 3001.
- 검증: `npm run verify` PASS(6/6), `npm run build` PASS(2/2), `npm audit` 0건. api 테스트 2개(health 200, OpenAPI에 /health 포함) PASS. `nest build` 후 기동해 `/health` 200 `{"status":"ok"}`, `/docs` 200, 미존재 경로 404 확인. 편집 훅 pipe-test — api 파일명 위반·`it.only` exit 2, 정상 파일 exit 0. 새 의존성은 배포 7일 이상 버전으로 선택(예외: 보안 수정 multer 2.5.0, 4일).
- 주의/롤백: Nest 12.2.0이 multer 2.4.0(GHSA-q7qp-rjg7-q26m)을 고정해 override 사용, Nest 업데이트 시 제거 검토. `@swc/core` postinstall 보류 상태로 동작 확인. DB·Prisma·통합 테스트·CI 활성화는 다음 커밋(OrbStack 설치 필요). revert로 롤백.

## 2026-10-26 | fix(security): Node 24.22.1 고정, next 16.4.3 및 의존성 취약점 해소
- Feature: N/A
- 목적: apps/api 착수 전 런타임·의존성 보안 기준선을 맞춘다. 2026-10-21 Node.js 보안 릴리스(CVE-2026-111497 Brotli 디코더 OOB write로 RCE, TLS 호스트명 검증·dns NUL 처리 등 10건)가 로컬 v24.19.0에 해당했고, `npm audit`에서 next critical 포함 15건이 나왔다.
- 변경: `.nvmrc`(24.22.1), 루트 `engines.node >=24.22.1 <25`, `.npmrc` `engine-strict=true`. web `next`·`eslint-config-next` 16.2.9 → 16.4.3(exact), `npm audit fix`(--force 없음, major 변경 없음). CI 예시는 `node-version-file: .nvmrc`. 편집 훅 Prettier에 저장소 기준 상대경로를 넘기도록 수정.
- 영향: 웹 런타임 마이너 업그레이드. 이 저장소에서 Node 24.22.1 미만이면 `npm install/ci`가 EBADENGINE으로 실패한다(의도). 회사 등 다른 프로젝트는 nvm으로 별도 버전 유지.
- 검증: `npm audit` 0건. `npm run verify` PASS(3/3), `npm run build` PASS(Node 24.22.1). `npm ci --dry-run`이 24.19.0에서 EBADENGINE 차단, 24.22.1에서 통과 확인. Shai-Hulud/ChainDrop(keyv·flat-cache 등) Wiz IOC 목록 446개와 lockfile 대조 결과 악성 버전 0건, 공개된 파일 IOC(`.claude/setup.mjs`, `.vscode/setup.mjs`, `Math_Symbol.js` 등)·전역 Claude 훅 없음. 훅 수정 전 HISTORY 편집 시 Prettier가 기존 기록을 재포맷해 `check-history.py`가 차단, 수정 후 같은 편집은 추가분만 남음을 확인.
- 주의/롤백: `packageManager`가 `npm@10.9.0`인데 실제는 11.19.1이라 Corepack 사용 시 npm 10(allow-scripts 정책 없음)이 쓰일 수 있다(미조치, AI-LOG 기록). fsevents·unrs-resolver install script는 계속 보류 상태. revert 후 `npm ci`로 롤백.

## 2026-10-26 | chore(test): 테스트 실행 시점·작성 규칙과 토큰 절약 게이트
- Feature: N/A
- 목적: 언제 어떤 테스트를 돌릴지와 작성 규칙을 정하고, AI 컨텍스트에 들어가는 검증 출력을 최소화한다.
- 변경: QUALITY.md에 실행 시점 표·토큰 원칙·작성 규칙 추가. web `test:related`(vitest related, dot reporter, 실패 로그만). verify에 turbo `--output-logs=errors-only`. pre-commit에 staged 관련 테스트 추가, 통과 시 무출력·실패 시 마지막 40줄. `@vitest/eslint-plugin` ~1.5.4로 `.only`/`.skip`/assertion 없는 테스트/중복 제목 금지. AGENTS·FEATURE-TEMPLATE·/finish에 반영. Stop 훅은 토큰 비용 때문에 도입하지 않음.
- 영향: 개발 도구·문서만.
- 검증: probe 테스트로 lint 3건(.only, .skip, expect 없음) error 확인. 실패 테스트를 stage한 커밋이 pre-commit에서 차단(약 1.3초), 통과 시 pre-commit 출력 0바이트 확인 후 probe 삭제. `npm run verify` PASS(3/3).
- 주의/롤백: 플러그인 1.6.x는 TS6 필요(AI-LOG 기록). 관련 테스트가 30초를 넘으면 pre-push로 이동. revert로 롤백.

## 2026-10-26 | docs: AI 협업 하네스 결정(ADR-003)·AI-LOG·포트폴리오 사례 6 추가
- Feature: N/A
- 목적: 오늘 구축한 하네스의 결정 이유와 실제 사례를 기억이 생생할 때 남겨, 출시 품질 근거이자 포트폴리오 증거로 쓴다.
- 변경: ADR-003(게이트 계층, 사람/AI 역할 분담), `docs/qa/AI-LOG.md`(오늘 실제 발생한 5건 + 기능별 지표 표), spec 05 포트폴리오 핵심 사례 6 추가, docs/README·AGENTS에 AI-LOG 기록 규칙, `/finish`에 AI-LOG 기록 단계 추가.
- 영향: 문서·스킬 정의만. spec 05는 사례 목록 1줄 추가(기존 내용 변경 없음).
- 검증: `npm run verify` PASS(3/3). AI-LOG 항목은 이 세션의 HISTORY 기록과 대조해 실제 발생한 것만 기재.
- 주의/롤백: AI-LOG는 기록이 쌓여야 가치가 있다. 지표는 측정값만 기재. revert로 롤백.

## 2026-10-26 | chore: 작업 프로토콜 슬래시 명령 /task·/feature·/finish
- Feature: N/A
- 목적: AGENTS.md의 "계획 → 승인 → 구현 → 검증 → HISTORY → 커밋" 흐름을 매번 지시하지 않고 명령 하나로 재현한다.
- 변경: `.claude/skills/{task,feature,finish}/SKILL.md` 추가(사용자 호출 전용, 단계별 허용 도구 제한: /task 읽기 전용, /feature는 docs/features만 수정, /finish는 verify·build·docs 수정만 자동 허용하고 git add/commit은 확인 필요). AGENTS·README에 흐름 명시.
- 영향: 개발 도구·문서만.
- 검증: `npm run verify` PASS(3/3). 이 커밋은 /finish 절차(범위 확인 → verify → HISTORY → 커밋)를 수동으로 따라 작성. 명령 자체의 실행은 미실행(새 세션에서 스킬 목록이 로드된 뒤 확인 필요).
- 주의/롤백: 명령 정의는 프롬프트라 결과가 매번 같지 않을 수 있다. 실제 사용에서 어긋난 점은 SKILL.md에 반영한다. revert로 롤백.

## 2026-10-26 | chore: Claude Code 편집 훅·권한 허용 목록·git pre-commit 연결
- Feature: N/A
- 목적: AI가 파일을 고치는 즉시 포맷·린트 피드백을 받고, 커밋 시 HISTORY·포맷 검사가 자동으로 돌게 해 문서 규칙 의존을 줄인다.
- 변경: `.claude/settings.json`(PostToolUse Edit|Write|MultiEdit 훅, verify/lint/typecheck/test/format/build·git 조회·check-history 허용), `.claude/hooks/post-edit.sh`(편집 파일 1개 Prettier, apps/web ts/tsx/mjs ESLint 위반 시 exit 2로 피드백), `.githooks/pre-commit`(check-history + staged Prettier 검사), 루트 `prepare`로 `core.hooksPath` 설정. AGENTS/QUALITY/README에 자동 게이트 명시.
- 영향: 개발 도구만. 런타임 코드 변경 없음. 클론 후 `npm install` 시 git hook 경로가 바뀐다.
- 검증: 훅 스크립트 pipe-test — 정상 파일 exit 0, 색상 리터럴 파일은 포맷 수정 + ESLint error로 exit 2, 저장소 밖 파일 무시. 세션 내 실제 Edit로 공백을 넣어 훅이 자동 복원(diff 0) 확인. HISTORY 없는 커밋이 pre-commit에서 차단됨을 확인. 포맷이 틀린 임시 파일을 stage한 커밋도 차단됨을 확인 후 제거. `npm run verify` PASS.
- 주의/롤백: 한글 경로에서 ESLint 절대경로가 "outside of base path"로 무시되는 문제가 있어 apps/web 기준 상대경로로 전달. hook은 `--no-verify`로 우회 가능하므로 CI가 최종 기준. 롤백: revert 후 `git config --unset core.hooksPath`.

## 2026-10-26 | chore(lint): 문서 규칙을 ESLint로 강제 (feature 경계·네이밍·색상)
- Feature: N/A
- 목적: AGENTS/FRONTEND/DESIGN의 규칙을 문서 요청이 아니라 기계적 게이트로 바꿔 AI·사람의 위반을 verify에서 차단한다.
- 변경: `apps/web/eslint.config.mjs`에 (1) `@/features/<x>/<내부>` import·feature 밖 `../../` 상대 경로·shared→features import 금지(no-restricted-imports) (2) features/shared의 tsx PascalCase, `use*.ts` camelCase, 나머지 ts kebab-case, 폴더 kebab-case(eslint-plugin-check-file 3.3.2 추가) (3) hex/rgb/hsl/oklch 리터럴과 Tailwind 임의 색상 금지(no-restricted-syntax). AGENTS에 lint 강제 표시와 eslint-disable 우회 금지 추가, FRONTEND/DESIGN에 강제 범위와 미강제 범위 명시.
- 영향: 개발 도구만. 현재 코드에 위반 없음.
- 검증: 임시 probe 파일로 위반 9건(폴더명, ts·tsx 파일명, 내부 import, 상대 경로 탈출, shared→feature, 색상 리터럴 3종) 모두 error 확인, 규칙 준수 파일(useProbe.ts, format-label.ts, ProbeCard.tsx/.test.tsx, index import)은 통과 확인 후 probe 삭제. `npm run verify` PASS(3/3).
- 주의/롤백: Tailwind 팔레트 유틸리티(`text-red-500`), 간격/반경/z-index, CSS 파일, `app/` 폴더명은 미강제. feature 내부 2단계 이상 중첩 폴더에서는 `../../`가 막히므로 필요 시 규칙 조정. revert로 롤백.

## 2026-10-26 | refactor: ADR-002 반영 — packages/core와 FSD 폴더 제거
- Feature: N/A
- 목적: ADR-002 결정(기능 단위 구조, RN 공유용 core 제거)을 코드에 반영해 문서와 구조를 일치시킨다. 다음 단계의 import 경계 린트가 이 구조를 기준으로 한다.
- 변경: `packages/core`(theme.ts 포함), `apps/web/src/{views,widgets,shared/ui}` 삭제. web의 core 의존성·tsconfig paths·transpilePackages 제거, page.tsx의 core import 확인 코드 제거. features/shared README를 FRONTEND.md 참조로 교체. globals.css를 토큰 원본으로 명시, layout 설명을 v0.3 태그라인으로 갱신. 루트 workspaces의 `packages/*`는 spec 03의 향후 패키지용으로 유지.
- 영향: 웹 화면 변화 없음(빈 페이지, sr-only 텍스트 유지). 토큰 값 변화 없음.
- 검증: `npm run verify` PASS(format:check, lint/typecheck/test 3/3). `npm run build` PASS(`/`, `/_not-found` 정적 생성). allow-scripts 보류 상태에서도 빌드 성공 확인.
- 주의/롤백: 삭제 파일은 이 커밋의 부모에서 복원 가능. revert로 롤백.

## 2026-10-26 | style: Prettier 일괄 적용
- Feature: N/A
- 목적: 이후 diff에 서식 변경이 섞이지 않도록 기존 파일을 한 번에 정렬한다.
- 변경: 27개 파일(문서 표 정렬·JSON 예시 공백, globals.css, turbo.json, CI 예시). 의미 변경 없음. HISTORY.md는 불변 규칙 때문에 포맷 대상에서 제외.
- 영향: 서식만. `git blame` 시 이 커밋은 건너뛰어도 된다.
- 검증: `npm run verify` PASS(format:check 통과, turbo lint/typecheck/test 4/4).
- 주의/롤백: revert로 롤백. 추후 `.git-blame-ignore-revs`에 등록 고려.

## 2026-10-26 | chore: verify 단일 완료 게이트와 Prettier 도입
- Feature: N/A
- 목적: AI·사람·CI가 같은 명령 하나로 완료를 판정하게 한다. 문서 규칙("검증 후 보고")을 실행 가능한 게이트로 바꾸는 첫 단계.
- 변경: 루트 `verify`(format:check → turbo lint/typecheck/test), `typecheck`, `format`, `format:check` 스크립트. web `typecheck`(next typegen + tsc), core `typecheck`. turbo `typecheck` 태스크. Prettier + tailwind 클래스 정렬 플러그인 설정. CI 예시를 verify 기준으로 수정. AGENTS/QUALITY/README에 verify 명시.
- 영향: 개발 도구만. 런타임 코드 변경 없음. 기존 파일 재포맷은 다음 커밋에서 분리.
- 검증: `npx turbo run lint typecheck test` PASS(4/4, web 테스트 1개). 타입 오류 파일을 임시로 넣어 typecheck 실패(TS2322) 확인 후 제거. `npm run verify`는 재포맷 전이라 format:check 실패가 예상되어 다음 커밋에서 실행.
- 주의/롤백: `npm install` 시 sharp·unrs-resolver 등 install script가 npm allow-scripts 정책으로 보류됨(현재 검사는 영향 없음, 빌드 시 확인 필요). revert로 롤백.

## 2026-10-26 | docs: v0.3 스펙과 AI 하네스로 문서 체계 재정비
- Feature: N/A
- 목적: 이전 기획(Spring/FSD/중첩 컬렉션)과 v0.3 스펙이 공존해 원본이 불분명했다. 스펙 원본과 AI 작업 규칙을 하나로 정한다(ADR-001).
- 변경: `docs/spec`(01~05), `docs/prompts`(06~07), `docs/standards`, ADR-001/002, Feature·Task 템플릿, OPEN-QUESTIONS, QA·HISTORY 문서, `scripts/check-history.py`, CI 예시 추가. PROJECT/ARCHITECTURE/TECH_STACK/STYLING 삭제. AGENTS/CLAUDE/README 갱신, globals.css 주석 참조 수정.
- 영향: 문서 전용. 코드 동작 변경 없음(CSS 주석 1줄).
- 검증: `python3 scripts/check-history.py` 실행. lint/test/build 미실행(코드 변경 없음).
- 주의/롤백: 삭제한 이전 문서는 `afd3cbd`에서 복원 가능. ADR-002의 폴더 정리는 아직 미반영.
