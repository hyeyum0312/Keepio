# 개발 환경 설정 (백엔드 중심)

처음 클론한 Mac에서 api를 띄우기까지 필요한 것과, 매일 쓰는 명령어를 정리한다. 명령어는 모두 **저장소 루트**에서 실행한다.

## 1. 구성 한눈에 보기

```text
브라우저/앱 ──HTTP──> apps/api (NestJS, :7711) ──Prisma──> PostgreSQL (Docker 컨테이너, :7712)
```

| 이름                  | 역할                                                                          |
| --------------------- | ----------------------------------------------------------------------------- |
| **Node.js**           | JavaScript/TypeScript 실행기. web과 api 모두 이 위에서 돈다                   |
| **nvm**               | Node 버전 관리자. 프로젝트마다 다른 Node 버전을 쓸 수 있게 해 준다            |
| **NestJS**            | API 서버 프레임워크. `apps/api`                                               |
| **PostgreSQL**        | 데이터베이스. 내 Mac에 직접 설치하지 않고 Docker 컨테이너로 띄운다            |
| **Docker (OrbStack)** | 컨테이너 실행기. OrbStack은 Mac용 Docker 실행 앱(Docker Desktop 대체, 가벼움) |
| **Prisma**            | DB 스키마 정의·마이그레이션·타입이 있는 DB 클라이언트                         |

## 2. 버전

버전이 어디에 고정돼 있는지도 함께 적는다. 올릴 때는 그 파일을 바꾼다.

| 도구                | 버전                 | 고정 위치                                    |
| ------------------- | -------------------- | -------------------------------------------- |
| Node.js             | **24.22.1** (24 LTS) | `.nvmrc`, `package.json`의 `engines`         |
| npm                 | 11.x (Node에 포함)   | -                                            |
| PostgreSQL          | 16                   | `docker-compose.yml`, CI 예시                |
| NestJS              | 12.2.0               | `apps/api/package.json`                      |
| Prisma              | 7.10.1               | 루트 `package.json`(CLI), `apps/api`(client) |
| TypeScript / Vitest | 5.9 / 4.1            | `package-lock.json`                          |
| Next.js             | 16.4.3               | `apps/web/package.json`                      |

- Node 24.22.1 미만이면 `npm install`이 `EBADENGINE`으로 **일부러 실패**한다(`.npmrc`의 `engine-strict`). 2026-10-21 Node 보안 릴리스(CVE-2026-111497) 대응이다.
- 새 의존성은 배포 후 7일 이상 지난 버전을 고른다(공급망 공격 대비). 보안 수정은 예외.
- 도구 선택 이유: [ADR-004](decisions/ADR-004-api-toolchain.md)

## 3. 처음 한 번만: 설치

### 3-1. Homebrew

macOS 패키지 관리자. 없으면 [brew.sh](https://brew.sh)의 설치 명령을 실행한다. 확인: `brew --version`

### 3-2. nvm + Node

```bash
brew install nvm                      # 이미 ~/.nvm이 있으면 생략
nvm install 24.22.1
nvm alias default 24.22.1             # 새 터미널의 기본 버전
node -v                               # v24.22.1
```

다른 프로젝트가 다른 버전을 쓰면 그 폴더에서 `nvm use <버전>`. 이 저장소에서는 `nvm use`만 치면 `.nvmrc`를 읽는다.

선택: 폴더에 들어가면 자동 전환 — `~/.zshrc`에 추가

```bash
autoload -U add-zsh-hook
load-nvmrc() { [ -f .nvmrc ] && nvm use --silent; }
add-zsh-hook chpwd load-nvmrc
load-nvmrc
```

### 3-3. OrbStack (Docker)

```bash
brew install --cask orbstack
open /Applications/OrbStack.app       # 최초 1회 실행해 초기 설정(Docker 선택). `open -a OrbStack`이 앱을 못 찾을 때도 이 경로로 연다
docker --version                      # 확인. 설정 후 새 터미널 창에서
```

### 3-4. 저장소 준비

```bash
nvm use
npm install                           # 의존성 설치 + git hook 연결
cp .env.example .env                  # 로컬 환경 변수. .env는 커밋되지 않는다
cp apps/web/.env.example apps/web/.env.local   # web(API 주소). 운영 빌드에 필수
npm run db:up                         # PostgreSQL 컨테이너 시작
npm run db:deploy                     # 마이그레이션 적용
npm run dev:api                       # api 실행 (Prisma client 생성 포함)
```

다른 터미널에서 확인:

```bash
curl localhost:7711/health            # {"status":"ok","db":"up"}
open http://localhost:7711/docs       # API 문서(OpenAPI)
```

`npm install` 때 `install-scripts ... not yet covered by allowScripts` 경고가 나온다. npm이 패키지 설치 스크립트를 기본으로 보류하는 정책이고, 현재 보류된 것(prisma, @swc/core, @scarf/scarf 등) 없이도 정상 동작함을 확인했다. **승인(`npm install-scripts approve`)하지 않는다.**

## 4. 매일 쓰는 명령어

### 개발 시작 순서

재부팅하거나 OrbStack을 끈 뒤에는 DB도 꺼져 있다. 앱을 띄우기 전에 DB부터 켠다. 한 줄씩 실행한다(OrbStack이 뜨기 전에 `docker`를 부르면 실패한다).

```bash
open /Applications/OrbStack.app       # Docker 엔진 켜기 (이미 켜져 있으면 생략)
docker --version                      # docker 명령이 잡히는지 확인
npm run db:up                         # PostgreSQL 컨테이너 시작 (localhost:7712)
npm run db:deploy                     # 아직 적용 안 된 마이그레이션 적용
npm run dev:api                       # api (다른 터미널에서 npm run dev:web)
```

| 하고 싶은 것                             | 명령어                                                  |
| ---------------------------------------- | ------------------------------------------------------- |
| DB 켜기 / 끄기                           | `npm run db:up` / `npm run db:down` (데이터는 유지)     |
| api 개발 서버 (코드 수정 시 재시작)      | `npm run dev:api` → 종료는 `Ctrl+C`                     |
| web 개발 서버                            | `npm run dev:web`                                       |
| 완료 판정 (포맷·린트·타입·테스트)        | `npm run verify`                                        |
| 빌드                                     | `npm run build`                                         |
| API 명세·클라이언트 재생성 (api 변경 후) | `npm run openapi:generate`                              |
| api 테스트만                             | `npm run test --workspace=@keepio/api`                  |
| 통합 테스트 (실제 DB, `keepio_test`)     | `npm run db:migrate:test` → `npm run test:integration`  |
| 마이그레이션 상태                        | `npm run db:status`                                     |
| DB 직접 들여다보기 (psql)                | `docker compose exec postgres psql -U keepio -d keepio` |

## 5. DB 스키마를 바꿀 때

1. `prisma/schema.prisma`에 모델을 추가·수정한다.
2. `npm run db:migrate -- --name <변경-이름>` → `prisma/migrations/`에 SQL이 생기고 로컬 DB에 적용된다.
3. 생성된 `migration.sql`을 읽어 본다(특히 컬럼 삭제·이름 변경은 데이터 손실 위험).
4. 마이그레이션 폴더를 코드와 함께 커밋한다. 이미 커밋된 마이그레이션은 수정하지 않고 새로 만든다.

규칙: [standards/BACKEND.md](standards/BACKEND.md), 테이블 설계: [spec/04](spec/04-DATABASE-API.md)

## 6. 환경 변수 (`.env`)

| 변수                                      | 의미                                                                                    | 로컬 기본값                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------ |
| `DATABASE_URL`                            | 개발 DB 주소                                                                            | `...@localhost:7712/keepio`          |
| `DATABASE_URL_TEST`                       | 통합 테스트 DB 주소(개발 DB와 분리)                                                     | `.../keepio_test`                    |
| `DB_POOL_MAX`                             | DB 커넥션 수 상한                                                                       | `10`                                 |
| `PORT`                                    | api 포트                                                                                | `7711`                               |
| `WEB_ORIGIN`                              | CORS 허용 web 주소(없으면 CORS 끔). 메일 링크·쿠키 요청 Origin 검사에도 쓴다. 운영 필수 | `http://localhost:7710`              |
| `JWT_SECRET`                              | Access Token 서명 키(32바이트 이상). 모든 환경 필수, 기본값 없음                        | `openssl rand -base64 48`로 생성     |
| `RESEND_API_KEY`                          | 메일 발송 키. 운영 필수. 개발은 링크를 콘솔에 출력                                      | (비움)                               |
| `MAIL_FROM`                               | 발신 주소. 운영 필수                                                                    | (비움)                               |
| `TRUST_PROXY_HOPS`                        | 믿을 앞단 프록시 수(요청 제한의 IP 판별). 프록시 뒤에서만 1 이상                        | `0`                                  |
| `GOOGLE_CLIENT_ID`·`GOOGLE_CLIENT_SECRET` | Google 로그인(웹 애플리케이션 클라이언트). 둘 다 있어야 켜짐                            | (비움)                               |
| `KAKAO_CLIENT_ID`·`KAKAO_CLIENT_SECRET`   | Kakao 로그인(REST API 키·Client Secret, OIDC 활성화). 둘 다 있어야 켜짐                 | (비움)                               |
| `ANTHROPIC_API_KEY`                       | AI로 한 번에 정리(FEAT-021). 비우면 꺼짐, 넣으면 쓴 만큼 요금                           | (비움)                               |
| `AI_FAKE`                                 | `true`면 실제 AI 대신 가짜 제안(요금 없음). 운영에서는 서버가 시작하지 않음             | (비움)                               |
| `API_ORIGIN`                              | 소셜 로그인 콜백 주소의 기준. 운영에서 소셜 로그인을 켜면 필수                          | `http://localhost:7711`(비우면 자동) |

`.env.example`의 비밀번호는 로컬 컨테이너 전용이다. 실제 비밀값은 `.env`에도 커밋하지 않고, 운영은 배포 환경의 환경 변수로 넣는다.

## 7. 포트

회사 등 다른 프로젝트가 흔히 쓰는 3000번대·5432와 겹치지 않도록 keepio는 **7710번대**를 쓴다. 새 서비스(worker 등)도 7713부터 이어서 쓴다.

| 포트 | 무엇                | 비고                                         |
| ---- | ------------------- | -------------------------------------------- |
| 7710 | web (Next.js)       | `apps/web` dev/start 스크립트의 `--port`     |
| 7711 | api (NestJS)        | `PORT`로 변경                                |
| 7712 | PostgreSQL (Docker) | `docker-compose.yml`. 컨테이너 안에서는 5432 |

## 8. 테스트와 CI

| 종류        | 파일            | 대상 DB                                            | 실행                                              |
| ----------- | --------------- | -------------------------------------------------- | ------------------------------------------------- |
| 단위 테스트 | `*.test.ts`     | 없음(DB는 가짜로 대체)                             | `npm run verify`에 포함, 커밋 시 관련 테스트 자동 |
| 통합 테스트 | `*.int.test.ts` | `DATABASE_URL_TEST` (이름이 `_test`로 끝나야 실행) | `npm run test:integration`                        |

- 통합 테스트 전에 테스트 DB에 마이그레이션을 적용한다: `npm run db:migrate:test`.
- `dev`에 push하면 `.github/workflows/ci.yml`이 깨끗한 환경에서 HISTORY 검사 → `npm ci → verify → db:migrate:test → test:integration → build`를 전체 실행한다. PR(승격·Dependabot)은 바뀐 패키지만 검사한다. CI가 최종 기준이고, 실패하면 먼저 고친다. 브랜치 규칙: `docs/standards/BRANCHING.md`.
- turbo는 선언하지 않은 환경 변수를 작업에 넘기지 않는다. api가 읽는 새 환경 변수를 만들면 `turbo.json`의 `globalPassThroughEnv`에도 추가한다.

## 9. 문제 해결

| 증상                                                         | 원인 / 해결                                                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `npm install`이 `EBADENGINE`                                 | Node 버전이 낮다 → `nvm use` (없으면 `nvm install`)                                          |
| `/health`가 503 `{"db":"down"}`                              | DB 컨테이너가 꺼짐 → `npm run db:up`. OrbStack 앱이 실행 중인지 확인                         |
| `Cannot find module …/generated/prisma/client.js`            | Prisma client 미생성 → `npm run db:generate` (turbo로 실행하는 명령은 자동 생성)             |
| `NEXT_PUBLIC_API_BASE_URL is required in production` (build) | web 운영 빌드에 API 주소가 없다 → `cp apps/web/.env.example apps/web/.env.local`             |
| `DATABASE_URL is not set` / `Connection url is empty`        | `.env`가 없다 → `cp .env.example .env`                                                       |
| `EADDRINUSE :7711`                                           | api가 이미 떠 있다 → 기존 터미널에서 `Ctrl+C`, 또는 `lsof -nP -iTCP:7711`로 확인             |
| `P1001: Can't reach database server at localhost:7712`       | DB가 꺼짐 → "개발 시작 순서"대로 OrbStack → `npm run db:up` → `npm run db:deploy`            |
| 소셜 로그인 후 `{"code":"INTERNAL_ERROR"}` 화면              | 대개 DB가 꺼져 계정 저장에 실패 → 위와 같이 DB를 켜고 api를 재시작한 뒤 다시 로그인          |
| `docker: command not found`                                  | OrbStack 미설치 또는 미실행 → 3-3대로 설치·실행, 초기 설정 후 **새 터미널 창**에서 다시 실행 |
| 로컬 DB를 완전히 초기화하고 싶다                             | `docker compose down -v` → `npm run db:up` → `npm run db:deploy` (**로컬 데이터 전부 삭제**) |

## 10. 테스트 배포 (dev, 지인 공유용)

운영 호스팅은 아직 정하지 않았다(D-12). 그 전까지 `dev` 브랜치만 아래 조합으로 배포한다. 운영은 나중에 환경별로 프로젝트·서비스를 따로 만든다.

| 대상 | 서비스                                            | 주소·설정                                                                                                                                                                            |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| web  | Vercel 프로젝트 `keepio`                          | `https://keepio-dev.vercel.app`. Root Directory `apps/web`, Production 브랜치 `dev`. 환경 변수 `API_PROXY_TARGET`(api 주소), `NEXT_PUBLIC_API_BASE_URL`(web 자기 주소, Sensitive 끔) |
| api  | Render Web Service `keepio-api` (Singapore, Free) | Root 비움, Build `npm ci --include=dev && npm run db:generate && npm run db:deploy && npx turbo run build --filter=@keepio/api`, Start `npm run start --workspace=@keepio/api`       |
| DB   | Neon (Singapore, Free)                            | 직접 연결 주소(`-pooler` 아님, `sslmode=require`)를 Render `DATABASE_URL`에                                                                                                          |

- 브라우저는 web 주소의 `/api/*`만 부르고 Vercel이 api로 넘긴다(`next.config.ts` rewrites). 그래서 Render의 `WEB_ORIGIN`·`API_ORIGIN`은 둘 다 web 주소이고, Google 리디렉션 URI는 `https://keepio-dev.vercel.app/api/auth/oauth/google/callback`이다.
- Render 환경 변수: `NODE_VERSION`(.nvmrc), `NODE_ENV=production`, `DATABASE_URL`, `DB_POOL_MAX=5`, `JWT_SECRET`, `TRUST_PROXY_HOPS=2`(Vercel → Render), `RESEND_API_KEY`, `MAIL_FROM`, `GOOGLE_*`, `WEB_ORIGIN`, `API_ORIGIN`. `PORT`는 Render가 넣는다.
- 메일: 도메인 인증 전에는 Resend 테스트 발신 주소로 가입한 본인에게만 간다. 지인은 Google 로그인으로 들어온다(Google OAuth 동의 화면이 테스트 중이면 테스트 사용자로 추가).
- Render Free는 15분 쉬면 잠들어 첫 요청이 30초쯤 걸린다. Neon Free도 쉬면 멈췄다 깬다.
- 기획·디자인 보기(`/preview/design`)는 Vercel에 `NEXT_PUBLIC_SHOW_DEV_TOOLS=true`가 있을 때만 배포 사이트에 열린다(dev 프로젝트만, 운영에는 넣지 않음).
- `NEXT_PUBLIC_*`·`API_PROXY_TARGET`은 빌드할 때 들어가므로 바꾸면 Vercel에서 Redeploy한다.

## 11. 신고받은 공유 페이지 끄기 (운영자)

신고는 keepio.link@gmail.com로 온다(`/terms#report`). 운영자 화면은 아직 없어(D-10) DB에서 직접 끈다. Neon 콘솔의 SQL Editor에서 실행한다. `abc123` 자리에 신고받은 주소 `/p/` 뒤의 글자를 넣는다.

먼저 맞는 페이지인지 확인한다.

```sql
SELECT p.slug, p.is_active, b.title, u.email
FROM publications p
JOIN buckets b ON b.id = p.bucket_id
JOIN workspaces w ON w.id = b.workspace_id
JOIN users u ON u.id = w.owner_user_id
WHERE p.slug = 'abc123';
```

끈다. 바로 404가 된다. `UPDATE 1`이 나와야 한다.

```sql
UPDATE publications SET is_active = false WHERE slug = 'abc123';
```

- 끈 뒤 위에서 확인한 이메일로 이유를 알린다(약관 7절). 이메일이 없는 소셜 계정은 알릴 방법이 없다.
- 주인이 앱에서 다시 켤 수 있다. 운영자가 막아 두는 기능은 D-10에서 정한다.
