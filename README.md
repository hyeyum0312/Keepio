# keepio

여기저기서 본 링크를 한곳에 저장하고, 카테고리로 정리하고, 주제별 버킷으로 묶어 비교하는 웹 서비스. 스펙은 [docs/spec/](docs/spec/), 문서 목차는 [docs/README.md](docs/README.md).

## 지금 할 수 있는 것

웹 MVP를 구현하는 중이에요(목표 2026-12-31, [ADR-013](docs/decisions/ADR-013-web-first-release.md)). 기능별 상태는 [Feature 목록](docs/features/README.md)에 있어요.

- **가입·로그인**: 이메일/비밀번호, Google·Kakao 로그인과 계정 연결. Access Token은 메모리에, Refresh Token은 회전하는 HttpOnly 쿠키에 둬요.
- **링크 저장**: URL을 정규화해서 같은 링크는 한 번만 저장해요. 저장하면 제목·썸네일·사이트 아이콘을 서버가 받아 와요. 제목 수정, 태그, 즐겨찾기(★)도 있어요.
- **정리**: 홈에서 최근 저장한 링크를 한 장씩 보며 카테고리를 정해요. 카테고리 만들기·고정·이름 바꾸기·합치기, 여러 링크의 카테고리를 한 번에 바꾸기도 돼요.
- **버킷**: 주제별로 링크를 모아 버킷 안에서만 순서를 정하고, 링크마다 버킷 메모를 달고, 2~4개를 나란히 비교해요.
- **휴지통**: 지운 링크 복구와 휴지통 비우기.

아직 없는 것: 공유 페이지 발행, 모바일 앱, 배포. 배포 호스팅은 정하는 중이에요([D-12](docs/OPEN-QUESTIONS.md)). 그래서 지금은 로컬에서 실행해 볼 수 있어요.

## 직접 해결한 문제

**1. 토큰 갱신이 동시에 겹칠 때 로그아웃되는 문제**
화면 여러 곳이 동시에 401을 받으면 refresh 요청이 여러 번 나가요. 그런데 서버는 같은 쿠키의 회전을 한 번만 허용해서, 경쟁에서 진 요청은 401이 되고 사용자는 로그아웃돼요. 그래서 진행 중인 갱신 하나를 모두가 함께 기다리게 했고, 원래 요청은 한 번만 다시 보내도록 제한해 무한 반복을 막았어요. ([refresh-session.ts](apps/web/src/features/auth/model/refresh-session.ts), [auth-fetch.ts](apps/web/src/features/auth/model/auth-fetch.ts))

**2. 같은 URL을 동시에 저장하면 중복이 생기는 문제**
"먼저 조회하고 없으면 넣기"만으로는 동시에 들어온 요청 사이에 틈이 생겨요. 그래서 중복 방지를 DB 제약에 맡겼고, 통합 테스트에서는 요청 100개가 모두 사전 조회 지점에 도착한 뒤 함께 INSERT하도록 맞춰서 매번 실제 경합을 만들어 검증했어요. 그 결과 활성 북마크는 1개이고 모든 응답의 ID가 같아요. ([bookmarks.int.test.ts](apps/api/src/bookmarks/bookmarks.int.test.ts))

**3. 사용자가 준 URL을 서버가 받아 올 때의 SSRF**
서버가 제목과 썸네일을 받아 오려면 사용자가 준 주소로 요청을 보내야 해요. 이걸 막지 않으면 내부망을 들여다보는 통로가 될 수 있어요. 그래서 http·https만 허용하고, 리다이렉트는 매 단계 다시 검사해요. 연결 직전에 DNS 결과로 판정해서 DNS rebinding을 막고, 시간·응답 크기에 상한을 두고, 압축 응답은 받지 않아요. ([safe-fetch.ts](apps/api/src/bookmarks/lib/safe-fetch.ts))

## 구조

- `apps/web`: Next.js 16 + TanStack Query. 기능 단위 폴더([ADR-002](docs/decisions/ADR-002-feature-first-structure.md)).
- `apps/api`: NestJS 12 + Prisma 7 + PostgreSQL 16. 공통 오류 응답·요청 ID·로그([ADR-006](docs/decisions/ADR-006-api-error-logging-env.md)).
- `packages/api-client`: API의 OpenAPI 문서에서 Orval로 만든 훅과 타입([ADR-005](docs/decisions/ADR-005-orval-tanstack-query.md)). 손으로 고치지 않고 `npm run openapi:generate`로 다시 만들어요. CI가 OpenAPI와 클라이언트가 어긋나지 않았는지 검사해요.
- 설치·실행: [docs/SETUP.md](docs/SETUP.md)

## 명령어 (루트, turbo)

| 목적                                             | 명령어                                                                            |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| 설치                                             | `npm install`                                                                     |
| 개발 서버                                        | `npm run dev` (web만: `npm run dev:web`, api만: `npm run dev:api`)                |
| 로컬 DB                                          | `npm run db:up` / `db:down` / `db:deploy` / `db:migrate` ([SETUP](docs/SETUP.md)) |
| 완료 판정 (포맷·OpenAPI 동기화·린트·타입·테스트) | `npm run verify`                                                                  |
| DB 통합 테스트                                   | `npm run db:migrate:test && npm run test:integration`                             |
| 빌드 / 린트 / 타입 / 테스트                      | `npm run build` / `npm run lint` / `npm run typecheck` / `npm run test`           |
| 포맷 적용                                        | `npm run format`                                                                  |

특정 워크스페이스만: `npm run <script> --workspace=@keepio/web`

## AI 협업

1. 에이전트는 [AGENTS.md](AGENTS.md)를 먼저 읽는다. Claude는 [CLAUDE.md](CLAUDE.md) 진입점을 사용.
2. 새 기능은 [docs/features/FEATURE-TEMPLATE.md](docs/features/FEATURE-TEMPLATE.md)로 먼저 명세한다.
3. 매 커밋 [docs/HISTORY.md](docs/HISTORY.md)를 최신순으로 갱신한다. `npm install` 후 git pre-commit이 형식과 staged 파일 포맷을 검사한다.
4. 작업 흐름: `/task <요청>` → `/feature <이름>`(새 기능) → 구현 → `/finish`.
5. Claude Code 설정은 [.claude/settings.json](.claude/settings.json): 편집 시 Prettier·ESLint 훅, 안전한 명령 허용 목록.
