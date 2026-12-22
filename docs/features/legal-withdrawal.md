# FEAT-019 — 약관·개인정보처리방침과 회원 탈퇴

- Status: Implemented
- Updated: 2026-12-22
- Related: ADR-026(탈퇴) / ADR-011(인증) / ADR-025(공유 페이지) / FEAT-003·004·007·018 / 화면 INFO-01·INFO-02·SET-01·AUTH-01·AUTH-02 / OPEN-QUESTIONS D-05·D-10·D-32
- 시안: 디자인 캔버스 "9. 약관·개인정보·회원 탈퇴" 줄 — [개인정보처리방침](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-INFO02-privacy-pc), [모바일](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-INFO02-privacy-m), [이용약관](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-INFO01-terms-pc), [설정·탈퇴·소셜 안내](https://claude.ai/artifact/TVK97VZWLdiXH6GdM6PiBx#artboard-SET01-withdraw)
- API: `GET /api/me/withdrawal`, `DELETE /api/me`
- 테스트: `apps/api/src/account/withdrawal.int.test.ts`, `apps/web/src/features/settings/ui/*.test.tsx`, `apps/web/src/features/legal/ui/*.test.tsx`

## 목적 및 비범위

- 사용자 문제: 가입 화면의 [보기] 두 개가 없는 페이지로 간다. 소셜 가입은 약관 안내 없이 끝난다. 탈퇴할 방법이 없다.
- 이번 작업에서 하지 않는 것: 탈퇴 유예·복구, 내 데이터 내보내기, 비밀번호·이메일 변경, 로그인 방법 관리, 동의 기록 저장(ADR-026), 약관 변경 알림 발송 기능(필요할 때 직접 메일), 신고 접수 화면·운영자 화면(D-10), 카카오·Google 연결 끊기(D-32), 영어판.
- 약관과 방침의 글은 법률 전문가 검토를 받지 않은 초안이다. 정식 공개 전에 검토를 권한다.

## 검토한 대안

| 선택지                        | 장점                              | 단점                                     |
| ----------------------------- | --------------------------------- | ---------------------------------------- |
| 글 A. 앱 안의 정적 페이지     | 로그인 없이 열림, Git에 변경 이력 | 글을 고치려면 배포해야 함                |
| 글 B. 외부 문서(노션 등) 링크 | 바로 고칠 수 있음                 | 이력·주소를 우리가 관리하지 못함         |
| 소셜 A. 버튼 아래 안내 문장   | 가입 단계가 늘지 않음             | 체크로 받은 동의보다 약함                |
| 소셜 B. 첫 가입 때 동의 화면  | 동의가 분명함                     | 가입 중간 상태(DB)와 화면이 하나 더 필요 |

- 추천 및 근거: 글 A · 소셜 A(사용자 승인 2026-12-22). 탈퇴 방식은 [ADR-026](../decisions/ADR-026-account-withdrawal.md).

## 사용자 흐름 및 수용 기준

### 약관·방침 (INFO-01 · INFO-02)

- [x] AC-01 `/terms`·`/privacy`는 로그인 없이 열린다. 제목, 시행일, 요약 상자, 번호 붙은 절, PC 왼쪽 목차(누르면 그 절로).
- [x] AC-02 방침의 내용은 아래 "방침에 적는 사실" 표와 맞아야 한다. 표의 값이 바뀌는 작업(호스팅 이전, 새 외부 서비스, AI, 분석 도구, 새 수집 항목)은 같은 PR에서 방침과 표를 고친다.
- [x] AC-03 들어가는 곳: 이메일 가입의 [보기] 두 개(새 탭 — 입력한 내용이 사라지지 않게), 시작 화면의 안내 문장, 설정, 공유 페이지 푸터(이용약관 · 개인정보처리방침 · 신고).
- [x] AC-04 신고: 공유 페이지 푸터의 "신고"는 `/terms#report`로 간다. 그 절에 문의 이메일과 보낼 내용(페이지 주소, 이유)이 있다.

### 소셜 가입 안내 (AUTH-01)

- [x] AC-05 시작 화면의 "카카오·Google은 처음이면 자동으로 가입돼요." 아래에 "가입하면 이용약관에 동의하고 개인정보처리방침을 확인한 것으로 봐요. 만 14세 이상만 가입할 수 있어요."를 더한다. 두 이름은 새 탭 링크. 이메일 로그인 모드에는 보이지 않는다.

### 설정 (SET-01)

- [x] AC-06 계정 메뉴의 [설정]이 `/settings`로 간다(준비 중 해제). 계정(이메일, 화면 모드) · 안내(이용약관, 개인정보처리방침) · 회원 탈퇴. 이메일이 없는 소셜 계정은 "등록된 이메일이 없어요".

### 회원 탈퇴 (SET-01-M1)

- [x] AC-07 확인 창: `GET /api/me/withdrawal` → `{ bookmarkCount, publicationCount }`(휴지통 포함 링크 수, 공유 중인 페이지 수). 지워지는 내용을 보이고 "지워지는 내용을 확인했어요"를 체크해야 [탈퇴하기]가 켜진다. 처음에는 체크가 꺼져 있다. 공유 중인 페이지가 0개면 그 줄을 숨긴다. 개수를 못 받으면 서버 문구와 [다시 시도]를 보이고 탈퇴는 막는다.
- [x] AC-08 탈퇴: `DELETE /api/me` → `204`. 계정, 비밀번호, 세션, 소셜 연결, 링크(휴지통 포함), 이미지 파일, 카테고리, 태그, 버킷·메모, 공유 페이지가 모두 지워진다. 응답이 로그인 유지 쿠키를 지운다. 다른 사용자의 데이터는 그대로다.
- [x] AC-09 탈퇴 뒤: 브라우저의 로그인 상태와 캐시를 비우고 "탈퇴했어요 · 계정과 저장한 내용을 모두 지웠어요. 그동안 고마웠어요."를 보인다(`/goodbye`, [처음으로]). 마지막 로그인 방법 기록(`localStorage`)도 지운다.
- [x] AC-10 실패: 하나라도 못 지우면 전부 되돌리고(트랜잭션) 창 안에 서버 문구를 보인다. 파일 삭제 실패는 탈퇴를 막지 않고 로그에 남긴다.
- [x] AC-11 다른 기기: 다음 토큰 갱신에서 로그아웃된다. 남은 Access Token(최대 15분)으로 조회하면 `/api/me`는 401, 새로 저장하려 하면 401이다(500이 아니다).
- [x] AC-12 공유 주소는 바로 404다(FEAT-018 AC-12).
- [x] AC-13 다시 가입: 같은 이메일·소셜 계정으로 바로 가입할 수 있고 빈 계정으로 시작한다.
- [x] AC-14 동시 실행: 탈퇴와 링크 저장·썸네일 수집이 겹쳐도 행이나 파일이 남지 않는다. 두 번 눌러도 두 번째는 401이다.

## 방침에 적는 사실 (2026-12-22 확인)

| 방침의 내용                                     | 근거                                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 이메일, 비밀번호 해시, 소셜 식별 번호           | `users`·`password_credentials`·`oauth_accounts`. 이름·사진은 저장하지 않음(FEAT-004)                                            |
| 로그인 유지 14일, 만료 후 하루 뒤 삭제          | `REFRESH_TOKEN_TTL_MS`, `auth-cleanup.task.ts`                                                                                  |
| 메일 인증 24시간, 재설정 30분                   | `auth-mail.ts`                                                                                                                  |
| 소셜 로그인 확인용 쿠키 10분                    | `OAUTH_FLOW_TTL_MS`                                                                                                             |
| 접속 기록 최대 7일                              | [Render Hobby 로그 7일](https://render.com/docs/logging), [Vercel Hobby 런타임 로그 1시간](https://vercel.com/docs/plans/hobby) |
| 복구용 기록 최대 6시간                          | [Neon Free history window](https://neon.com/docs/postgres/backup-restore/history-window)                                        |
| 메일 기록 30일                                  | [Resend 데이터 보관](https://resend.com/docs/knowledge-base/resend-sending-limits)                                              |
| 위탁 회사 Vercel Inc.(미국)                     | privacy@vercel.com                                                                                                              |
| 위탁 회사 Render Services, Inc.(싱가포르)       | privacy@render.com, 지역은 SETUP 10장                                                                                           |
| 위탁 회사 Databricks, Inc.(Neon, 싱가포르)      | [계약 상대](https://neon.com/faqs/neon-contract-with-databricks), privacy@databricks.com                                        |
| 위탁 회사 Plus Five Five, Inc.(Resend, 미국)    | [개인정보 문서](https://resend.com/legal/privacy-policy), support@resend.com                                                    |
| 광고·분석 도구 없음                             | 코드에 없음(`package.json`)                                                                                                     |
| 썸네일·아이콘을 원래 사이트에서 직접 불러옴     | `thumbnail-sources.ts`·`favicon-sources.ts`, `referrerPolicy="no-referrer"`                                                     |
| 운영자·보호책임자 조혜연, keepio.link@gmail.com | 사용자 제공(2026-12-22)                                                                                                         |

- 보관 기간은 모두 지금 쓰는 무료 요금제 기준이다. 유료로 바꾸거나 AWS 서울(ADR-024)로 옮기면 표와 방침을 고친다.
- 운영 계정의 2단계 인증은 확인하지 못해 방침에 적지 않는다.

## 데이터 계약

- 서버 소유 값: 탈퇴 전 개수, 지우는 범위와 순서.
- 프론트 전용 파생 값: 확인 체크 여부.
- 오류 문구(ADR-009, 서버 `message` 그대로 표시):

  | status | code            | 상황                       | 문구                                                    |
  | ------ | --------------- | -------------------------- | ------------------------------------------------------- |
  | 401    | UNAUTHENTICATED | 비로그인, 이미 탈퇴한 계정 | 로그인이 필요해요.                                      |
  | 500    | INTERNAL_ERROR  | 삭제 실패(전부 되돌림)     | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. |

- DB 변경/마이그레이션: 없음.

## UX 및 디자인

- 약관·방침은 로고 머리 + 본문 + 푸터만 있는 공개 화면. 앱의 화면 모드를 따른다. 표는 모바일에서 표만 가로로 넘긴다.
- 접근성: 절 제목 `h2`, 목차 `nav`, 표 머리 `th scope`. 탈퇴 창은 공용 `Modal`, [탈퇴하기]가 꺼진 이유는 체크 문구로 알 수 있다.
- 재사용: `shared/ui/Modal`, `ThemeToggle`, `KeepioWordmark`, 버튼·오류 부품.

## 영향도 및 주의사항

- 기존 Feature 및 회귀 위험: 인증(로그아웃·갱신), 휴지통 비우기와 같은 파일 삭제 경로, 공유 페이지 푸터, 계정 메뉴 테스트.
- 보안: 탈퇴는 `Authorization` 헤더로만 받는다(쿠키만으로는 실행되지 않아 CSRF 없음). 로그에 이메일을 남기지 않는다.
- 비용: 없음.
- 운영: 신고가 오면 운영자가 DB에서 `publications.is_active`를 끈다. 주인이 다시 켤 수 있는 한계가 있다(D-10). 절차는 `docs/SETUP.md` 11장.
- 롤백 및 데이터 호환성: 코드 revert. 탈퇴한 계정은 되살릴 수 없다.

## 테스트 계획

- Integration(API, 실제 PostgreSQL): AC-07 개수, AC-08 모든 표 0행·다른 사용자 유지·쿠키 삭제·파일 삭제, AC-10 되돌리기·파일 실패, AC-11 남은 토큰, AC-12 공유 404, AC-13 재가입, AC-14 저장과 동시 실행·두 번 요청.
- Unit(Web): 약관·방침 제목과 필수 절, 링크가 새 탭인지, 시작 화면 문장(이메일 모드에서 숨김), 설정, 탈퇴 창(체크 전 비활성·공유 0개·개수 실패·삭제 실패), 탈퇴 뒤 화면.
- Regression: FEAT-003 로그아웃·갱신, FEAT-007 가입 화면, FEAT-018 공유 페이지 푸터.

## 구현 결과 (검증 후)

- 변경 파일: API `apps/api/src/account/*`(개수·탈퇴), `common/db-error.ts`·`api-exception.filter.ts`(없는 사용자로 저장 → 401), `BookmarksModule`이 `ThumbnailStorage`를 내보냄. 웹 `features/legal/*`·`features/settings/*`, 라우트 `/terms`·`/privacy`·`/settings`·`/goodbye`, 계정 메뉴·시작 화면·가입 동의·공유 페이지 푸터, `session-store`의 비로그인 이동 주소(탈퇴 직후만 `/goodbye`).
- 문서에 없던 처리: 탈퇴 API는 `auth`가 아니라 `account` 모듈에 둔다(`bookmarks`가 `auth`를 쓰므로 순환을 피한다). 저장과 잠금이 엇갈려 PostgreSQL이 되돌리면 최대 3번까지 다시 시도한다. `/terms`·`/privacy`·`/goodbye`에서는 로그인 확인 요청을 보내지 않는다. [처음으로]는 `/login`으로 간다(`/`는 로그인 화면으로 한 번 더 옮겨 간다).
- 실행 명령 및 실제 결과(리눅스, Node 22, PostgreSQL 16): API 단위 `vitest run` 28파일 193건 PASS · API 통합 184건 중 183건 PASS(실패 1건은 health의 `_prisma_migrations` 확인 — SQL을 psql로 직접 적용한 환경 탓) · 웹 `vitest run` 38파일 226건 PASS · `tsc --noEmit`·ESLint(api·web) 오류 없음 · `next build` 성공. 운영 빌드를 띄워 Chrome으로 약관·방침(PC·390px·320px, 가로 넘침 없음), 목차·신고 이동, 설정 → 체크 → 탈퇴 → `/goodbye`, 쿠키·마지막 로그인 기록 삭제, 공유 주소 404, 다른 기기 로그아웃, 파일 삭제, 남은 토큰 저장 401, 같은 이메일 재가입 요청을 확인했다.
- 남은 위험: 법률 전문가 검토를 받지 않은 글이다. 카카오·Google 실제 계정으로 탈퇴 후 재가입, 링크가 수천 개인 계정의 탈퇴 시간, 실제 휴대폰은 확인하지 않았다. 썸네일을 받는 중에 서버가 꺼지면 주인 없는 파일이 남을 수 있다(탈퇴와 무관한 기존 한계).
