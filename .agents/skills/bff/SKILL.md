---
name: bff
description: Next.js Route Handler로 BFF를 만들거나 고칠 때 쓴다. app/api, server 폴더, 외부 API 호출, zod 확인, 오류 상태 코드, 화면과 주고받는 타입(contract.ts)을 정한다.
metadata:
  version: "1.0.0"
---

# BFF

화면과 외부 API 사이의 서버 코드를 쓰는 규칙이다.

## 폴더 위치

화면, 주소, 서버 폴더의 이름을 같게 한다. 화면의 위치를 알면 나머지 위치도 정해진다.

```
features/{도메인}/{화면}/                    화면
app/api/{도메인}/{화면}/{하는-일}/route.ts   주소
server/{도메인}/{화면}/{하는-일}/            처리
```

```
server/
├── {도메인}/
│   ├── {화면}/{하는-일}/
│   │   ├── handler.ts
│   │   ├── request.ts
│   │   ├── assemble.ts
│   │   ├── contract.ts
│   │   └── constant.ts
│   └── shared/           한 도메인 안에서 함께 쓰는 로직
├── upstream/             외부 서버와의 연결
│   └── {외부-api}/
│       ├── call.ts
│       └── schema.ts
└── common/               server 전체에서 함께 쓰는 로직
    ├── route.ts
    └── response.ts
```

- `server/{도메인}` 바로 아래에는 파일을 두지 않는다.
- 맡을 일이 없는 파일은 만들지 않는다.
- 다른 `{하는-일}` 폴더의 파일을 가져오지 않는다.
- 외부 API의 주소, 키, 호출, 응답 확인은 `upstream/{외부-api}`에 둔다.
- `common/response.ts`는 모든 BFF의 오류 응답을 만든다. `common/route.ts`가 부른다.
- 그 밖의 로직은 한 도메인에서만 쓰면 `{도메인}/shared`, 여러 도메인이 쓰면 `common`에 둔다.

## 가져오는 방향

```
{도메인} → upstream → common
```

- 도메인은 `upstream`과 `common`을 가져온다. 다른 도메인은 가져오지 않는다.
- `upstream`은 `common`만 가져온다.
- `common`은 `server`의 다른 폴더를 가져오지 않는다. 오류의 종류는 `common`에 두고 `upstream`이 가져다 쓴다.

## 파일의 역할

파일은 `server` 폴더를 기준으로 적었다. `route.ts`만 `app/api`에 둔다.

| 파일 | 맡는 일 | 두지 않는 것 |
| --- | --- | --- |
| `route.ts` | 주소의 메서드와 처리 함수를 연결한다 | 로직, 함수 선언, 응답 만들기, 오류 처리, 환경 변수 |
| `handler.ts` | 요청 확인, 외부 호출, 조립을 순서대로 부른다 | 값 변환, 화면 문구 |
| `request.ts` | 요청 값을 확인하고 외부 요청으로 바꾼다. 순수 함수 | 외부 API 호출 |
| `assemble.ts` | 외부 응답을 화면에 필요한 값으로 바꾼다. 순수 함수 | 외부 API 호출 |
| `contract.ts` | 화면과 주고받는 타입 | 실행되는 값, zod |
| `constant.ts` | 경로, 상한 같은 고정 값 | 환경 변수 |
| `upstream/{외부-api}/call.ts` | 외부 API의 주소, 키, 제한 시간, 호출 | 도메인의 처리 |
| `upstream/{외부-api}/schema.ts` | 외부 응답을 확인하는 zod | 호출, 변환 |
| `common/route.ts` | `createRoute`. 처리 함수를 불러 성공 응답을 만들고, 실패하면 로그를 남기고 오류 응답을 준다 | 도메인의 처리 |
| `common/response.ts` | 오류에 정해진 상태와 `code`로 오류 응답을 만든다 | 성공 응답, 도메인의 처리 |

## 요청과 응답

- `route.ts`에는 로직을 두지 않는다. 메서드마다 `createRoute`로 처리 함수를 연결만 한다. 예) `export const GET = createRoute(getReviews)`, `export const POST = createRoute(addReview)`
- 요청 값을 zod로 확인하고, 틀리면 400을 준다.
- 외부 API의 응답을 zod로 확인하고, 화면에 필요한 값만 내려준다.
- 외부 API 요청에는 제한 시간을 둔다.
- BFF에서는 다시 시도하지 않는다.

## 오류

- 외부 API의 5xx와 잘못된 응답은 502, 시간 초과는 504로 준다.
- 오류의 상태는 `common`의 표 한 곳에서만 정한다.
- 오류에는 `code`와 `message`만 담고 내부 정보는 넣지 않는다.

## 타입

- `contract.ts`에는 요청과 응답의 타입만 둔다. 화면에서 쓰는 방법은 [기능 폴더](../architecture/references/features.md#타입)를 따른다.
- 외부 응답을 확인하는 zod 스키마는 `upstream/{외부-api}/schema.ts`에 두고, `contract.ts`는 이 파일을 가져오지 않는다.
- `contract.ts`에도 `server-only`를 넣는다. 타입은 빌드할 때 지워지고, 값을 가져오면 빌드가 실패한다. `tsconfig`의 `verbatimModuleSyntax`는 켜지 않는다.
- 선택 목록처럼 양쪽에 필요한 값은 화면과 서버가 각각 선언하고, `satisfies`로 `contract.ts`의 타입과 맞는지 확인한다.

근거와 확인한 버전은 [references/sources.md](references/sources.md)에 있다. 규칙을 고치거나 의심될 때만 읽는다.
