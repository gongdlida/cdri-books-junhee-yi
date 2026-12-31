# CERTICOS BOOKS

## 1. 프로젝트 개요

제공된 피그마 시안과 기획서의 필수 요구사항(도서 검색, 상세 검색, 내가 찜한 책)을 바탕으로 구현한 도서 검색 서비스입니다.
Kakao 책 검색 API를 사용하며, 모바일(320px)부터 데스크톱까지 반응형으로 동작합니다.

필수 기능을 구현하면서, 명세에 다 적혀 있지 않은 아래 부분을 추가로 챙겼습니다.

| 구분 | 구현 내용 |
| --- | --- |
| **탐색 흐름 유지** | 검색어·상세 조건·페이지 번호를 URL에 동기화해 새로고침·뒤로 가기·공유 시에도 동일한 결과 유지 |
| **데이터 안정성** | Next.js BFF에서 외부 API의 빈 값·오류를 검증(zod)·정규화해 화면 전파 차단<br>3초 타임아웃으로 지연을 실패로 처리 |
| **찜 저장 일관성** | IndexedDB에 도서 ID 단위로 저장해 다중 탭 충돌 감소<br>낙관적 업데이트와 롤백으로 매끄러운 찜 UX 유지 |

AI 에이전트와 함께 개발했으며, 산출물의 일관성과 품질을 보장하기 위해 규칙과 검사([4-4. 하네스](#4-4-에이전트가-만든-산출물을-예측할-수-있게-하는-하네스))를 먼저 갖추고 구현했습니다.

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

- 테스트와 성능 측정: 화면 테스트와 성능 측정은 처음 한 번 브라우저를 받은 뒤 실행

```bash
pnpm check:unit                                      # 단위 테스트
pnpm check:code                                      # 형식, 린트, 타입, 구조 검사와 단위 테스트
pnpm --filter web exec playwright install chromium   # 처음 한 번
pnpm check:e2e                                       # 화면 테스트 (Chromium)
pnpm lighthouse                                      # 성능 측정 (약 2분, API 키 없이 실행)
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
      <b>레코드 단위 저장:</b> localStorage처럼 목록 전체를 문자열로 직렬화하지 않고, 찜을 도서 ID별 레코드로 저장·삭제<br>
      <b>일관된 상태 관리:</b> <code>idb</code>로 <code>Promise</code> 기반으로 다뤄, 찜하기를 서버 상태와 동일하게 React Query로 관리<br>
      <b>쉬운 교체:</b> 저장소 접근을 <code>service.ts</code>로 추상화해, 서버 DB 도입 시 UI 수정 없이 서비스 계층만 교체<br>
      <b>데이터 유실 방지:</b> 여러 탭에서 서로 다른 책을 동시에 찜해도 전체 목록을 덮어쓰지 않음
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

### 4-1. 서버와 화면의 목적을 나눠 사용자 화면의 이슈를 줄이는 BFF

외부 API의 데이터와 예외를 BFF에서 처리해, 사용자 화면에 생기는 이슈를 최소화합니다.

- **문제:** 외부 API는 실패하거나 늦어질 수 있고, 제목이나 출판사가 없는 책도 내려줍니다. 화면이 직접 부르면 이 예외를 화면마다 처리해야 하고, API 키도 브라우저에 노출됩니다.
- **해결:** 서버와 화면의 목적을 명확하게 나눴습니다. 외부 API 데이터의 확인과 가공은 서버에서 처리하고, 화면에는 노출에 필요한 로직만 둡니다.
  - **오류 정규화:** 외부 API의 실패 5가지와 잘못된 요청, 내부 오류를 공통 에러 코드로 정규화합니다. ([`contract.ts`](apps/web/server/common/contract.ts))
  - **제한 시간:** 3초 이내 응답이 없으면 실패로 처리합니다. 응답이 늦으면 한 번 자동으로 다시 시도하고, 재시도 대기까지 합쳐 약 7초 뒤에는 오류를 보여줍니다. 사용자가 집중을 유지하는 한계([NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/))인 10초 안에 실패를 알리기 위해 타임아웃을 3초로 잡았습니다(검색 지연보다 빠른 실패·재시도 전환을 우선).
  - **거절된 요청:** 외부 API가 4xx로 거절한 요청(`UPSTREAM_REJECTED`)은 받은 상태 코드를 그대로 전달합니다.
- **결과:** 화면은 정리된 상태만 보고 정한 안내를 보여줍니다. 예상하지 못한 오류가 나도 내부 정보가 나가지 않고, 값이 없는 책도 빠지지 않고 정한 문구로 보입니다. API 키는 서버에서만 씁니다.
- **놓친 부분과 개선할 부분:**
  - **요청 취소 전달:** 검색 조건이 바뀌어 브라우저의 요청이 취소되어도 BFF가 보낸 외부 API 요청은 계속 진행됩니다. `request.signal`을 외부 API 호출에 전달해 함께 취소되도록 개선해야 합니다. ([`handler.ts`](apps/web/server/book/search/book-list/handler.ts))
  - **캐시와 호출 제한:** BFF에 응답 캐시와 호출 제한이 없어, 요청 한 건이 외부 API 호출 한 건으로 이어집니다. 공개 배포 시 API 한도가 빠르게 소진될 수 있어, 배포 전에 추가해야 합니다.
  - **검색 상태 정리:** BFF의 응답을 화면 상태로 바꾸는 `useBookListQuery`가 상태 플래그를 6개 반환해 읽기 어렵습니다. 하나의 상태 값으로 묶어 가독성을 개선해야 합니다. ([`queries.ts`](apps/web/features/book/search/hooks/queries.ts))

```ts
// apps/web/server/common/error.ts
/** UPSTREAM_REJECTED는 외부 API가 답한 4xx를 그대로 주므로 여기에 없다. */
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

### 4-2. 앱과 분리해 다시 쓸 수 있는 공용 컴포넌트

같은 디자인 시스템으로 여러 프로젝트를 만들 수 있도록, 컴포넌트를 둘 곳의 기준을 정했습니다.

- **문제:** 컴포넌트가 앱의 기능이나 Next.js에 묶이면 다른 프로젝트에서 다시 쓸 수 없습니다. 화면마다 컴포넌트의 형태나 동작 방식이 달라지면 사용자가 예측하기 어렵습니다.
- **해결:**
  - **의존 차단:** `packages/ui`가 앱이나 Next.js에 의존하면 ESLint가 막습니다.
  - **두는 곳의 기준:** 화면 구현 시 `packages/ui`의 컴포넌트를 우선 사용하고, 없는 경우 독립 사용 가능 여부에 따라 아래 표의 기준으로 위치를 정합니다.
  - **문서 분리:** [`DESIGN.md`](DESIGN.md#공용-컴포넌트)에는 특정 앱에 종속되지 않는 규칙만 정의하고, 이 앱의 화면 디자인은 [별도 문서](apps/web/docs/design.md)로 분리했습니다. 컴포넌트의 형태와 동작은 컴포넌트별 스펙 문서에 정의합니다. ([예: Button](packages/ui/components/Button/spec.md))
  - **디자인 토큰:** [`theme.css`](packages/config-tailwind/theme.css)에서 Tailwind 기본 색을 비활성화해, 정의된 색·글자·그림자 토큰만 사용하게 했습니다.
- **결과:**
  - **재사용:** `packages/ui`의 컴포넌트는 앱 없이 Storybook에서 열어 확인할 수 있습니다.
  - **일관성:** 두 화면은 같은 책 항목과 찜 버튼을 써서 형태와 동작이 같습니다.
  - **접근성:** 키보드 탐색·포커스 관리·ARIA 속성을 갖춘 헤드리스 컴포넌트(Base UI)와 명확한 레이블로 기본 접근성도 맞췄습니다. ([`keyboard.test.ts`](apps/web/tests/e2e/book/shared/keyboard.test.ts))
  - **반응형:** 폭 320px에서 가로 스크롤이 생기지 않는 것도 화면 테스트로 확인합니다. ([`layout.test.ts`](apps/web/tests/e2e/book/shared/layout.test.ts))

| 기준 | 두는 곳 | 컴포넌트 |
| --- | --- | --- |
| 애플리케이션 기능과 별개로 독립 사용 가능 | 디자인 시스템 [`packages/ui`](packages/ui/components) | Button, Input, Select, Popover, Dialog, Toast, Pagination |
| 도서 기능에 속하고 두 화면 이상에서 사용 | [`features/book/shared`](apps/web/features/book/shared/components/elements) | 책 항목, 책 목록, 건수, 찜 버튼 |
| 한 화면에서만 사용 | 그 화면의 폴더 | 검색창, 상세 검색 팝업 |

### 4-3. 기준을 정해 측정하고, 계산값과 실측을 구분해 바로잡은 성능

화면의 성능을 [Core Web Vitals](https://web.dev/articles/vitals) 기준으로 재고, 값으로 원인을 확인한 뒤 고쳤습니다.

- **문제:** 완성한 앱의 성능을 측정한 적이 없어, 지금 수준을 숫자로 알 수 없었습니다.
- **해결:**
  - **측정:** 세 화면을 5번씩 재는 스크립트(`pnpm lighthouse`)를 만들어 언제든지 다시 잴 수 있게 했습니다.
  - **원인 찾기:** 처음 잰 값에서 모바일의 가장 큰 내용이 보이는 시간(LCP)이 3.3~3.6초로 기준인 2.5초를 넘어, 한 번에 하나만 바꿔 가며 원인을 찾았습니다.
  - **수정:** 원인은 책이나 표지가 아니라 헤더를 처음 그린 직후 다시 만드는 것이었고, 링크의 주소만 바꾸게 고쳤습니다. ([이슈 #111](https://github.com/gongdlida/cdri-books-junhee-yi/issues/111))
- **결과:**
  - **측정값:** Lighthouse 모바일 측정에서 LCP는 0.9초, 성능 점수는 90~92점에서 100점이 되었습니다. 두 값 모두 느린 휴대폰을 가정한 계산값입니다.
  - **실제 속도:** 실제로 느리게 해서 재면 LCP는 고치기 전과 후가 모두 약 1.9초입니다.
  - **의미:** 사용자가 느끼는 속도를 줄인 수정이 아니라 측정을 바로잡은 수정입니다. 측정값이 0.9초와 3초대를 오가면 나중에 정말 느려져도 알아채기 어렵기 때문입니다.

![모바일 LCP: 계산값은 줄고, 실제로 느리게 해서 잰 값은 그대로](docs/images/lcp.svg)

### 4-4. 에이전트가 만든 산출물을 예측할 수 있게 하는 하네스

AI 에이전트가 만든 산출물을 예측할 수 있도록 하네스를 두었습니다. 하네스는 에이전트가 따르는 규칙과 검사입니다. 앞에서 말한 의존 방향, 디자인 토큰, 폴더 규약도 이 검사가 지킵니다.

- **문제:** 규격이 없으면 에이전트는 기존 코드를 그대로 참조해 만들고, 작업 지침만으로는 세부 규칙이 지켜지지 않습니다.
- **해결:** 작업을 명세, 구현, 검증으로 나누고, 구현의 기준을 기존 코드가 아니라 문서에 두었습니다.
  - **명세:** 기능마다 [기능정의서](apps/web/docs/README.md)에 동작과 완료 조건을 먼저 확정합니다.
  - **구현:** 에이전트는 그 문서와 규칙을 담은 스킬(작업 지침)을 읽고 구현합니다(Spec-Driven Development). ([`AGENTS.md`](AGENTS.md), [`.agents/skills`](.agents/skills))
  - **검증:** 병합 전에 구현이 완료 조건을 만족하는지 테스트(단위 179개, 화면 411개, Chromium 기준)로 검증합니다. 지침만으로 지켜지지 않는 규칙은 자동 검사([`scripts`](scripts))로 옮겼습니다. 다른 AI 모델(Gemini)의 규칙 검토를 거쳐 사람이 확인한 뒤에만 병합합니다(Human in the Loop).
- **결과:** 디렉토리가 역할과 목적별로 구별되어, 어느 화면이든 같은 자리에 같은 종류의 산출물이 놓입니다. 형식과 구조는 검사가 확인하므로, 사람의 리뷰는 요구사항과 사용자 경험 확인에 집중합니다.
- **놓친 부분과 개선할 부분:** `check-specs`(아래 표)는 완료 조건의 번호가 적힌 테스트가 있는지만 확인합니다. 완료 조건과 테스트를 함께 삭제하거나 테스트의 본문을 비우는 변경은 통과하며, 지금은 [규칙 리뷰](.agents/skills/rule-review/SKILL.md)와 사람의 확인으로만 걸러집니다. 삭제된 완료 조건과 본문이 빈 테스트도 검사가 막도록 보강해야 합니다.

| 검사가 막는 것 | 검사 |
| --- | --- |
| 정한 자리에 없는 파일 | `check-structure` |
| 문서와 코드의 디자인 토큰 불일치 | `check-tokens` |
| PR에 적은 기능의 테스트 없는 완료 조건, 삭제된 테스트 | `check-specs` |
| 기능 코드와 규칙·검사 설정의 동시 수정<br>(검사를 통과하려고 검사를 고치는 일 방지) | `check-scope` |
| `database` 밖의 `idb`, `server` 밖의 `zod`, 공용 패키지의 Next.js | ESLint |

기능정의서의 완료 조건과 테스트는 같은 번호(예: `COMMON-10-2`)를 써서, 테스트가 실패하면 정한 동작을 바로 찾을 수 있습니다.

테스트로 찾지 못하는 불편은 목적이 다른 AI 페르소나 5명에게 과제를 주고 앱을 쓰게 해 찾았습니다. AI의 행동은 실제 사용자와 다를 수 있어([UXAgent](https://arxiv.org/abs/2504.09407)), 결과를 그대로 믿기보다 어떤 이슈가 있는지 확인하는 데 쓰고, 직접 재현한 것 중에서 골라 개선했습니다. ([이슈 #116](https://github.com/gongdlida/cdri-books-junhee-yi/issues/116))

## 5. 폴더 구조 및 주요 코드 설명

### 5-1. 폴더 구조

폴더의 담당뿐 아니라 폴더 안에 어떤 파일이 있는지까지 정해, 에이전트의 산출물을 예측할 수 있게 설계했습니다. 고칠 곳을 폴더와 파일 이름으로 찾을 수 있어, 사람과 에이전트 모두 영향 범위를 파악하기 쉽습니다.

| 구조 | 해결하는 문제 | 이렇게 나눈 이유 |
| --- | --- | --- |
| `apps`·`packages` | 공통 모듈 재사용 불가 | 도서 비의존 로직·토큰의 패키지 격리 |
| `features`·`server`·`database` | 변경 영향 범위 파악 난이도 | 단일 책임 분리 및 `service.ts` 경유 저장소 교체 용이화 |
| 화면 폴더 파일 규약 | 파일 열람 전 역할 파악 불가 | 동일 파일명 규약 배치(shared 기준은 [4-2](#4-2-앱과-분리해-다시-쓸-수-있는-공용-컴포넌트) 참조) |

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

이 구조는 `check-structure`가 강제합니다. 아래는 도서 검색의 폴더이고, 다른 화면도 같은 규약을 따르며, 필요한 파일만 둡니다.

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

### 5-2. 상태 관리 흐름

상태는 목적에 따라 두는 곳이 다릅니다.

| 목적 | 두는 곳 | 예 |
| --- | --- | --- |
| 새로고침·공유에도 유지할 값 | 주소(URL) | 검색어, 검색 조건, 페이지 번호 |
| 서버·저장소에서 가져오는 값 | React Query | 검색 결과, 찜과 검색 기록(IndexedDB)<br>찜은 낙관적 업데이트와 롤백 |
| 한 컴포넌트 안의 화면 상태 | `useState` | 상세 검색 팝업과 검색 기록의 열림, 책 항목의 펼침 |
| 다시 그릴 필요가 없는 값 | `ref` | 입력 중인 검색어<br>검색어의 기준은 주소<br>입력창은 검색할 때 값을 읽고, 주소가 바뀌면 글자만 맞춤 |

- **주소와 조회:** 주소의 검색 조건을 React Query의 조회 키로 써서, 검색 조건이 바뀌면 그 조건의 결과를 자동으로 조회합니다.
- **호출 방향:** 컴포넌트는 hooks로 읽고 쓰며, hooks는 `service.ts`를 거쳐 서버나 IndexedDB를 부릅니다.
- **찜하기:** 버튼을 누르면 저장소를 호출하고 반영되어야 하는 상태라 React Query로 관리합니다. 클라이언트 상태 라이브러리는 쓰지 않았습니다. ([기술 결정](docs/decisions.md))

### 5-3. 주요 코드

**찜하기: 낙관적 업데이트와 롤백**

찜하기를 저장하는 코드입니다. 누르면 바로 바뀌고, 저장하지 못하면 그 책만 되돌립니다. `mutationKey`는 한 책의 저장을, 그 앞부분인 `queryKey`는 모든 책의 찜 저장을 찾습니다. ([`mutations.ts`](apps/web/features/book/shared/hooks/mutations.ts))

![같은 책을 연달아 눌렀을 때의 화면과 저장](docs/images/favorite-order.svg)

```ts
// apps/web/features/book/shared/hooks/mutations.ts (일부)
const { queryKey } = favoritesOptions
const mutationKey = [...queryKey, bookKey]

const mutation = useMutation({
  mutationKey,
  // 같은 책은 누른 순서대로 저장한다. (COMMON-10)
  scope: { id: mutationKey.join() },
  mutationFn: ({ favorite }: SaveFavoriteVariables) =>
    favorite ? addFavorite(favorite) : removeFavorite(GUEST_USER_ID, bookKey),
  onMutate: async ({ favorite }) => {
    await queryClient.cancelQueries({ queryKey })
    const favorites = queryClient.getQueryData(queryKey) ?? []
    queryClient.setQueryData(queryKey, replaceFavorite(favorites, bookKey, favorite))
    return favorites.find((previous) => previous.bookKey === bookKey) ?? null
  },
  onError: (_error, { favorite, isRetry }, previous = null) => {
    // 같은 책을 또 눌렀으면 뒤에 누른 상태를 덮어쓰지 않는다. (COMMON-10)
    if (queryClient.isMutating({ mutationKey }) > 1) return
    // 오류 화면의 `다시 시도`가 캐시를 지웠으면 되돌릴 목록이 없다.
    queryClient.setQueryData(
      queryKey,
      (favorites) => favorites && replaceFavorite(favorites, bookKey, previous),
    )
    // (줄임) 토스트로 알린다. 다시 시도한 저장(isRetry)이 아니면 `다시 시도` 버튼도 준다.
  },
  onSettled: () => {
    // 저장하는 중인 다른 찜이 있을 때 다시 읽으면 그 찜이 잠깐 되돌아간다. 마지막 것이 끝난 뒤에 읽는다.
    if (queryClient.isMutating({ mutationKey: queryKey }) > 1) return
    void queryClient.invalidateQueries({ queryKey })
  },
})
```

**공용 컴포넌트: 앱 의존 차단**

공용 패키지가 앱의 코드를 가져오면 ESLint가 막습니다. ([`react-package.mjs`](packages/config-eslint/react-package.mjs))

```js
// packages/config-eslint/react-package.mjs (일부)
zones: [
  {
    target: './packages',
    from: './apps',
    message: '공용 패키지는 앱을 가져오지 않습니다.',
  },
],
```

**성능: 로고와 메뉴를 다시 만들지 않기**

주소를 읽는 부분만 `Suspense`로 감싸, 로고와 메뉴는 처음 그린 그대로 두고 링크의 주소만 바꿉니다. ([`HeaderLinks.tsx`](apps/web/features/shell/components/elements/HeaderLinks.tsx))

```tsx
// apps/web/features/shell/components/elements/HeaderLinks.tsx (일부)
{/* 주소는 브라우저에서만 읽을 수 있다. 링크까지 감싸면 로고를 다시 만들어 Lighthouse의 LCP가 늦게 나온다. (#111) */}
<Suspense>
  {pathname === PATHS.search && <QueryStringReader onRead={setSearchQueryString} />}
  {pathname === PATHS.favorites && (
    <QueryStringReader onRead={setFavoritesQueryString} />
  )}
</Suspense>
<Logo hasSearch={hasSearch} searchHref={hrefs[PATHS.search]} />
```

그 밖의 주요 코드입니다.

| 위치 | 하는 일 |
| --- | --- |
| [`server/upstream/kakao`](apps/web/server/upstream/kakao/call.ts) | 외부 API 호출, 응답과 실패 정리 |
| [`server/book/search/book-list`](apps/web/server/book/search/book-list/handler.ts) | 화면에 필요한 값만 선별해 전달 |
| [`database/shared/openDatabase.ts`](apps/web/database/shared/openDatabase.ts) | 저장소 열기와 버전 올리기 |
