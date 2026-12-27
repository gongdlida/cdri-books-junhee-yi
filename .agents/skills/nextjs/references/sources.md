# Next.js: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. Next.js 16.5.3에 들어 있는 문서

## 서버와 클라이언트

| 규칙 | 근거 |
| --- | --- |
| `use client` | 공식 문서가 권장함. [서버와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components) |
| `server-only` | 우리 결정. [서버와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components). 문서는 선택 사항으로 안내한다 |
| `NEXT_PUBLIC_` | 공식 문서가 요구함. [서버와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components) |
| 원본 함수 호출 | 공식 문서가 권장함. [BFF 안내](https://nextjs.org/docs/app/guides/backend-for-frontend) |

## 페이지

| 규칙 | 근거 |
| --- | --- |
| `params` | 공식 문서가 요구함. [page.js](https://nextjs.org/docs/app/api-reference/file-conventions/page) |
| `useSearchParams` | 공식 문서가 요구함. [useSearchParams](https://nextjs.org/docs/app/api-reference/functions/use-search-params), [빌드 오류 안내](https://nextjs.org/docs/messages/missing-suspense-with-csr-bailout) |
| `error.tsx` | 공식 문서가 요구함. [오류 처리](https://nextjs.org/docs/app/getting-started/error-handling) |
| `metadata` | 공식 문서가 요구함. [metadata](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) |
| `src` 금지 | 우리 결정. [src 폴더](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)는 선택 사항이다 |

## 이미지, 링크, 글꼴

| 규칙 | 근거 |
| --- | --- |
| 외부 이미지 | 공식 문서가 요구함. [Image](https://nextjs.org/docs/app/api-reference/components/image) |
| 첫 화면의 이미지 | 공식 문서가 권장함. [Image](https://nextjs.org/docs/app/api-reference/components/image)는 첫 화면의 이미지에 대부분 `loading="eager"`를 쓰라고 안내한다. `preload`를 쓰지 않는 것은 우리 결정이다 |
| 링크 | 공식 문서가 권장함. [Link](https://nextjs.org/docs/app/api-reference/components/link). 외부 주소에 `<a>`를 쓰는 것은 우리 결정이다 |
| 글꼴 | 공식 문서가 권장함. [글꼴](https://nextjs.org/docs/app/getting-started/fonts) |
