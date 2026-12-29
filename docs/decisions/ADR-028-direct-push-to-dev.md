# ADR-028: dev는 PR 없이 직접 push한다

- Status: accepted (2026-12-29)
- Context / problem:
  - 혼자 개발해 PR을 볼 사람이 없다. PR 생성·merge가 매번 사용자 일로 남는다(사용자 결정).
  - squash merge 뒤 같은 브랜치에서 이어 작업하면 이력이 갈라져 충돌이 난다(2026-12-22 #102 뒤 실제 발생).
  - CI는 PR에서만 돌아, PR만 없애면 자동 검사도 사라진다. ADR-010이 직접 push를 고르지 않은 이유다.
- Options:
  - (a) `dev` 직접 push + push마다 CI 전체 검사: 가장 단순하다. 검사가 push 뒤에 끝나 깨진 코드가 잠깐 `dev`에 있을 수 있다.
  - (b) PR 유지 + auto-merge: 검사 뒤에만 들어가지만 PR 만들기와 squash 충돌이 남는다.
- Decision: (a). ADR-010의 (b)안 반대 이유는 CI를 push에서도 돌려 푼다. `stg`·`prod`는 PR 승격을 유지한다. 규칙: `docs/standards/BRANCHING.md`.
- Consequences / side effects:
  - CI 실패가 push를 막지 못한다. 테스트 배포(Vercel·Render)는 CI와 별개로 바로 진행되고, 마이그레이션도 함께 적용된다. 실제 사용자가 생기는 운영은 `prod`라 영향이 없다.
  - GitHub ruleset "dev (ADR-007)"에서 PR 필수·`verify` 필수를 꺼야 push된다. 강제 push·삭제 금지는 유지한다. `stg`·`prod`는 별도 ruleset이라 그대로다.
  - 비용: 공개 저장소라 GitHub Actions 요금 영향 없음.
- Verification: 첫 직접 push에서 CI `verify`가 실행되는지 확인한다.
- Rollback / migration: ruleset 두 항목을 다시 켜고 이 커밋을 revert한다.
