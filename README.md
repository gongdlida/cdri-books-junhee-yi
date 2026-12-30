# CERTICOS BOOKS

Kakao 책 검색 API로 책을 찾고, 마음에 드는 책을 찜해 모아 보는 웹 서비스입니다.

스펙을 먼저 정하면 같은 규격의 화면과 코드가 나오도록 모노레포, 규칙, 디자인 시스템을 갖추고, 그 위에서 이 서비스를 만들었습니다.

| 화면 | 할 수 있는 일 |
| --- | --- |
| 도서 검색 `/` | 전체 검색과 상세 검색(제목, 저자명, 출판사), 최근 검색어 8개, 10권씩 나눈 페이지 |
| 책 항목 | 상세보기로 펼치기, 구매하기, 찜하기 |
| 내가 찜한 책 `/favorites` | 최근에 찜한 순서로 보기, 찜 해제 |

검색어, 검색 조건, 페이지 번호를 주소에 두어 새로고침하거나 주소를 공유해도 같은 결과가 보입니다. 화면 폭 320px부터 지원하고, 모든 기능을 키보드로 쓸 수 있습니다.

## 실행 방법

Node.js 24(24.14.1 이상)와 pnpm 10(10.28.2 이상)이 필요합니다.

1. `apps/web/.env` 파일을 만들고 [Kakao REST API 키](https://developers.kakao.com/docs/ko/app-setting/app#rest-api-key)를 넣습니다.

   ```
   KAKAO_REST_API_KEY=발급받은 키
   ```

2. 설치하고 실행합니다.

   ```bash
   pnpm install
   pnpm dev
   ```

3. http://localhost:3000 을 엽니다.

| 명령어 | 하는 일 |
| --- | --- |
| `pnpm build`, `pnpm start` | 배포용으로 빌드하고 실행 |
| `pnpm check` | 모든 검사. 화면 테스트에는 `pnpm --filter web exec playwright install chromium`이 먼저 필요합니다 |
| `pnpm lighthouse` | 성능과 접근성을 재고 결과를 표와 보고서로 보여줍니다. API 키 없이도 잴 수 있습니다 |
| `pnpm --filter @repo/ui dev` | 공용 컴포넌트를 Storybook으로 보기 |

## 강조하고 싶은 기능

### 1. 누르면 바로 바뀌고, 실패하면 되돌리는 찜하기

하트를 누르면 저장이 끝나기를 기다리지 않고 화면을 먼저 바꿉니다. 저장하지 못하면 그 책만 누르기 전으로 되돌리고, 토스트의 `다시 시도`로 처음에 원한 상태를 다시 저장합니다. 자동으로 다시 시도하지는 않습니다. 그동안 찜이 된 줄 알고 페이지를 떠날 수 있기 때문입니다.

- 하트는 자기 책의 찜 여부만 구독합니다. 한 권을 찜해도 다른 책은 다시 그려지지 않습니다.
- 같은 책을 잇달아 누르면 누른 순서대로 저장합니다.
- 코드: [`mutations.ts`](apps/web/features/book/shared/hooks/mutations.ts), [`queries.ts`](apps/web/features/book/shared/hooks/queries.ts)

### 2. 페이지를 옮겨도 흔들리지 않는 검색 결과

페이지를 옮기는 동안 총 건수와 페이지 번호는 그대로 두고 목록 자리에만 스켈레톤을 보여줍니다. 스켈레톤은 책 한 권의 높이와 표지, 금액, 버튼의 자리까지 맞춰, 제목이 한 줄이면 결과가 올 때 페이지 번호가 움직이지 않습니다.

- 결과 없음, 인터넷 끊김, 그 밖의 실패를 구분해 알립니다. 한도 초과처럼 다시 해도 소용없는 오류에는 `다시 시도`를 보여주지 않습니다.
- 코드: [`SearchContent.tsx`](apps/web/features/book/search/components/elements/SearchContent.tsx), [`queries.ts`](apps/web/features/book/search/hooks/queries.ts)

### 3. 스펙에서 시작해 같은 규격으로 나오는 개발 방식

화면과 동작을 [기능정의서](apps/web/docs/README.md)에 먼저 적고, 그 문서대로 만들고 확인합니다. 기능정의서, 이슈, 테스트, PR이 같은 번호로 이어집니다. 찜을 저장하지 못했을 때의 안내는 이렇게 만들었습니다.

| 단계 | 남은 것 |
| --- | --- |
| 1. 동작을 정합니다 | [찜을 저장하지 못했을 때](apps/web/features/book/shared/spec.md#찜을-저장하지-못했을-때) |
| 2. 할 일을 나눕니다 | [이슈 #91](https://github.com/gongdlida/cdri-books-junhee-yi/issues/91) |
| 3. 완료 조건마다 테스트를 둡니다 | [`COMMON-10-2`부터 시작하는 테스트](apps/web/tests/e2e/book/shared/save-failure.test.ts) |
| 4. 화면과 완료 조건을 확인합니다 | [PR #104](https://github.com/gongdlida/cdri-books-junhee-yi/pull/104) |

- **형식과 구조는 도구가 확인합니다.** `pnpm check`가 테스트 없는 완료 조건, 정한 자리에 없는 파일, 디자인 토큰과 문서의 차이를 찾습니다. 그래서 사람은 기능과 화면을 중심으로 리뷰합니다. 판단이 필요한 코드는 PR의 `개발자가 확인할 것`에 모읍니다.
- **개발을 몰라도 요청할 수 있도록 설계했습니다.** 에이전트는 화면과 사용자에게 일어나는 일만 묻고, 개발에 관한 것은 규칙으로 미리 정해 둡니다.
- AI 에이전트를 함께 썼습니다. 에이전트가 따를 규칙은 [`AGENTS.md`](AGENTS.md)에, 이슈부터 병합까지의 순서는 [작업 관리](docs/work-management.md)에 있습니다.

## 폴더 구조

```
apps/web/
├── app/          주소와 레이아웃, API 경로
├── features/     화면. {도메인}/{화면 또는 shared}
├── server/       Kakao를 부르는 서버 코드(BFF)
├── database/     브라우저 저장소(IndexedDB)
└── tests/        단위 테스트와 화면 테스트
packages/
├── ui/           공용 컴포넌트와 아이콘
├── http/         요청, 제한 시간, 오류의 종류
├── react-query/  React Query의 공통 설정
└── config-*/     ESLint, Tailwind, TypeScript 설정
```

`packages`에는 도서를 몰라도 되는 것만 둡니다. 같은 공통 로직과 디자인 시스템으로 여러 프로젝트를 만들 수 있게 하기 위해서입니다.

### 데이터가 지나가는 길

```
검색    컴포넌트 → hooks → service.ts → /api/book/search/book-list → server → Kakao
찜      컴포넌트 → hooks → service.ts → database → IndexedDB
```

`idb`는 `database`에서만, `zod`는 `server`에서만 쓰도록 ESLint가 막습니다. 자세한 규칙은 [아키텍처 규칙](apps/web/docs/rules/architecture.md)에 있습니다.

### 주요 코드

| 위치 | 하는 일 |
| --- | --- |
| [`server/upstream/kakao`](apps/web/server/upstream/kakao/call.ts) | Kakao를 부르고 응답을 확인합니다. API 키는 서버에서만 씁니다. 제목, 출판사, 구매 링크가 없는 책은 빼고 로그를 남깁니다 |
| [`server/book/search/book-list`](apps/web/server/book/search/book-list/handler.ts) | 화면에 필요한 값만 골라 내려줍니다 |
| [`features/book/shared`](apps/web/features/book/shared/components/elements/BookItem/index.tsx) | 두 화면이 함께 쓰는 책 항목, 목록, 찜하기 |
| [`database/shared/openDatabase.ts`](apps/web/database/shared/openDatabase.ts) | 저장소를 열고 버전을 올립니다 |
| [`packages/ui`](packages/ui/components/Button/Button.tsx) | 버튼, 입력창, 페이지 번호, 팝업, 선택 목록, 다이얼로그, 토스트. 색과 글자는 [`DESIGN.md`](DESIGN.md)의 토큰만 씁니다 |

## 라이브러리 선택 이유

| 라이브러리 | 이유 |
| --- | --- |
| Next.js | 화면과 BFF를 함께 개발합니다 |
| React Query | 필수 스택입니다. 찜도 버튼을 누르면 서버를 호출하고 반영하는 것으로 보고 같은 방식으로 관리합니다 |
| IndexedDB(`idb`) | 찜과 검색 기록을 확장하기에 맞습니다 |
| zod | TypeScript의 타입은 실행할 때 사라집니다. 밖에서 들어오는 Kakao 응답을 BFF에서 확인해 예측 가능성을 높입니다 |
| Base UI | 헤드리스 컴포넌트로 동작을 맡기고 스타일링에 집중합니다. 모두 직접 만들면 드는 자원이 이 과제에 맞지 않습니다 |
| `class-variance-authority`, `tailwind-merge` | 많아지는 스타일을 정리하고, 필요한 곳에서 `className`으로 조정합니다 |
| Tailwind CSS | (작성 전) |
| Vitest, Playwright | (작성 전) |

그 밖의 결정과 이유는 [기술 결정](docs/decisions.md)에 있습니다.

## 성능과 접근성

[Core Web Vitals](https://web.dev/articles/vitals)와 [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)의 기준으로 쟀습니다. 배포용으로 빌드한 앱에서 검색 전, 검색 결과, 내가 찜한 책을 5번씩 잰 가운데 값입니다. `pnpm lighthouse`로 다시 잴 수 있습니다.

| 모바일 | 기준 | 고치기 전 | 고친 뒤 |
| --- | --- | --- | --- |
| 가장 큰 내용이 보이는 시간(LCP) | 2.5초 이하 | 3.3~3.6초 | **0.9초** |
| 성능 점수 | 90점 이상 | 90~92점 | **100점** |

- **원인**: 헤더의 로고와 메뉴를 처음 그린 직후 똑같은 것으로 다시 만들었습니다. 링크의 주소만 바꾸게 고쳤습니다. ([이슈 #111](https://github.com/gongdlida/cdri-books-junhee-yi/issues/111))
- **사용자가 느끼는 속도는 거의 같습니다.** 위의 값은 Lighthouse가 느린 휴대폰과 통신을 가정해 계산한 것입니다. 실제로 느리게 해서 재면 고치기 전과 후가 모두 약 1.9초입니다.
- 고치기 전에 잰 데스크톱의 LCP는 0.7~0.9초, 화면이 밀리는 정도(CLS)는 모바일과 데스크톱 모두 0입니다.
- 접근성은 96~97점입니다. 점수를 깎은 것은 색 대비이고, 시안의 색을 따랐습니다.
- 찜하고 페이지를 옮겨 책을 펼칠 때의 반응 시간(INP)은 모바일에서 69ms였습니다. 한 번만 잰 값이고, 다른 프로그램으로 컴퓨터가 바쁠 때는 기준인 200ms를 넘기도 했습니다.
- 재는 동안 Kakao의 응답과 표지는 실제와 비슷하게 만든 더미를 씁니다.

## 사용성

AI 페르소나로 점검해 불편을 찾고, 직접 재현해 확인한 것만 고쳤습니다. 실제 사용자로 확인한 결과는 아닙니다. 조건 6개로 3번씩, 모두 18번 실행했습니다.

| 검색한 뒤 처음 화면으로 돌아가기 | 고치기 전 | 고친 뒤 |
| --- | --- | --- |
| 성공 | 18번 중 17번 | **18번 중 18번** |
| 필요한 행동 수 | 9~16번 | **2~5번** |

- **원인**: 로고를 눌러도, 검색어를 지우고 Enter를 눌러도 마지막 검색이 그대로 나왔습니다. 둘 다 처음 화면으로 갈 수 있게 고쳤습니다. 로고를 누르면 검색을 초기화할지 먼저 묻습니다. ([이슈 #63](https://github.com/gongdlida/cdri-books-junhee-yi/issues/63))
- 실험 방법과 찾은 불편은 [이슈 #116](https://github.com/gongdlida/cdri-books-junhee-yi/issues/116)에, 영상을 보고 고친 화면은 [이슈 #118](https://github.com/gongdlida/cdri-books-junhee-yi/issues/118)에 있습니다.

## 시안과 다르게 한 것

| 항목 | 다르게 한 것 | 이유 |
| --- | --- | --- |
| 데스크톱 헤더 | 로고와 메뉴를 책 목록의 양 끝에 맞췄습니다 | 메뉴 선택, 검색, 책 목록의 흐름이 끊기지 않아야 합니다 |
| 데스크톱 검색창 | 폭을 480px로 두지 않고 책 목록의 폭을 채웁니다 | 헤더를 목록에 맞추니 검색창의 오른쪽이 비어 보여 어색했습니다 |
| 저자 | 제목 옆이 아니라 아래에 둡니다 | 정보의 표기 위치가 예측 가능해야 합니다 |
| 출판사 | 저자 아래에 더했습니다 | 출판사로 검색했을 때 맞게 찾았는지 목록에서 바로 확인합니다 |
| 찜 버튼 | 하트에 흰 테두리를 두르고 접힌 책에서 조금 키웠습니다 | 찜이 잘 보이지 않았습니다 |
| 펼친 책의 표지 | 폭을 210px에서 최대 193px로 줄였습니다 | 하트가 표지 그림 안에 들어와야 합니다 |
| 상세 검색의 결과 | 건수 앞에 `도서 검색 결과` 대신 `제목 '달팽이' 검색 결과`처럼 조건과 검색어를 보여줍니다 | 상세 검색을 한 뒤 어떤 조건으로 찾았는지 알 수 없었습니다 |
| 정보가 없는 책 | 빼지 않고 `가격 정보 없음` 같은 문구나 기본 표지를 보여줍니다. 가격이 없으면 버튼은 `판매처 확인`입니다 | 한 페이지에 10권이 모두 나와야 합니다 |
| 결과가 없는 화면 | 책 그림과 문구를 남은 영역의 세로 가운데에 둡니다 | 화면의 중앙에 있지 않았습니다 |
| 모바일 화면 | 768px보다 좁으면 세로로 쌓습니다 | 시안에 없지만 휴대폰으로도 쓸 수 있어야 합니다 |

시안에 없어 정한 동작은 [기능정의서](apps/web/docs/README.md)에 `[결정]`으로 표시했습니다.

## 알아 둘 것

- 검색 결과는 500권까지 볼 수 있습니다. Kakao가 한 번에 10권씩 50페이지까지만 주기 때문입니다. 총 건수는 전체 수를 보여줍니다.
- 제목, 출판사, 구매 링크 중 하나라도 없는 책만 목록에서 뺍니다. 이런 책이 있으면 한 페이지가 10권보다 적을 수 있습니다. 실제 검색으로 확인한 650권 남짓에는 없었습니다.
- 찜과 검색 기록은 쓰던 브라우저에만 저장됩니다.
- 로그인은 만들지 않았습니다. 찜을 책이 아니라 회원의 데이터로 보고 사용자별로 저장하므로, 지금은 모두 게스트의 찜입니다.

### 확인하지 못한 것

- 실제 Safari와 휴대폰. 화면 테스트는 `main`에 병합할 때 Chromium, Firefox, WebKit에서 실행하지만, WebKit이 Safari와 똑같지는 않습니다.
- Firefox와 Safari에서 한글을 조합하는 중에 누른 `Enter`. Chromium에서만 자동으로 확인합니다.
- 화면 낭독기로 실제로 읽는 것
- 개발을 모르는 사람이 실제로 요청해 보는 것
- Kakao의 실제 한도 초과와 서버 오류. 정해 둔 응답으로 확인했습니다.
