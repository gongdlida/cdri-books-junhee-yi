# BFF: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. Next.js 16.5.3에 들어 있는 문서, zod 4.6.7

## 요청과 응답

| 규칙 | 근거 |
| --- | --- |
| 연결만 하는 `route.ts` | 우리 결정. 규칙이 없으면 개발자마다 자신의 스타일이 들어가 유지보수가 어려워진다. 누가 들어와도 유지되는 시스템을 만든다 |
| 요청 확인 | 공식 문서가 요구함. [BFF 안내](https://nextjs.org/docs/app/guides/backend-for-frontend). zod와 400은 우리 결정이다 |
| 외부 응답 확인 | 우리 결정 |
| 제한 시간 | 공식 문서가 권장함. [BFF 안내](https://nextjs.org/docs/app/guides/backend-for-frontend) |
| 재시도 금지 | 우리 결정 |

## 오류

| 규칙 | 근거 |
| --- | --- |
| 502와 504 | 우리 결정. [502](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/502), [504](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/504)의 뜻을 따랐다 |
| 상태를 정하는 곳 | 우리 결정. 에러 코드를 바꿀 때 수정 범위를 최소화한다 |
| 오류 내용 | 공식 문서가 권장함. [BFF 안내](https://nextjs.org/docs/app/guides/backend-for-frontend). `code`와 `message`로 정한 것은 우리 결정이다 |

## 타입

| 규칙 | 근거 |
| --- | --- |
| `contract.ts` | 우리 결정 |
| 스키마 분리 | 우리 결정 |
| `server-only` | 우리 결정. [서버와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components) |
| `satisfies` | 우리 결정 |

폴더 위치의 규칙과 파일의 역할을 나눈 표는 모두 우리 결정이다.
