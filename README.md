# keepio

여기저기서 본 링크를 한곳에 모아 두는 북마크 서비스입니다. 저장한 링크는 카테고리로 정리하고, 주제별 버킷으로 묶어 나란히 비교할 수 있습니다.

스펙은 [docs/spec/](docs/spec/)에, 문서 전체 목차는 [docs/README.md](docs/README.md)에 있습니다.

## 지금 할 수 있는 것

지금은 웹 MVP를 만들고 있습니다. 목표일은 2026년 12월 31일이고, 앱보다 웹을 먼저 내기로 했습니다([ADR-013](docs/decisions/ADR-013-web-first-release.md)). 기능별 진행 상태는 [Feature 목록](docs/features/README.md)에서 볼 수 있습니다.

- **가입·로그인**: 이메일/비밀번호와 Google·Kakao 로그인을 지원하고, 계정끼리 연결도 됩니다. Access Token은 메모리에만 두고, Refresh Token은 매번 회전하는 HttpOnly 쿠키에 담습니다.
- **링크 저장**: URL을 정규화하기 때문에 같은 링크는 한 번만 저장됩니다. 제목·썸네일·사이트 아이콘은 저장한 뒤 서버가 알아서 받아 옵니다. 제목 수정, 태그, 즐겨찾기(★)도 있습니다.
- **정리**: 홈에서 최근에 저장한 링크를 한 장씩 넘기며 카테고리를 정합니다. 카테고리는 만들고, 고정하고, 이름을 바꾸고, 합칠 수 있습니다. 여러 링크의 카테고리를 한 번에 바꾸는 것도 됩니다.
- **버킷**: 주제별로 링크를 모으는 공간입니다. 버킷 안에서만 쓰는 순서와 링크별 메모를 따로 두고, 링크 2~4개를 나란히 놓고 비교할 수 있습니다.
- **휴지통**: 지운 링크를 되살리거나 휴지통을 비웁니다.

아직 없는 것도 있습니다. 공유 페이지 발행, 모바일 앱, 그리고 운영 배포입니다. 운영 호스팅은 아직 정하는 중입니다([D-12](docs/OPEN-QUESTIONS.md)). 그 전까지는 `dev` 브랜치만 Vercel(web) + Render(api) + Neon(DB) 조합으로 테스트 배포해서 지인들과 써 보고 있습니다([SETUP 10장](docs/SETUP.md#10-테스트-배포-dev-지인-공유용)). 직접 돌려 보고 싶다면 로컬에서 띄우시면 됩니다.

## 직접 부딪혀서 해결한 문제

만들면서 막혔던 지점 중 세 가지를 남겨 둡니다.

### 1. 토큰 갱신이 겹치면 사용자가 로그아웃됐습니다

401을 받으면 refresh를 보내는 것까지는 단순합니다. 문제는 화면 여러 곳이 동시에 401을 받을 때였습니다. refresh 요청이 여러 개 나가는데, 서버는 같은 쿠키의 회전을 한 번만 허용합니다. 결국 경쟁에서 진 요청은 401을 받고, 사용자는 아무것도 안 했는데 로그아웃됩니다.

그래서 진행 중인 갱신은 하나만 두고, 나머지 요청은 그 하나를 함께 기다리게 바꿨습니다. 원래 요청은 딱 한 번만 다시 보내도록 제한해서 무한 반복도 막았습니다.

→ [refresh-session.ts](apps/web/src/features/auth/model/refresh-session.ts), [auth-fetch.ts](apps/web/src/features/auth/model/auth-fetch.ts)

### 2. 같은 URL을 동시에 저장하면 중복이 생겼습니다

"먼저 조회해 보고, 없으면 넣는다"는 방식은 요청이 하나씩 들어올 때만 안전합니다. 동시에 들어오면 조회와 INSERT 사이에 틈이 생기고, 중복은 그 틈으로 끼어듭니다.

그래서 중복 방지는 애플리케이션 코드가 아니라 DB 제약에 맡겼습니다. 정작 까다로웠던 건 검증이었는데요, 요청 100개를 그냥 쏘기만 하면 운 좋게 순서대로 처리돼서 테스트가 통과해 버릴 수 있습니다. 그래서 통합 테스트에서는 요청 100개가 모두 사전 조회 지점에 도착할 때까지 기다렸다가 한꺼번에 INSERT하도록 맞췄습니다. 이렇게 하면 매번 진짜 경합이 만들어집니다.

결과는 활성 북마크 1개, 그리고 100개 응답 모두 같은 ID였습니다.

→ [bookmarks.int.test.ts](apps/api/src/bookmarks/bookmarks.int.test.ts)

### 3. 사용자가 준 URL을 서버가 열면 SSRF 통로가 됩니다

제목과 썸네일을 받아 오려면 서버가 사용자가 준 주소로 직접 요청을 보내야 합니다. 여기를 그냥 열어 두면 서버가 내부망을 들여다보는 통로가 될 수 있습니다.

그래서 막을 수 있는 길은 다 막았습니다.

- http·https만 허용합니다.
- 리다이렉트는 단계마다 다시 검사합니다.
- 연결 직전의 DNS 결과로 판정해서 DNS rebinding을 막습니다.
- 응답 시간과 크기에 상한을 둡니다.
- 압축 응답은 받지 않습니다.

→ [safe-fetch.ts](apps/api/src/bookmarks/lib/safe-fetch.ts)

돌아보면 세 문제 모두 같은 질문에서 출발했습니다. **"동시에 들어오면?", "이상한 값이 들어오면?"을 먼저 물어봐야 합니다.**

## 구조

모노레포이고, 크게 세 덩어리로 나뉩니다.

- `apps/web`: Next.js 16 + TanStack Query입니다. 폴더는 기능 단위로 나눴습니다([ADR-002](docs/decisions/ADR-002-feature-first-structure.md)).
- `apps/api`: NestJS 12 + Prisma 7 + PostgreSQL 16입니다. 오류 응답 형식, 요청 ID, 로그를 공통으로 맞췄습니다([ADR-006](docs/decisions/ADR-006-api-error-logging-env.md)).
- `packages/api-client`: API의 OpenAPI 문서에서 Orval로 생성한 훅과 타입입니다([ADR-005](docs/decisions/ADR-005-orval-tanstack-query.md)). 손으로 고치지 않고 `npm run openapi:generate`로 다시 만듭니다. OpenAPI와 클라이언트가 어긋나면 CI에서 걸립니다.

설치와 실행 방법은 [docs/SETUP.md](docs/SETUP.md)에 정리해 두었습니다.

## 명령어

모두 루트에서 turbo로 실행합니다.

| 목적                                             | 명령어                                                                            |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| 설치                                             | `npm install`                                                                     |
| 개발 서버                                        | `npm run dev` (web만: `npm run dev:web`, api만: `npm run dev:api`)                |
| 로컬 DB                                          | `npm run db:up` / `db:down` / `db:deploy` / `db:migrate` ([SETUP](docs/SETUP.md)) |
| 완료 판정 (포맷·OpenAPI 동기화·린트·타입·테스트) | `npm run verify`                                                                  |
| DB 통합 테스트                                   | `npm run db:migrate:test && npm run test:integration`                             |
| 빌드 / 린트 / 타입 / 테스트                      | `npm run build` / `npm run lint` / `npm run typecheck` / `npm run test`           |
| 포맷 적용                                        | `npm run format`                                                                  |

특정 워크스페이스만 돌리려면 `npm run <script> --workspace=@keepio/web`처럼 씁니다.

## AI와 함께 작업하는 방식

이 저장소는 AI 에이전트와 같이 작업합니다. 그래서 몇 가지 규칙을 정해 두었습니다.

1. 에이전트는 [AGENTS.md](AGENTS.md)부터 읽습니다. Claude는 [CLAUDE.md](CLAUDE.md)를 진입점으로 씁니다.
2. 새 기능은 코드보다 명세가 먼저입니다. [docs/features/FEATURE-TEMPLATE.md](docs/features/FEATURE-TEMPLATE.md)로 먼저 적습니다.
3. 커밋할 때마다 [docs/HISTORY.md](docs/HISTORY.md)를 최신순으로 갱신합니다. `npm install` 후에는 git pre-commit이 형식과 staged 파일 포맷을 검사합니다.
4. 작업 흐름은 `/task <요청>` → `/feature <이름>`(새 기능일 때) → 구현 → `/finish`입니다.
5. Claude Code 설정은 [.claude/settings.json](.claude/settings.json)에 있습니다. 파일을 고치면 Prettier·ESLint 훅이 돌고, 안전한 명령만 허용 목록에 올려 두었습니다.
