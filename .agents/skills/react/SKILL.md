---
name: react
description: React 컴포넌트와 훅을 만들거나 고칠 때 쓴다. state에 둘 값, Effect를 쓰지 않을 곳, 이벤트 처리, props와 함수 이름을 정한다.
metadata:
  version: "1.0.0"
---

# React

컴포넌트와 훅을 쓰는 규칙이다. 예외는 두지 않는다.

## state

- props나 state로 계산할 수 있는 값은 state에 넣지 않는다. 렌더링할 때 계산한다.
- props를 state로 복사하지 않는다. props가 바뀌어도 state는 처음 값에 머문다.
- 대상이 바뀌어 state를 초기화할 때는 `key`를 바꾼다.
- 함께 쓰는 state는 가장 가까운 공통 부모에 둔다.
- Context보다 props와 `children`을 먼저 쓴다.

## Effect

- 사용자 동작으로 생긴 일은 Effect가 아니라 이벤트 함수에서 처리한다.
- Effect에서 데이터를 불러오지 않는다. React Query로 불러온다.

## 이름

- 값은 명사, 바꾸는 요청을 받는 props는 `on...`, 컴포넌트 안의 이벤트 함수는 `handle...`로 짓는다. 예) `value`, `onChange`, `handleSubmit`
- `setX`를 props 이름으로 쓰지 않는다. 받는 쪽이 부모의 state를 알게 된다.

근거와 확인한 버전은 [references/sources.md](references/sources.md)에 있다. 규칙을 고치거나 의심될 때만 읽는다.
