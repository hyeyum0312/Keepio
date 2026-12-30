# Feature Index

새로운 **사용자 행동/비즈니스 동작** 또는 기존 계약 변경 시 기능별 파일을 만든다. 단순 스타일 수정·리팩터링에는 새 문서를 만들지 않는다.

- [템플릿](FEATURE-TEMPLATE.md)
- 구현 전 `Draft → Approved`; 검증 완료 후에만 `Implemented`로 변경
- 현재 확정되지 않은 사항은 `docs/OPEN-QUESTIONS.md`로 연결
- Feature는 기대 동작, standards는 구현 방식, ADR은 선택 이유, HISTORY는 변경 이유를 기록한다.
- 파일명 `kebab-case.md`; ID `FEAT-###`; 하나의 기능에 문서 하나를 원칙으로 한다.

## 목록

| ID       | 기능                                                          | Status      |
| -------- | ------------------------------------------------------------- | ----------- |
| FEAT-001 | [링크 저장: URL 정규화와 중복 방지](bookmark-save.md)         | Implemented |
| FEAT-002 | [링크 목록·삭제·복구](bookmark-list-delete.md)                | Implemented |
| FEAT-003 | [이메일/비밀번호 인증과 세션](auth-email-password.md)         | Implemented |
| FEAT-004 | [소셜 로그인(Google·Kakao)과 계정 연결](auth-social.md)       | Implemented |
| FEAT-006 | [웹 로그인 화면과 토큰 처리](auth-web.md)                     | Implemented |
| FEAT-007 | [인증 화면 디자인 적용](auth-screens-design.md)               | Implemented |
| FEAT-008 | [카테고리·태그 CRUD와 링크 분류](category-tag.md)             | Draft       |
| FEAT-009 | [앱 틀과 홈 화면 디자인](app-shell-home.md)                   | Implemented |
| FEAT-010 | [링크 저장 시 제목·태그와 썸네일](bookmark-meta.md)           | Draft       |
| FEAT-011 | [링크 제목 수정과 여러 개 선택](bookmark-edit-select.md)      | Approved    |
| FEAT-012 | [트래커: 일정·단계·결과](application-tracker.md)              | Draft       |
| FEAT-013 | [방문 일지: 템플릿으로 기록하고 비교하기](visit-journal.md)   | Draft       |
| FEAT-014 | [저장 칸 하나로: 링크·메모·이미지](save-any.md)               | Implemented |
| FEAT-015 | [즐겨찾기(★)·홈 미리보기·⋯ 메뉴 공유](favorites.md)           | Implemented |
| FEAT-016 | [버킷: 만들기·넣기·순서·버킷 메모·비교](buckets.md)           | Implemented |
| FEAT-018 | [공유 페이지: 버킷을 링크 하나로 공유하기](bucket-publish.md) | Implemented |
| FEAT-019 | [약관·개인정보처리방침과 회원 탈퇴](legal-withdrawal.md)      | Implemented |
| FEAT-020 | [공유 관리: 정보 수정·보기 방식](share-manage.md)             | Implemented |
| FEAT-021 | [AI로 한 번에 정리: 카테고리 제안](ai-organize.md)            | Implemented |
| FEAT-022 | [AI 연결(MCP): 내 버킷을 AI가 읽게 하기](ai-connect.md)       | Draft       |
