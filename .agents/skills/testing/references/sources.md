# 테스트: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. Playwright 1.66.1, Vitest 5.1.2, Next.js 16.5.3

## 도구와 위치

| 규칙 | 근거 |
| --- | --- |
| 도구 나누기 | 우리 결정. [Vitest 안내](https://nextjs.org/docs/app/guides/testing/vitest). Vitest의 가상 브라우저(jsdom)에서는 App Router의 화면 이동이 실행되지 않는다 |
| 배포용 빌드 | 공식 문서가 권장함. [Playwright 안내](https://nextjs.org/docs/app/guides/testing/playwright) |
| 위치 | 우리 결정 |

## 쓰는 방법

| 규칙 | 근거 |
| --- | --- |
| 보이는 결과 | 공식 문서가 권장함. [Playwright](https://playwright.dev/docs/best-practices) |
| 요소 찾기 | 공식 문서가 권장함. [Playwright](https://playwright.dev/docs/best-practices), [Testing Library](https://testing-library.com/docs/queries/about#priority) |
| 외부 API | 공식 문서가 권장함. [Playwright](https://playwright.dev/docs/best-practices) |
| 데이터 분리 | 공식 문서가 권장함. [Playwright](https://playwright.dev/docs/best-practices) |

## 완료 조건

| 규칙 | 근거 |
| --- | --- |
| 완료 조건 번호 | 우리 결정 |
| 번호를 붙이는 테스트 | 우리 결정 |
| 기존 테스트 | 우리 결정 |
