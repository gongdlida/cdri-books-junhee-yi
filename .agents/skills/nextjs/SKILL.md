---
name: nextjs
description: Next.js App Router의 페이지, 레이아웃, 이미지, 글꼴, 링크, metadata를 만들거나 서버 컴포넌트와 클라이언트 컴포넌트를 나눌 때 쓴다.
metadata:
  version: "1.0.0"
---

# Next.js

App Router를 쓰는 규칙이다. 여기에 없는 API를 쓸 때만 설치된 Next.js의 문서(`node_modules/next/dist/docs`)에서 그 페이지를 읽는다.

## 서버와 클라이언트

- `use client`는 상호작용하는 컴포넌트에만 붙인다.
- 서버에서만 쓰는 파일에 `server-only`를 넣는다. 화면에서 가져오면 빌드가 실패한다.
- API 키를 담은 환경 변수 이름에 `NEXT_PUBLIC_`을 붙이지 않는다. 붙이면 브라우저로 나간다.
- 서버 컴포넌트에서 우리 API 주소를 `fetch`하지 않고 원본 함수를 직접 부른다.

## 페이지

- `params`와 `searchParams`는 `await`나 `use`로 읽는다.
- 정적 페이지에서 `useSearchParams`를 쓰는 컴포넌트는 `Suspense`로 감싼다. 없으면 빌드가 실패한다.
- `error.tsx`는 클라이언트 컴포넌트로 만든다.
- `metadata`는 서버 컴포넌트에서만 내보낸다.
- `src` 폴더를 쓰지 않는다. `app`은 앱 폴더 바로 아래에 둔다.

## 이미지, 링크, 글꼴

- 외부 이미지는 주소를 `remotePatterns`에 등록하고, 크기나 `fill`을 준다.
- 첫 화면에 보이는 이미지에는 `preload` 대신 `loading="eager"`를 쓴다. `priority`는 폐기 예정이다.
- 페이지 이동은 `next/link`, 외부 주소와 파일은 `<a>`를 쓴다.
- 웹 글꼴은 `next/font`로 불러온다.

근거와 확인한 버전은 [references/sources.md](references/sources.md)에 있다. 규칙을 고치거나 의심될 때만 읽는다.
