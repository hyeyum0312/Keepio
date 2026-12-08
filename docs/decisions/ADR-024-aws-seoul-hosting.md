# ADR-024: api·DB 운영 호스팅은 AWS 서울(EC2 + Nginx + RDS)로 한다

- Status: accepted (2026-12-08)
- Context / problem:
  - D-12(운영 호스팅)를 웹 MVP 출시(2026-12-31, ADR-013) 전에 정해야 한다. 지금은 `dev`만 Vercel(web) + Render Free(api) + Neon Free(DB, 싱가포르)로 테스트 배포 중이다(SETUP 10장). Render를 고른 이유는 무료였기 때문이다.
  - Render Free는 15분 쉬면 잠들어 첫 요청이 30초쯤 걸린다. 서버 쪽 문제가 계속 생긴다(사용자, 2026-12-08).
  - 링크 미리보기(FEAT-010)는 한국 사이트를 많이 읽는다. 해외 IP를 막는 사이트는 한국 IP가 필요하다. 봇·데이터센터 차단(쿠팡 등, D-16)은 리전과 상관없이 남는다.
  - Neon에는 서울 리전이 없다(아시아는 싱가포르·시드니). api만 서울로 옮기면 쿼리마다 서울↔싱가포르를 오간다.
  - 사용자 요청: 정석 구성으로, 전부 서울에(2026-12-08). 이직 포트폴리오로 설명할 수 있어야 한다.
- Options:
  - (a) Render + Neon 유지(유료 전환). 가장 쉽다. 리전이 싱가포르라 한국 IP 문제가 남는다.
  - (b) EC2 + ALB + RDS, 전부 서울. 정석 그대로. 월 약 65~75달러(ALB 고정비와 퍼블릭 IPv4 2개).
  - (c) EC2 + Nginx + RDS, 전부 서울. ALB만 빼고 같은 구조. 월 약 40~45달러.
  - (d) EC2 + Nginx, DB는 Neon 무료 유지. 월 약 25달러. DB가 싱가포르라 느리고 무료 한도가 있다.
  - (e) EC2 안에 Postgres 직접 설치. 가장 싸지만 백업·복구를 직접 해야 하고 서버 장애 때 데이터도 위험하다.
  - HTTPS 입구: Caddy(인증서 자동, 설정 3줄) / Nginx + Certbot(국내 실무·면접에서 흔함).
- Decision: (c), HTTPS 입구는 Nginx(사용자 결정 2026-12-08).
  1. 리전은 서울(ap-northeast-2). web(Vercel)을 뺀 모든 리소스를 같은 리전에 둔다.
  2. VPC에 퍼블릭·프라이빗 서브넷. EC2는 퍼블릭 서브넷, RDS는 프라이빗 서브넷. NAT Gateway는 쓰지 않는다.
  3. 보안 그룹 2개: EC2는 80·443만 연다(22번 닫음). RDS는 EC2 보안 그룹에서 오는 5432만 받는다.
  4. EC2(t3.small, Elastic IP) 한 대에 Nginx + api Docker 컨테이너. Nginx가 HTTPS를 받아 `localhost:7711`로 넘긴다. 인증서는 Certbot(Let's Encrypt)으로 발급·자동 갱신한다.
  5. DB는 RDS PostgreSQL(db.t4g.micro, 16). Single-AZ, 자동 백업 켬. Neon 데이터는 pg_dump/pg_restore로 옮긴다.
  6. 비밀값(`DATABASE_URL`, `JWT_SECRET`, API 키)은 SSM Parameter Store(SecureString). EC2는 IAM 역할로 읽는다. 서버 접속도 SSM Session Manager로 한다.
  7. 배포는 GitHub Actions: `dev` 머지 → 검사 → Docker 이미지 빌드 → ECR push → EC2에서 새 이미지로 교체. AWS 접근은 OIDC(저장된 키 없음).
  8. 관찰·비용: CloudWatch(로그, 5xx·CPU·상태 확인 알람), AWS Budgets(월 예산 알림). AWS 계정은 Paid 플랜으로 만든다(Free 플랜 계정은 6개월 뒤 닫힌다).
  9. web은 Vercel에 그대로 둔다. 브라우저는 계속 web 주소의 `/api/*`만 부르고 Vercel이 `API_PROXY_TARGET`(api.도메인)으로 넘긴다.
- Consequences / side effects:
  - Render 잠들기 문제가 사라지고 api와 DB가 같은 리전에 있다. 해외 IP 차단 사이트는 풀릴 것으로 보지만 서울 EC2에서 curl로 먼저 확인한다(봇 차단 사이트는 D-16 그대로).
  - 월 약 40~45달러가 든다(EC2 약 19 + RDS 약 15~20 + IPv4·디스크 등, 출시 초기 트래픽 기준 추정). 새 계정 크레딧(최대 200달러)으로 처음 몇 달은 충당된다.
  - 서버가 한 대라 EC2가 멈추면 api도 멈춘다. 배포할 때 몇 초 끊길 수 있다. systemd/Docker 재시작으로 프로세스 장애만 막는다.
  - EC2가 80·443으로 직접 노출된다. 보안 그룹·OS 업데이트를 직접 챙긴다.
  - 요청 경로가 Vercel → Nginx → api라 `TRUST_PROXY_HOPS=2`는 그대로다. 쿠키는 web 주소 기준이라 Google 리디렉션 URI·`WEB_ORIGIN`·`API_ORIGIN`도 그대로다.
  - 도메인이 필요하다(api.도메인, Route 53). 코드 작업: api `Dockerfile`, 배포 workflow. SETUP 10장, HARNESS-PLAN의 CD 항목을 이 결정에 맞춰 고친다.
  - ALB는 아래 중 하나라도 해당하면 붙인다: 서버 2대 이상 / 무중단 배포 필요 / 서버 한 대 장애를 허용할 수 없음(유료·팀 버전) / 보안 심사에서 서버 비노출·WAF 요구 / ALB 비용이 부담되지 않을 때. 붙일 때는 EC2 앞에 ALB, 도메인을 ALB로, EC2 보안 그룹을 ALB에서만으로 좁힌다. VPC·RDS는 그대로다.
- Verification: 서울 EC2에서 막히던 링크 curl(200·`og:title`). 전환 뒤 web에서 이메일·Google 로그인, 링크 저장, 버킷(순서 409 포함)을 손으로 확인. `npm run db:status`가 최신, RDS 자동 백업 스냅샷 생성 확인, 인증서 자동 갱신 `certbot renew --dry-run`.
- Rollback / migration: 전환 직후에는 Vercel `API_PROXY_TARGET`을 Render 주소로 되돌리면 된다. Render·Neon은 일주일 남겨 둔다(그 사이 RDS에 들어온 데이터는 되돌릴 때 옮겨야 한다). 구조도: https://claude.ai/artifact/UKA4NAzsgLG6ThafDW3J1P
