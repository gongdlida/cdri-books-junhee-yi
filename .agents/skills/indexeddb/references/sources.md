# IndexedDB: 근거

규칙을 고치거나 의심될 때만 읽는다. 순서는 `SKILL.md`의 규칙과 같다.

- **공식 문서가 요구함**: 지키지 않으면 동작하지 않거나, 문서가 반드시 하라고 적었다.
- **공식 문서가 권장함**: 문서가 더 나은 방법으로 안내한다.
- **우리 결정**: 문서가 정하지 않았거나 문서보다 엄격하다. 링크는 참고한 곳이다.

확인한 날: 2026-12-27. MDN, idb 8.0.4

## 구조와 버전

| 규칙 | 근거 |
| --- | --- |
| 데이터마다 폴더, DB는 하나 | 우리 결정 |
| 이름은 상수로 | 우리 결정 |
| `upgrade` | 공식 문서가 요구함. [IndexedDB 사용법](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) |
| 연결 닫기 | 공식 문서가 요구함. [IndexedDB 사용법](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) |

## 트랜잭션

| 규칙 | 근거 |
| --- | --- |
| DB 작업만 기다리기 | 공식 문서가 요구함. [IDBTransaction](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction). 요청이 남아 있지 않으면 자동으로 끝난다는 설명에서 나온 규칙이다 |
| 한 트랜잭션 | 우리 결정. [IndexedDB 사용법](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB). 문서의 예제와 같은 방법이다 |
| 성공 시점 | 공식 문서가 요구함. [IDBTransaction](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction) |

## 실패

| 규칙 | 근거 |
| --- | --- |
| 오류 던지기 | 우리 결정. [저장 공간](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). 문서는 오류를 처리하라고 권한다 |

파일의 역할을 나눈 표는 우리 결정이다.
