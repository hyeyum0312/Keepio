# keepio — 화면 목록 (Screen Index)

모든 화면에 고유 ID를 붙이고, 기능(FEAT)·기획서·Figma·경로를 이 표 하나에서 연결한다. 화면이 추가되거나 상태가 바뀌면 이 표를 함께 고친다.

## ID 규칙

- 형식: `영역-번호` (예: `AUTH-01`). 번호는 영역 안에서 두 자리 일련번호이며 재사용하지 않는다(폐기한 화면 번호는 비워 둔다).
- 팝업·모달: 부모 화면 ID 뒤에 `-M번호` (예: `PUB-03-M1`).
- 빈·로딩·오류·성공 상태는 별도 ID를 두지 않고 화면 정책 문서에서 다룬다.
- 웹과 앱이 같은 화면이면 같은 ID를 쓰고 플랫폼 열에 함께 적는다.
- Figma 페이지·프레임 이름, 화면 기획서 제목, 이슈 제목은 화면 ID로 시작한다(예: `AUTH-01 로그인`).
- 기능(FEAT)은 동작·데이터 계약, 화면 ID는 사용자가 보는 페이지다. 한 화면에 여러 FEAT, 한 FEAT에 여러 화면이 걸릴 수 있다.

| 영역     | 뜻                          |
| -------- | --------------------------- |
| `HOME`   | 랜딩                        |
| `INFO`   | 약관·정책 등 안내 페이지    |
| `AUTH`   | 로그인·가입·계정 복구       |
| `LINK`   | 내 링크·링크 상세·일괄 정리 |
| `CAT`    | 카테고리·태그 관리          |
| `BKT`    | 버킷                        |
| `TPL`    | 템플릿                      |
| `PUB`    | 발행물 목록·편집            |
| `PUBLIC` | 비로그인 공개 페이지        |
| `SET`    | 설정                        |
| `APP`    | 앱 전용(스플래시·공유 확장) |

## 상태 값

`미착수` → `기획`(화면 기획서 있음) → `디자인`(Figma 완료) → `개발` → `완료`. 기능만 동작하는 최소 화면(D-09 전)은 `최소 UI`로 표시한다.

## 화면 목록

화면별 정책(구성·요소 규칙·상태·예정 작업)은 `docs/screens/<화면ID>-*.md`에 둔다. 이전 화면 기획서(artifact)·`02-DESIGN.md`와 다르면 `docs/screens`가 기준이다([목록](../screens/README.md)).

전체 흐름(시작·인증 → 저장 → 정리·탐색 → AI 연결 → 발행)과 화면별 진입 조건·규칙은 [웹 MVP 와이어플로우](https://claude.ai/artifact/GBxM81ANSuJtoaF6HiKCx7)에 있다. 화면을 디자인·구현하면 이 표와 와이어플로우를 함께 고친다.

PUB-02(발행 편집기)·PUB-02-M1(발행 확인)은 ADR-025로 폐기했다(번호는 비워 둔다).

경로가 `(제안)`인 것은 아직 코드에 없는 화면의 예정 경로다. 범위는 ADR-013 기준(1차 웹 MVP 2026-12-31, 2차 앱).

| 화면 ID   | 화면                                | 경로                         | 플랫폼          | 관련 FEAT            | 범위 | 상태    | 기획서                                                                  | Figma                                                                                |
| --------- | ----------------------------------- | ---------------------------- | --------------- | -------------------- | ---- | ------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| HOME-01   | 랜딩(비로그인 홈)                   | `/`                          | 웹              | FEAT-006             | 1차  | 최소 UI | —                                                                       | —                                                                                    |
| HOME-02   | 홈(로그인 후)                       | `/`                          | 웹·앱           | FEAT-009·001·002     | 1차  | 개발    | [HOME-02 홈](../screens/HOME-02-home.md)                                | —                                                                                    |
| INFO-01   | 이용약관                            | `/terms`                     | 웹·앱           | FEAT-019             | 1차  | 개발    | [INFO-01 이용약관](../screens/INFO-01-terms.md)                         | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-INFO01-terms-pc)   |
| INFO-02   | 개인정보처리방침                    | `/privacy`                   | 웹·앱           | FEAT-019             | 1차  | 개발    | [INFO-02 개인정보처리방침](../screens/INFO-02-privacy.md)               | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-INFO02-privacy-pc) |
| AUTH-01   | 시작(로그인·가입 공용)              | `/login`                     | 웹(1차)·앱(2차) | FEAT-003·004·006     | 1차  | 개발    | [시작 화면 기획서](https://claude.ai/artifact/8rKDnj3bEzv37kmJkBMh3o)   | —                                                                                    |
| AUTH-02   | 이메일 회원가입                     | `/signup`                    | 웹·앱           | FEAT-003·004·006     | 1차  | 개발    | [가입 기획서](https://claude.ai/artifact/DHH4gRnmFPXbVVWy4ukd2q)        | —                                                                                    |
| AUTH-03   | 이메일 인증 결과                    | `/verify-email`              | 웹              | FEAT-003·006         | 1차  | 개발    | —                                                                       | —                                                                                    |
| AUTH-04   | 비밀번호 찾기                       | `/forgot-password`           | 웹·앱           | FEAT-003·006         | 1차  | 최소 UI | —                                                                       | —                                                                                    |
| AUTH-05   | 비밀번호 재설정                     | `/reset-password`            | 웹              | FEAT-003·006         | 1차  | 최소 UI | —                                                                       | —                                                                                    |
| AUTH-06   | 소셜 로그인 처리 중                 | `/auth/callback`             | 웹              | FEAT-004             | 1차  | 최소 UI | —                                                                       | —                                                                                    |
| LINK-01   | 내 링크(저장 입력·목록·정리)        | `/links`                     | 웹·앱           | FEAT-001·002·010·011 | 1차  | 개발    | [LINK-01 내 링크](../screens/LINK-01-my-links.md)                       | 사용자 시안(2026-11-19)                                                              |
| LINK-02   | 휴지통                              | `/trash`                     | 웹·앱           | FEAT-002             | 1차  | 최소 UI | —                                                                       | —                                                                                    |
| LINK-03   | 링크 상세·수정(모달)                | 내 링크 위 모달 `?edit=<id>` | 웹·앱           | FEAT-011·010·008     | 1차  | 기획    | [LINK-03 링크 상세·수정 모달](../screens/LINK-03-link-edit-modal.md)    | —                                                                                    |
| LINK-04   | 일괄 정리(AI 추천 확인·적용)        | (제안 미정)                  | 웹·앱           | 미정(AI 분류)        | 1차  | 기획    | [LINK-04 AI로 한 번에 정리](../screens/LINK-04-ai-organize.md)          | —                                                                                    |
| SAVE-01   | 저장 칸(링크·메모·이미지)           | 홈·내 링크 저장 카드         | 웹·앱           | FEAT-014             | 1차  | 기획    | [SAVE-01 저장 칸](../screens/SAVE-01-save-any.md)                       | —                                                                                    |
| CAT-01    | 카테고리 칩 줄·관리(모달)           | 내 링크 위 칩 줄 + 모달      | 웹·앱           | FEAT-008             | 1차  | 기획    | [CAT-01 카테고리 칩 줄·관리 모달](../screens/CAT-01-category-manage.md) | —                                                                                    |
| BKT-01    | 버킷 목록                           | `/buckets`                   | 웹·앱           | FEAT-016             | 1차  | 개발    | [BKT-01 버킷 목록](../screens/BKT-01-bucket-list.md)                    | FEAT-016                                                                             |
| BKT-02    | 버킷 상세(링크 추가·제거·순서·메모) | `/buckets/[id]`              | 웹·앱           | FEAT-016             | 1차  | 개발    | [BKT-02 버킷 상세](../screens/BKT-02-bucket-detail.md)                  | FEAT-016                                                                             |
| BKT-03    | 버킷 안 비교                        | `/buckets/[id]/compare`      | 웹·앱           | FEAT-016             | 1차  | 개발    | [BKT-03 버킷 안 비교](../screens/BKT-03-bucket-compare.md)              | FEAT-016                                                                             |
| BKT-02-M2 | 공유 페이지 만들기·관리             | 버킷 상세 위 모달            | 웹·앱           | FEAT-018             | 1차  | 개발    | [BKT-02 버킷 상세](../screens/BKT-02-bucket-detail.md)                  | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUB-share-modal)   |
| TPL-01    | 템플릿 선택                         | (제안 미정)                  | 웹              | 미정                 | 2차  | 미착수  | —                                                                       | —                                                                                    |
| PUB-01    | 공유한 페이지                       | `/publications`              | 웹·앱           | FEAT-018             | 1차  | 개발    | [PUB-01 공유한 페이지](../screens/PUB-01-shared-pages.md)               | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUB01-list-pc)     |
| PUBLIC-01 | 공유 페이지                         | `/p/[slug]`                  | 웹              | FEAT-018             | 1차  | 개발    | [PUBLIC-01 공유 페이지](../screens/PUBLIC-01-shared-page.md)            | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-PUBLIC01-pc)       |
| SET-01    | 설정(계정·약관·탈퇴)                | `/settings`                  | 웹·앱           | FEAT-019             | 1차  | 개발    | [SET-01 설정](../screens/SET-01-settings.md)                            | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-SET01-withdraw)    |
| MCP-01    | AI 연결                             | `/ai-connect`, `/connect`    | 웹              | FEAT-022             | 1차  | 설계    | [MCP-01 AI 연결](../screens/MCP-01-ai-connect.md)                       | [시안](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-MCP01-pc)          |
| APP-01    | 스플래시·자동 로그인                | 앱                           | 앱              | 미정                 | 2차  | 미착수  | —                                                                       | —                                                                                    |
| APP-02    | 공유 확장 저장 시트                 | 앱(OS 공유 메뉴)             | 앱              | 미정                 | 2차  | 미착수  | —                                                                       | —                                                                                    |
