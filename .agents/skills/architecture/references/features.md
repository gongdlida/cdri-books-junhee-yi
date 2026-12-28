# 기능 폴더

화면과 화면의 동작을 두는 `features`의 규칙이다. 파일 이름이 곧 역할이다. 이름만 보고 무엇이 들어 있는지, 어떤 규칙을 지켜야 하는지 알 수 있게 한다.

## 폴더 위치

```
features/
├── {도메인}/
│   ├── {화면}/
│   │   ├── components/
│   │   │   ├── index.tsx
│   │   │   └── elements/
│   │   │       ├── {컴포넌트}.tsx
│   │   │       └── {컴포넌트}/       모양을 cva로 나눈 컴포넌트
│   │   │           ├── index.tsx
│   │   │           └── {컴포넌트}.variants.ts
│   │   ├── hooks/
│   │   │   ├── queries.ts
│   │   │   ├── mutations.ts
│   │   │   └── use*.ts
│   │   ├── service.ts
│   │   ├── transform.ts
│   │   ├── constant.ts
│   │   ├── type.ts
│   │   └── spec.md
│   └── shared/       한 도메인 안에서 함께 쓰는 것. 화면 폴더와 같은 구조
├── common/           여러 도메인이 함께 쓰는 것. 화면 폴더와 같은 구조
└── shell/            모든 화면을 감싸는 것. 헤더, 안내 화면. 화면 폴더와 같은 구조
```

- 도메인 폴더 바로 아래에는 화면 폴더와 `shared`만 둔다.
- `components` 바로 아래에는 `index.tsx`와 `elements/`만 둔다.
- 컴포넌트 파일의 이름은 컴포넌트와 같게 짓고 대문자로 시작한다. 예) `elements/SearchBar.tsx`
- 컴포넌트의 모양을 cva로 나누면 컴포넌트를 폴더로 만들고, 컴포넌트는 `index.tsx`에, cva는 variants 파일에 둔다. 폴더의 이름은 컴포넌트와 같게 하고, 폴더에는 이 두 파일만 둔다. variants 파일의 이름은 소문자로 시작한다. 예) `elements/BookItem/index.tsx`, `elements/BookItem/bookItem.variants.ts`
- `shared`에는 두 화면 이상에서 실제로 쓰는 것만 둔다.
- `common`은 각 기능이 가져다 쓰고, `shell`은 `app`이 화면 바깥에 놓는다.
- 기능 폴더, `shared`, `common`은 `shell`을 가져오지 않는다. `shell`은 `features`에서 `common`만 가져온다.

## 부르는 순서

```
components → hooks → service.ts → 서버 또는 database
```

- 데이터를 가져오고 저장하는 일은 모두 `service.ts`를 거친다. 서버인지 브라우저 저장소인지는 `service.ts`만 안다.
- 조회와 저장은 크기와 상관없이 항상 `queries.ts`와 `mutations.ts`로 나눈다.

## 파일의 역할

| 파일 | 맡는 일 | 두지 않는 것 |
| --- | --- | --- |
| `components/index.tsx` | 화면의 진입점. 조각을 조립한다 | 데이터 요청 |
| `components/elements/` | 화면 조각. 주소가 없는 화면은 커도 여기에 둔다 | 데이터 요청, 조회 키, 타입 파일 |
| `components/elements/{컴포넌트}/{컴포넌트}.variants.ts` | 컴포넌트의 모양의 종류. cva로 정의한다 | |
| `hooks/queries.ts` | 조회, 조회 키 | 저장, 요청 함수의 내용 |
| `hooks/mutations.ts` | 저장, 캐시 갱신 | 조회, 요청 함수의 내용 |
| `hooks/use*.ts` | 그 밖의 훅 | 조회와 저장 |
| `service.ts` | 데이터를 가져오고 저장하는 함수 | React Query |
| `transform.ts` | 화면에 쓸 값의 계산. 순수 함수이고 현재 시각은 인자로 받는다 | 데이터 요청, 현재 시각 읽기 |
| `constant.ts` | 고정 값과 선택 목록 | |
| `type.ts` | 화면에서만 쓰는 타입 | 서버와 주고받는 타입 |
| `spec.md` | 기능정의서 | 코드와 파일 이름 |

## 타입

- 타입을 선언하기 전에 서버의 `contract.ts`를 확인하고, 있으면 그 타입을 `import type`으로 직접 가져온다.
- 같은 모양을 다시 선언하거나 이름만 바꿔 다시 내보내지 않는다.

## 상태를 두는 곳

- 서버 데이터는 React Query 캐시에 둔다.
- 새로고침해도 남아야 하는 화면의 값은 URL에 둔다.
- 나머지는 컴포넌트의 state에 둔다.
