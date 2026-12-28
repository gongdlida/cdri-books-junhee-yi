# React Query: 이 서비스의 규칙

어느 프로젝트에나 해당하는 규칙은 [`react-query` 스킬](../../../../.agents/skills/react-query/SKILL.md)에 있다.

| 규칙 | 근거 |
| --- | --- |
| 받은 결과 없이 불러오는 동안에는 이전 목록 대신 스켈레톤을 보여주고, 이미 받은 결과를 다시 불러오는 동안에는 그 결과를 그대로 보여준다. 두 경우 모두 검색 중임을 알린다 | 우리 결정(D-09) |
| 검색어가 없으면 요청하지 않는다 | 우리 결정. Kakao API의 필수 값이다 |
| 책의 조회 키는 `['books', { query, target, page }]`로 한다. 전체 검색은 `target`이 `undefined`다 | 우리 결정(SEARCH-14). 조건이 다르면 결과도 다르다. [값이 `undefined`인 항목은 키를 바꾸지 않는다](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) |
| 검색 기록의 조회 키는 `['searchHistory', userId]`로 한다 | 우리 결정 |
| 찜의 조회 키는 `['favorites', userId]`로 한다 | 우리 결정 |
| 같은 책의 찜은 `scope`로 묶어 누른 순서대로 저장한다 | 우리 결정(COMMON-10). [`scope`의 `id`가 같으면 차례로 실행한다](https://tanstack.com/query/latest/docs/framework/react/guides/mutations#mutation-scopes) |
| 찜은 인터넷이 끊겨도 바로 읽고 저장한다. `packages/react-query`의 기본값인 `networkMode: 'always'`를 그대로 쓴다 | 우리 결정(COMMON-10). [React Query의 기본값 `online`은 인터넷이 끊기면 실행하지 않고 기다린다](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode#network-mode-online) |
| 찜을 저장하지 못하면 목록 전체가 아니라 그 책만 되돌린다 | 우리 결정(D-18). 전체를 되돌리면 그 사이에 찜한 다른 책이 화면에서 사라질 수 있다. 되돌린 뒤의 동작은 기능정의서의 [찜을 저장하지 못했을 때](../../features/book/shared/spec.md#찜을-저장하지-못했을-때)를 따른다 |
| 찜의 실패 토스트는 `useMutation`의 `onError`에서 띄우고, 토스트의 자리는 공통 레이아웃에 둔다 | 우리 결정(COMMON-10). 페이지를 옮겨도 실행된다. [`mutate`에 넘긴 콜백은 컴포넌트가 사라지면 실행되지 않는다](https://tanstack.com/query/latest/docs/framework/react/guides/mutations#mutation-side-effects) |
| 주소의 페이지 번호는 요청하기 전에 1부터 50까지로 맞춘다. 1보다 작거나 숫자가 아니면 1, 50보다 크면 50으로 한다 | 우리 결정(APP-08). 그대로 보내면 BFF가 400을 준다 |
| 주소의 검색 조건이 `title`, `person`, `publisher`가 아니면 `target` 없이 요청한다 | 우리 결정(SEARCH-04) |
| 페이지 번호가 받은 마지막 페이지보다 크면 마지막 페이지를 요청하고, 그 밖의 페이지에 책이 없으면 1페이지를 요청한다 | 우리 결정(APP-08, SEARCH-03) |
| 다른 페이지를 보여줄 때는 주소의 페이지 번호도 그 페이지로 바꾸고, 방문 기록을 추가하지 않는다 | 우리 결정(APP-08). 추가하면 뒤로 가기를 눌렀을 때 잘못된 주소로 돌아간다 |
| 결과가 있으면 결과를 보여주고(0건이면 빈 목록), 없으면 실패, 불러오는 중 순서로 확인한다. `react-query` 스킬의 순서 대신 이 순서를 따른다 | 우리 결정(SEARCH-18-11). 다시 불러오다 실패하면 받아 둔 결과가 있어도 React Query의 상태는 실패다 |
