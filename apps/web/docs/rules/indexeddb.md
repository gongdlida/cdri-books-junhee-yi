# IndexedDB: 이 서비스의 규칙

어느 프로젝트에나 해당하는 규칙은 [`indexeddb` 스킬](../../../../.agents/skills/indexeddb/SKILL.md)에 있다.

## 위치와 구조

| 대상 | 위치나 값 |
| --- | --- |
| DB를 여는 코드, 버전, 저장소와 인덱스 | `database/openDatabase.ts` |
| 검색 기록을 저장하고 읽는 함수 | `database/searchHistoryStorage.ts`의 `getSearchHistory(userId)`, `addSearchKeyword(userId, keyword)`, `removeSearchKeyword(userId, keyword)`. 모두 `Promise`를 돌려준다 |
| 검색 기록의 저장소 | 이름은 `searchHistory`, 키는 `[userId, keyword]` |
| 최근순 정렬에 쓰는 인덱스 | `[userId, searchedAt]` |
| 로그인 전 `userId` | `guest` |

## 규칙

| 규칙 | 근거 |
| --- | --- |
| 검색 기록은 검색어마다 한 줄로 저장한다 | 우리 결정(D-05) |
| 저장된 값은 zod로 확인하지 않는다. 구조가 바뀌면 DB 버전을 올리면서 옛 데이터를 바꾼다 | 우리 결정 |
| DB 버전을 올린 배포는 되돌리지 않고 새 배포로 고친다 | 우리 결정. [옛 코드는 더 높은 버전의 DB를 열지 못한다](https://developer.mozilla.org/en-US/docs/Web/API/IDBRequest/error) |
