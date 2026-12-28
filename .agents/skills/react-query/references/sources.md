# React Query: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. TanStack Query 5.108.10

## 조회

| 규칙 | 근거 |
| --- | --- |
| 키 | 공식 문서가 권장함. [키](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) |
| `queryOptions` | 공식 문서가 권장함. [queryOptions](https://tanstack.com/query/latest/docs/framework/react/guides/query-options) |
| 오류 던지기 | 공식 문서가 요구함. [요청 함수](https://tanstack.com/query/latest/docs/framework/react/guides/query-functions) |
| `select` | 우리 결정. [렌더링 줄이기](https://tanstack.com/query/latest/docs/framework/react/guides/render-optimizations). 문서는 쓸 수 있는 방법으로 소개한다 |
| 복사 금지 | 우리 결정 |
| 서버의 `QueryClient` | 공식 문서가 권장함. [서버 렌더링](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr) |

## 저장

| 규칙 | 근거 |
| --- | --- |
| 낙관적 업데이트 순서 | 우리 결정. [낙관적 업데이트](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates). 문서의 예제와 같은 순서다 |
| 다시 조회할 범위 | 우리 결정 |

## 화면

| 규칙 | 근거 |
| --- | --- |
| 보여줄 상태 | 우리 결정 |
| 상태 판별값 | 우리 결정 |
| 데이터로 추론 금지 | 우리 결정 |
| boolean으로 전달 | 우리 결정 |
| 오류 문구 | 우리 결정 |
