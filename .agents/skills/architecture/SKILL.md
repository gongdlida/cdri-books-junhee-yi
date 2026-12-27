---
name: architecture
description: 앱과 저장소의 전체 구조를 담당과 역할로 나눈 지도다. 코드를 어느 폴더에 둘지 정할 때, 파일을 만들거나 옮길 때, 기능 폴더 안에서 components, hooks, service.ts, transform.ts를 나눌 때, 상태를 어디에 둘지 정할 때 쓴다.
metadata:
  version: "1.0.0"
---

# 전체 구조

폴더마다 담당을 하나씩 나눈다. 고칠 폴더를 여기서 찾고, 자세한 규칙은 링크한 곳에서 읽는다.

## 폴더 위치

```
{앱}/
├── app/          주소
│   └── api/      BFF의 입구
├── features/     화면
├── server/       BFF의 처리
├── database/     브라우저 저장
└── tests/        테스트
packages/         여러 앱이 함께 쓰는 것
```

## 담당과 역할

| 폴더 | 담당 | 두지 않는 것 | 자세한 규칙 |
| --- | --- | --- | --- |
| `app` | 주소와 화면을 연결한다 | 화면 내용, 데이터 요청 | [nextjs](../nextjs/SKILL.md) |
| `app/api` | 주소의 메서드와 `server`의 처리 함수를 연결한다 | 로직 | [bff](../bff/SKILL.md) |
| `features` | 화면과 화면의 동작 | 서버 코드, DB 코드 | [기능 폴더](references/features.md) |
| `server` | 외부 API를 부르고 응답을 만든다 | 화면 코드, DB 코드 | [bff](../bff/SKILL.md) |
| `database` | 브라우저에 저장하고 읽는다 | 화면 코드, 서버 코드 | [indexeddb](../indexeddb/SKILL.md) |
| `tests` | 테스트 | | [testing](../testing/SKILL.md) |
| `packages` | 여러 앱이 함께 쓰는 것 | 앱의 코드 | |

## 부르는 순서

| 데이터 | 순서 |
| --- | --- |
| 외부 API | `features` → `app/api` → `server` → 외부 API |
| 브라우저 저장 | `features` → `database` |
