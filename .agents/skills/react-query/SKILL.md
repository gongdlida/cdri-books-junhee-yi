---
name: react-query
description: TanStack Query(React Query)로 서버 데이터를 조회하거나 저장할 때 쓴다. 키, 요청 함수, 낙관적 업데이트, 실패와 로딩과 빈 목록 화면, 다시 조회할 범위를 정한다.
metadata:
  version: "1.0.0"
---

# React Query

서버 데이터를 불러오고 저장하고 화면에 보여주는 규칙이다.

## 조회

- 키에는 요청에 쓰는 값 중 바뀌는 것을 모두 넣는다.
- 키와 요청 함수는 `queryOptions`로 묶어 한 곳에서 만든다.
- 요청이 실패하면 오류를 던진다. `fetch`는 4xx, 5xx에서 스스로 던지지 않으므로 `response.ok`를 확인한다.
- 일부 값만 필요하면 `select`로 그 값만 구독한다.
- 서버 데이터를 state에 복사하지 않는다.
- 서버에서는 요청마다 `QueryClient`를 새로 만든다. 함께 쓰면 다른 사용자의 데이터가 섞인다.

## 저장

- 낙관적 업데이트는 `onMutate`에서 조회 취소, 이전 값 보관, 화면 먼저 바꾸기를 하고, `onError`에서 되돌리고, `onSettled`에서 다시 조회한다.
- 저장이 끝나면 바뀐 데이터의 키만 다시 조회한다.

## 화면

- 조회 화면은 실패, 불러오는 중, 빈 목록, 본문 순서로 확인한다. 불러오는 동안 빈 목록이 보이지 않게 한다.
- React Query가 제공하는 서버 상태 판별값(`isPending`, `isFetching`, `isLoading`, `isError` 등)을 직접 사용한다.
- 데이터의 존재 여부(`undefined`, 빈 값 등)로 로딩이나 대기 상태를 추론하지 않는다. 에러나 미실행 상태와 구분되지 않는다.
- UI(프레젠테이션) 컴포넌트에 전달할 때도 `data === undefined` 대신 명시적인 상태 boolean 값으로 내려준다.
- 서버가 준 `message`를 화면 문구로 쓰지 않는다. 문구는 `code`를 보고 화면에서 정한다.

근거와 확인한 버전은 [references/sources.md](references/sources.md)에 있다. 규칙을 고치거나 의심될 때만 읽는다.
