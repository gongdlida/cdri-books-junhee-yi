# CERTICOS BOOKS

## 1. 프로젝트 개요

원하는 책을 찾고, 찾은 책을 다시 볼 수 있게 모아 두는 도서 검색 서비스입니다.

| 해결하려는 문제 | 한 것 |
| --- | --- |
| 검색 결과가 많으면 원하는 책을 찾기 어렵다 | 제목, 저자명, 출판사로 좁혀 찾는 상세 검색을 두고, 결과에 어떤 조건으로 찾았는지 보여줍니다 |
| 마음에 드는 책을 나중에 다시 찾아야 한다 | 하트를 눌러 찜하고, `내가 찜한 책`에서 최근에 찜한 순서로 모아 봅니다 |
| 새로고침하거나 다시 접속하면 하던 검색을 잃는다 | 검색 조건을 주소에 남기고, 최근 검색어 8개를 저장합니다 |

Kakao 책 검색 API를 사용합니다. 모바일 화면도 지원하며, 폭 320px부터 쓸 수 있습니다.

AI 에이전트와 함께 개발했습니다. 에이전트가 따르는 규칙과 검사(하네스)를 먼저 갖추고 구현했습니다. ([4-1. 하네스](#4-1-에이전트가-만든-산출물을-예측할-수-있게-하는-하네스))

## 2. 실행 방법

- 필요한 환경: Node.js 24(24.14.1 이상), pnpm 10(10.28.2 이상)
- 환경 변수: 메일로 받은 `.env` 파일을 `apps/web` 폴더에 배치

```bash
# apps/web/.env
KAKAO_REST_API_KEY=키
```

- 실행: 아래 명령어 실행 후 http://localhost:3000 접속

```bash
pnpm install
pnpm dev
```

- 테스트: 화면 테스트는 처음 한 번 브라우저를 받은 뒤 실행

```bash
pnpm check:unit                                      # 단위 테스트
pnpm --filter web exec playwright install chromium   # 처음 한 번
pnpm check:e2e                                       # 화면 테스트 (Chromium)
```

## 3. 라이브러리를 선택한 이유

React, TypeScript, React Query는 과제의 필수 스택입니다. 그 밖에 직접 고른 라이브러리와 이유입니다.

<table>
  <tr><th colspan="2" align="left">서버와 데이터</th></tr>
  <tr>
    <td>Next.js</td>
    <td>
      <b>책임 분리:</b> React 생태계를 유지하면서 BFF(Route Handler)로 서버와 화면의 책임을 분리<br>
      <b>예외 흡수:</b> 외부 API 검증·정규화와 예외 처리를 서버에서 맡아 클라이언트 렌더링 오류와 복잡도를 축소<br>
      <b>키 보호:</b> API 키 등 민감한 인증 정보를 서버 환경에 격리해 브라우저 노출 방지
    </td>
  </tr>
  <tr>
    <td>IndexedDB<br><code>idb</code></td>
    <td>
      <b>레코드 단위 저장:</b> localStorage의 문자열 직렬화 대신 실제 DB와 유사한 방식으로 저장<br>
      <b>일관된 상태 관리:</b> <code>idb</code>로 <code>Promise</code> 기반으로 다뤄, 찜하기를 서버 상태와 동일하게 React Query로 관리<br>
      <b>쉬운 교체:</b> 저장소 접근을 <code>service.ts</code>로 추상화해, 서버 DB 도입 시 UI 수정 없이 서비스 계층만 교체<br>
      <b>데이터 유실 방지:</b> 도서 ID 단위로 저장해, 여러 탭에서 서로 다른 책을 동시에 찜해도 전체 목록을 덮어쓰지 않음
    </td>
  </tr>
  <tr>
    <td>zod</td>
    <td>
      <b>런타임 검증:</b> TypeScript 타입은 런타임에 제거되므로, 외부 API 응답을 BFF 경계에서 검증해 예측 가능성과 타입 안정성을 확보
    </td>
  </tr>
  <tr><th colspan="2" align="left">화면</th></tr>
  <tr>
    <td>Base UI</td>
    <td>
      <b>복잡한 동작 위임:</b> Select, Popover, Dialog, Toast 등의 키보드 내비게이션, 포커스 트랩, ARIA 속성, 팝업 위치 계산을 헤드리스 컴포넌트에 위임<br>
      <b>스타일링에 집중:</b> 디자인 토큰 기반 스타일링만 직접 담당
    </td>
  </tr>
  <tr>
    <td>Tailwind CSS</td>
    <td>
      <b>작은 번들:</b> 소스 코드에서 실제 사용된 클래스만 추출<br>
      <b>관리 비용 절감:</b> 별도 CSS 파일과 네이밍을 관리하는 비용을 낮춤
    </td>
  </tr>
  <tr>
    <td><code>class-variance-authority</code></td>
    <td>
      <b>조건별 스타일 정리:</b> 조건에 따른 스타일 분기(variants)를 선언적으로 정리
    </td>
  </tr>
  <tr>
    <td><code>tailwind-merge</code></td>
    <td>
      <b>충돌 없는 병합:</b> 외부에서 전달한 <code>className</code>이 기본 스타일과 충돌 없이 덮어씌워지도록 병합
    </td>
  </tr>
  <tr><th colspan="2" align="left">테스트</th></tr>
  <tr>
    <td>Vitest</td>
    <td>
      <b>설정 공유:</b> 앱의 TypeScript 설정과 경로 별칭(alias)을 그대로 공유해 BFF와 유틸리티 변환 함수를 검증<br>
      <b>빠른 실행:</b> 단위 테스트 179개를 약 4초에 실행
    </td>
  </tr>
  <tr>
    <td>Playwright</td>
    <td>
      <b>크로스 브라우저:</b> Chromium, Firefox, WebKit 테스트를 단일 코드로 수행<br>
      <b>예외 상황 재현:</b> 네트워크와 시간을 제어해 저장 실패, 오프라인, 응답 지연을 재현
    </td>
  </tr>
</table>

그 밖의 결정과 이유는 [기술 결정](docs/decisions.md)에 있습니다.

## 4. 강조하고 싶은 기능

### 4-1. 에이전트가 만든 산출물을 예측할 수 있게 하는 하네스

AI 에이전트가 만든 산출물을 예측할 수 있도록 하네스를 두었습니다. 하네스는 에이전트가 따르는 규칙과 검사입니다.

- **문제:** 규격이 없으면 에이전트는 기존 코드를 그대로 참조해 만들고, 작업 지침만으로는 세부 규칙이 지켜지지 않습니다.
- **해결:** 기능마다 [기능정의서](apps/web/docs/README.md)를 먼저 쓰고, 에이전트가 그 문서와 규칙을 담은 스킬(작업 지침)을 읽고 작업하게 했습니다(Spec-Driven Development). ([`AGENTS.md`](AGENTS.md), [`.agents/skills`](.agents/skills)) 작업 뒤에는 자동 검사([`scripts`](scripts))와 테스트(단위 179개, 화면 411개, Chromium 기준), 다른 AI 모델(Gemini)의 규칙 검토를 거치고, 사람이 확인한 뒤에만 병합합니다(Human in the Loop).
- **결과:** 디렉토리가 역할과 목적별로 구별되어, 어느 화면이든 같은 자리에 같은 종류의 산출물이 놓입니다. 형식과 구조는 검사가 확인하므로, 사람의 리뷰는 요구사항과 사용자 경험 확인에 집중합니다.

![작업 방식: 사람이 정하고 확인하며, 에이전트가 만든다](docs/images/workflow.svg)

| 검사가 막는 것 | 검사 |
| --- | --- |
| 정한 자리에 없는 파일 | `check-structure` |
| 문서와 코드가 서로 다른 디자인 토큰 | `check-tokens` |
| PR에 적은 기능에서 테스트가 없는 완료 조건, 없어진 테스트 | `check-specs` |
| 기능 코드와 규칙, 검사 설정을 한 PR에서 함께 고치는 것. 검사를 통과하려고 검사를 고치는 일을 막습니다 | `check-scope` |
| `database` 밖의 `idb`, `server` 밖의 `zod`, 공용 패키지의 Next.js | ESLint |

기능정의서의 완료 조건과 테스트는 같은 번호(예: `COMMON-10-2`)를 써서, 테스트가 실패하면 정한 동작을 바로 찾을 수 있습니다. 테스트로 찾지 못하는 불편은 목적이 다른 AI 페르소나 5명에게 과제를 주고 앱을 쓰게 해 찾았습니다. ([이슈 #116](https://github.com/gongdlida/cdri-books-junhee-yi/issues/116))

### 4-2. 앱과 분리해 다시 쓸 수 있는 공용 컴포넌트

같은 디자인 시스템으로 여러 프로젝트를 만들 수 있도록, 컴포넌트를 둘 곳의 기준을 정했습니다.

- **문제:** 컴포넌트가 앱의 기능이나 Next.js에 묶이면 다른 프로젝트에서 다시 쓸 수 없습니다. 색과 글자 크기를 화면마다 직접 적으면 디자인도 조금씩 어긋납니다.
- **해결:** 독립적으로 쓸 수 있는지에 따라 아래 표처럼 둘 곳을 나눴습니다. `packages/ui`가 앱이나 Next.js에 의존하면 ESLint가 막고, Tailwind의 기본 색, 글자, 그림자를 꺼서 디자인 토큰만 쓰게 했습니다. ([`theme.css`](packages/config-tailwind/theme.css))
- **결과:** `packages/ui`의 컴포넌트는 앱 없이 Storybook에서 열어 확인할 수 있고(`pnpm --filter @repo/ui dev`), 두 화면은 같은 책 항목과 찜 버튼을 씁니다. 키보드 탐색·포커스 관리·ARIA 속성을 갖춘 헤드리스 컴포넌트(Base UI)와 명확한 레이블로 기본 접근성도 맞췄습니다. ([`keyboard.test.ts`](apps/web/tests/e2e/book/shared/keyboard.test.ts)) 폭 320px에서 가로 스크롤이 생기지 않는 것도 화면 테스트로 확인합니다. ([`layout.test.ts`](apps/web/tests/e2e/book/shared/layout.test.ts))

| 기준 | 두는 곳 | 컴포넌트 |
| --- | --- | --- |
| 애플리케이션의 기능과 별개로 독립적으로 기능을 사용할 수 있다 | 디자인 시스템 [`packages/ui`](packages/ui/components) | Button, Input, Select, Popover, Dialog, Toast, Pagination |
| 도서 기능에 속하고 두 화면 이상에서 쓴다 | [`features/book/shared`](apps/web/features/book/shared/components/elements) | 책 항목, 책 목록, 건수, 찜 버튼 |
| 한 화면에서만 쓴다 | 그 화면의 폴더 | 검색창, 상세 검색 팝업 |

### 4-3. 서버와 화면의 목적을 나눠 사용자 화면의 이슈를 줄이는 BFF

외부 API의 데이터와 예외를 BFF에서 처리해, 사용자 화면에 생기는 이슈를 최소화합니다.

- **문제:** 외부 API는 실패하거나 늦어질 수 있고, 제목이나 출판사가 없는 책도 내려줍니다. 화면이 직접 부르면 이 예외를 화면마다 처리해야 하고, API 키도 브라우저에 노출됩니다.
- **해결:** 서버와 화면의 목적을 명확하게 나눴습니다. 외부 API 데이터의 확인과 가공은 서버에서 처리하고, 화면에는 노출에 필요한 로직만 둡니다. 외부 API의 실패 5가지와 잘못된 요청, 내부 오류를 공통 에러 코드로 정규화하고, 3초 안에 답이 없는 것도 실패로 처리합니다.
- **결과:** 화면은 정리된 상태만 보고 정한 안내를 보여주며, 예상하지 못한 오류가 나도 내부 정보가 나가지 않습니다. 값이 없는 책도 빠지지 않고 `제목 정보 없음`처럼 정한 문구로 보입니다. API 키는 서버에서만 씁니다.

```ts
// apps/web/server/common/error.ts
const ERROR_STATUS = {
  INVALID_REQUEST: 400,
  QUOTA_EXCEEDED: 503,
  SERVICE_UNAVAILABLE: 503,
  UPSTREAM_FAILED: 502,
  UPSTREAM_TIMEOUT: 504,
  INTERNAL_ERROR: 500,
} satisfies Record<Exclude<ErrorCode, 'UPSTREAM_REJECTED'>, number>

/** 우리가 만든 오류가 아니면 내부 정보가 나가지 않게 500으로 바꾼다. */
export const convertToBffError = (error: unknown) =>
  error instanceof BffError ? error : new BffError('INTERNAL_ERROR', { cause: error })
```

### 4-4. 기준을 정해 측정하고, 원인을 찾아 고친 성능

화면의 성능을 [Core Web Vitals](https://web.dev/articles/vitals) 기준으로 재고, 값으로 원인을 확인한 뒤 고쳤습니다.

- **문제:** 모바일에서 가장 큰 내용이 보이는 시간(LCP)이 3.3~3.6초로, 기준인 2.5초를 넘었습니다.
- **해결:** 세 화면을 5번씩 재는 스크립트(`pnpm lighthouse`)를 만들고, 한 번에 하나만 바꿔 가며 원인을 찾았습니다. 원인은 책이나 표지가 아니라 헤더를 처음 그린 직후 다시 만드는 것이었고, 링크의 주소만 바꾸게 고쳤습니다. ([이슈 #111](https://github.com/gongdlida/cdri-books-junhee-yi/issues/111))
- **결과:** Lighthouse 모바일 측정에서 LCP 0.9초, 성능 점수 90~92점에서 100점. 두 값 모두 느린 휴대폰을 가정한 계산값이며, 실제로 느리게 해서 재면 LCP는 고치기 전과 후가 모두 약 1.9초입니다. 사용자가 느끼는 속도보다 측정을 바로잡은 수정입니다. 측정값이 0.9초와 3초대를 오가면 나중에 정말 느려져도 알아채기 어렵기 때문입니다.

그 밖에 하트는 자기 책의 찜 여부만 구독해 다른 책을 다시 그리지 않고, 큰 표지는 책을 펼쳤을 때만 받습니다. 수동 메모이제이션 의존을 줄이고 렌더링 최적화를 일관되게 유지하기 위해 React Compiler를 적용했습니다.

## 5. 폴더 구조 및 주요 코드 설명

### 5-1. 데이터의 흐름

브라우저는 외부 API를 직접 부르지 않고 BFF가 정리한 값과 실패만 받습니다.

![시스템 구조: 브라우저, 서버, 외부 API로 나눈 데이터의 흐름](docs/images/architecture.svg)

| 상태 | 두는 곳 |
| --- | --- |
| 검색어, 검색 조건, 페이지 번호 | 주소. 새로고침하거나 공유해도 같은 조건으로 검색합니다 |
| 검색 결과 | React Query |
| 찜, 검색 기록 | IndexedDB (React Query 연동, 찜은 낙관적 업데이트·롤백) |

클라이언트 상태 라이브러리는 쓰지 않았습니다. 찜하기는 버튼을 누르면 저장소를 호출하고 반영되어야 하는 상태라 React Query로 관리합니다. ([기술 결정](docs/decisions.md))

### 5-2. 폴더 구조

```
apps/web/
├── app/          주소와 레이아웃, API 경로
├── features/     화면. {도메인}/{화면 또는 shared}
├── server/       외부 API를 부르는 서버 코드(BFF)
├── database/     브라우저 저장소(IndexedDB)
└── tests/        단위 테스트와 화면 테스트
packages/
├── ui/           공용 컴포넌트와 아이콘
├── http/         요청, 제한 시간, 오류의 종류
├── react-query/  React Query의 공통 설정
└── config-*/     ESLint, Tailwind, TypeScript 설정
```

모든 화면이 동일한 폴더 규약을 따르며, `check-structure`가 위치를 강제합니다. 아래는 도서 검색의 폴더입니다.

```
features/book/search/
├── spec.md        기능정의서
├── components/
│   ├── index.tsx  화면의 진입점. 화면 조각을 조립
│   └── elements/  화면 조각
├── hooks/         React Query 훅과 주소를 읽는 훅
├── service.ts     API와 저장소를 부르는 함수
├── transform.ts   값을 바꾸는 함수
├── constant.ts    상수
└── type.ts        타입
```

### 5-3. 주요 코드

| 위치 | 하는 일 |
| --- | --- |
| [`server/upstream/kakao`](apps/web/server/upstream/kakao/call.ts) | 외부 API를 부르고 응답과 실패를 정리합니다 |
| [`server/book/search/book-list`](apps/web/server/book/search/book-list/handler.ts) | 화면에 필요한 값만 골라 내려줍니다 |
| [`features/book/shared`](apps/web/features/book/shared/components/elements/BookItem/index.tsx) | 두 화면이 함께 쓰는 책 항목, 목록, 찜하기 |
| [`features/book/shared/hooks/mutations.ts`](apps/web/features/book/shared/hooks/mutations.ts) | 찜하기와 해제의 낙관적 업데이트와 롤백·캐시 갱신을 담당합니다 |
| [`database/shared/openDatabase.ts`](apps/web/database/shared/openDatabase.ts) | 저장소를 열고 버전을 올립니다 |
