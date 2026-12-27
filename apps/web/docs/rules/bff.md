# BFF: 이 서비스의 규칙

Kakao 책 검색 API를 부르고 화면에 돌려주는 방법을 정한다. 어느 프로젝트에나 해당하는 규칙은 [`bff` 스킬](../../../../.agents/skills/bff/SKILL.md)에 있다.

## 위치

| 대상 | 위치 |
| --- | --- |
| 책 검색의 주소 | `/api/book/search/book-list` |
| 책 검색의 처리 | `server/book/search/book-list` |
| Kakao의 주소, 키, 제한 시간, 호출 | `server/upstream/kakao/call.ts` |
| Kakao 응답을 확인하는 zod | `server/upstream/kakao/schema.ts` |
| API 키 | `apps/web/.env`의 `KAKAO_REST_API_KEY`. 저장소에 올리지 않는다 |

## 제한 시간

| 규칙 | 근거 |
| --- | --- |
| BFF는 Kakao의 응답을 3초까지 기다린다 | 우리 결정. 화면이 한 번 더 시도해도 약 7초 뒤에는 오류를 보여준다 |
| 화면은 BFF의 응답을 5초까지 기다린다 | 우리 결정. BFF가 시간 초과를 알릴 때까지 기다려야 한다 |

## 응답

| 규칙 | 근거 |
| --- | --- |
| 화면에 보이는 정보가 하나라도 없는 책은 그 책만 뺀다. 기준은 기능정의서의 [값이 없는 책](../../features/book/shared/spec.md#값이-없는-책)을 따른다 | 우리 결정(COMMON-18) |
| 뺀 책이 있으면 요청마다 서버에 경고 로그를 한 줄 남긴다. 뺀 책이 여러 권이어도 한 줄에 묶는다. 적을 항목은 기능정의서의 [뺀 책의 기록](../../features/book/shared/spec.md#뺀-책의-기록)을 따르고, API 키는 적지 않는다 | 우리 결정(COMMON-18) |
| 받은 책이 1권 이상인데 모두 빠지면 502를 준다 | 우리 결정. 결과가 없는 것처럼 보이지 않게 한다 |
| 총 건수와 마지막 페이지를 함께 내려준다 | 우리 결정. Kakao는 [전체 페이지 수를 알려주지 않는다](https://developers.kakao.com/docs/latest/ko/daum-search/dev-guide) |
| 마지막 페이지는 `total_count`를 10으로 나눠 올린 값이다. 1보다 작으면 1, 50보다 크면 50으로 한다 | 우리 결정. `pageable_count`는 요청한 페이지까지만 센 수라 쓰지 않는다 |
| `is_end`가 참이고 받은 책이 있으면, 요청한 페이지와 계산한 마지막 페이지 중 작은 값을 마지막 페이지로 한다 | 우리 결정. 중복된 책이 빠지면 계산보다 일찍 끝난다 |

## 오류

| 규칙 | 근거 |
| --- | --- |
| Kakao가 한도 초과를 알리면 503과 한도 초과 `code`를 준다 | 우리 결정. [429](https://www.rfc-editor.org/rfc/rfc6585#section-4)는 요청한 사람이 너무 많이 보냈다는 뜻이다. 한도는 앱 전체가 함께 쓰므로 [지금 제공할 수 없는 상태](https://www.rfc-editor.org/rfc/rfc9110#section-15.6.4)로 알린다 |
| Kakao의 401과 403에는 503을 준다 | 우리 결정. 사용자가 아니라 서버 설정의 문제다 |
| API 키가 없으면 Kakao를 부르지 않고 503을 준다 | 우리 결정. 사용자가 아니라 서버 설정의 문제다 |
| Kakao의 그 밖의 4xx는 같은 상태로 준다 | 우리 결정 |
| 실패한 요청은 서버 로그에 한 줄 남긴다. 경로, Kakao의 상태, BFF의 `code`, 원본 에러의 종류, 걸린 시간을 적는다. 검색어, 키, 원본 에러의 메시지는 적지 않는다 | 우리 결정 |
| 예상하지 못한 오류(`INTERNAL_ERROR`)의 로그에는 코드 위치도 남긴다. 이때만 여러 줄이 된다 | 우리 결정 |

- 책 검색(`dapi.kakao.com`)의 오류 형식은 문서에 없다. 일반 API의 한도 초과인 [400과 `code` `-10`](https://developers.kakao.com/docs/ko/rest-api/error-code), 광고 API의 한도 초과이면서 표준 상태인 [429](https://developers.kakao.com/docs/ko/rest-api/reference#response-status-code)를 모두 한도 초과로 본다. 실제 응답은 확인하지 못했다.
- 책 검색의 한도는 [하루 30,000번](https://developers.kakao.com/docs/ko/getting-started/quota)이다. 책 검색의 키 오류는 `errorType`과 `message`로 온다.
- Kakao는 서버 내부 오류(`-1`), 서비스 점검(`-7`), 내부 시간 초과(`-603`)도 [400으로 준다](https://developers.kakao.com/docs/ko/rest-api/error-code)고 안내한다. 책 검색에서도 같은 형식인지 확인되지 않아 따로 나누지 않고, 그 밖의 4xx로 다룬다.
