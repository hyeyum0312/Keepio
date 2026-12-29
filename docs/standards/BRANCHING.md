# Branching Rules

> 프로젝트 규칙. 결정 근거는 `docs/decisions/ADR-028-direct-push-to-dev.md`(dev 직접 push), `ADR-007-branch-strategy.md`(브랜치 구분).

## 브랜치

| 브랜치       | 역할                                   | 변경 방법                           |
| ------------ | -------------------------------------- | ----------------------------------- |
| `dev` (기본) | 개발. push하면 테스트 배포에 자동 반영 | 직접 커밋·push                      |
| `stg`        | QA                                     | `dev` → `stg` PR (merge commit)     |
| `prod`       | 운영                                   | `stg` → `prod` PR (merge commit)    |
| `hotfix/*`   | 운영 긴급 수정. `prod`에서 딴다        | `hotfix/*` → `prod` PR, 이후 역반영 |

## 규칙

1. 작업은 `dev`에 바로 커밋하고 push한다. 작업 브랜치와 PR은 만들지 않는다.
2. push하면 CI(`verify`)가 전체 검사를 한다. push를 막지는 못하므로, 실패하면 다음 작업보다 먼저 고치거나 해당 커밋을 revert한다.
3. push 전에 관련 테스트·타입·린트를 실행한다. 마이그레이션이 있으면 push와 함께 테스트 배포 DB에 적용되므로 통합 테스트까지 확인한다. 실행하지 못한 검증은 push 전에 사용자에게 알린다.
4. 커밋은 목적 단위로 나누고, 커밋마다 HISTORY 항목을 쓴다. 되돌릴 때는 `git revert`를 쓰고 `dev`에 강제 push하지 않는다.
5. 두 컴퓨터를 오갈 때는 시작 전에 `git pull --ff-only`를 한다. 갈라졌으면 push 안 한 커밋을 `git pull --rebase`로 위에 올리고, HISTORY가 충돌하면 자기 항목을 맨 위에 둔다.
6. `stg`·`prod`는 PR로만 바꾼다. 승격 PR에는 새 커밋을 넣지 않는다. 수정이 필요하면 `dev`부터 다시 올린다.
7. 긴급 수정: `prod`에서 `hotfix/*`를 따서 `prod`로 PR → merge 후 `prod`→`stg`, `stg`→`dev` PR로 역반영한다.
8. CI를 통과하는 PR 경로: `dev`→`stg`, `stg`→`prod`, `hotfix/*`→`prod`, 역반영 `prod`→`stg`·`stg`→`dev`, Dependabot→`dev`. 승격·역반영은 merge commit으로 한다.

## AI 에이전트

- 커밋은 AI가, push와 PR merge는 사용자가 한다. `stg`·`prod` 승격·hotfix PR은 사용자가 지시할 때만 연다.
- 커밋 메시지·PR 제목·본문에 AI 작성자 표시(`Co-Authored-By: Claude`, `Generated with Claude Code` 등)를 넣지 않는다. GitHub 기여자 그래프에 AI가 올라간다. `.githooks/commit-msg`와 CI가 `scripts/check-ai-attribution.sh`로 막는다.

## 환경

환경(서버·DB)은 브랜치와 별개로 단계적으로 만든다: 첫 배포 시 `dev`, QA가 필요할 때 `stg`, 출시 직전 `prod`(D-12). 배포 환경이 없는 기간에는 승격(`dev`→`stg`→`prod`)을 하지 않는다. 승격 PR이 CI 검증 말고 하는 일이 없기 때문이다. 첫 배포 환경을 만들 때 다시 시작한다(ADR-010).
