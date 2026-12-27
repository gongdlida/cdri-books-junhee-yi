# React: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. React 19.3.1

## state

| 규칙 | 근거 |
| --- | --- |
| 계산할 수 있는 값 | 공식 문서가 권장함. [Effect가 필요 없는 경우](https://react.dev/learn/you-might-not-need-an-effect) |
| props 복사 금지 | 우리 결정. [state 구조](https://react.dev/learn/choosing-the-state-structure). 문서는 처음 값만 쓰려는 경우를 예외로 두지만 우리는 두지 않는다 |
| `key`로 초기화 | 공식 문서가 권장함. [Effect가 필요 없는 경우](https://react.dev/learn/you-might-not-need-an-effect) |
| 공통 부모 | 공식 문서가 권장함. [state 공유](https://react.dev/learn/sharing-state-between-components) |
| Context보다 props | 공식 문서가 권장함. [Context](https://react.dev/learn/passing-data-deeply-with-context) |

## Effect

| 규칙 | 근거 |
| --- | --- |
| 이벤트 함수 | 공식 문서가 권장함. [Effect가 필요 없는 경우](https://react.dev/learn/you-might-not-need-an-effect) |
| 데이터 불러오기 금지 | 우리 결정. 문서는 Effect로 불러오는 방법도 허용한다 |

## 이름

| 규칙 | 근거 |
| --- | --- |
| `on...`과 `handle...` | 우리 결정 |
| `setX` 금지 | 우리 결정 |
