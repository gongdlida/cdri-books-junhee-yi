# 에이전트 안내

어떤 요청에서든 지킬 것을 적는다. 일하는 순서와 브랜치, 커밋, PR은 [작업 관리](docs/work-management.md)를, 문서를 쓰는 방법은 [문서 규칙](docs/README.md)을 따른다. 이슈 번호로 구현을 요청받으면 [새 세션에서 구현하기](docs/work-management.md#새-세션에서-구현하기)의 순서로 시작한다.

## 읽을 규칙

파일을 고치기 전에 바뀔 파일로 읽을 것을 고른다. 여러 줄에 해당하면 모두 읽는다. 검토할 때도 이 표를 쓴다. 스킬은 `.agents/skills`에 있고, 앱의 경로는 `apps/web`을 기준으로 적었다.

| 바뀔 파일 | 읽을 스킬 | 읽을 문서 |
| --- | --- | --- |
| `app/**` | `nextjs`, `architecture` | |
| `app/api/**`, `server/**` | `bff`, `nextjs`, `architecture` | |
| `features/**` | `architecture`와 `references/features.md` | 그 폴더의 `spec.md` |
| `features/**/components/**` | `react`, `react-query`, `nextjs` | [디자인 시스템](DESIGN.md), [이 서비스의 화면 디자인](apps/web/docs/design.md) |
| `features/**/hooks/queries.ts`, `mutations.ts` | `react-query` | |
| `features/**/hooks/use*.ts` | `react` | |
| `features/**/service.ts` | `bff`, `indexeddb` | |
| `database/**` | `indexeddb` | |
| `tests/**` | `testing` | |
| `packages/ui/**`, `packages/config-tailwind/**` | `react` | [디자인 시스템](DESIGN.md), 그 컴포넌트의 `spec.md` |
| `spec.md`, `docs/**` | | [문서 규칙](docs/README.md) |

- 고른 스킬과 이름이 같은 규칙이 [문서 맵](apps/web/docs/README.md#이-서비스의-규칙)에 있으면 함께 읽는다. 이 서비스에만 해당하는 규칙이다.
- 스킬에 없는 API를 쓸 때만 공식 문서에서 해당하는 페이지를 읽는다.

서로 다르면 기능 폴더의 `spec.md`, `apps/web/docs`의 `rules`와 `design.md`, `DESIGN.md`와 컴포넌트의 `spec.md`, 스킬, 기존 코드 순서로 따른다. 다른 곳은 PR의 `개발자가 확인할 것`에 적는다.

## 디테일

구현하기 전에 이슈와 Figma를 읽고 요청자와 디테일을 잡는다. 아래 세 가지를 하나씩 적고, 각각 질문이나 `없음`으로 답한다. 남은 질문이 없고 요청자가 확정한 뒤에 구현한다.

1. 화면에 보이거나 할 수 있는 것이 스펙에 없는가. 실패, 불러오는 중, 빈 화면도 포함한다.
2. 사용자가 저장하거나 공유한 것을 못 쓰게 되는가.
3. 다른 화면도 함께 바뀌는가.

## 질문

- 요청자는 개발을 모를 수 있다. 화면과 사용자에게 일어나는 일로만 묻고, 선택지와 추천을 함께 적는다.
- 개발적인 결정은 묻지 않는다. 규칙이 있으면 규칙대로, 없으면 기존 코드와 같은 방식으로 만들고 PR의 `개발자가 확인할 것`에 적는다.

## 검사

```bash
pnpm check
```

- CI가 건너뛰는 화면 테스트까지 모두 실행한다. PR을 올리기 전에 통과시킨다.
- 화면 테스트에 쓰는 브라우저는 처음 한 번 `pnpm --filter web exec playwright install chromium`으로 받는다.
- 통과하지 못하면 검사를 고치거나 끄지 않는다. 멈춰서 무엇이 막혔는지 알린다.
- `--no-verify`로 커밋 검사를 건너뛰지 않는다. API 키 검사까지 건너뛰기 때문이다.
- [기술 결정](docs/decisions.md)에 없는 라이브러리를 추가하지 않는다.

## 주석

- 코드가 하는 일과, 고칠 때 알아야 할 제약과 그 이유를 적는다. 결정한 과정은 [기술 결정](docs/decisions.md)에 둔다.
- 한두 줄로 쓴다. 길어지면 문서로 옮기고 링크만 남긴다.
- 기능정의서의 번호는 제약을 적은 주석에만 붙인다. 예) `(D-00)`
- 미룬 작업은 코드에 `TODO`로 남긴다.
