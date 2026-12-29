# 구조: 이 서비스의 규칙

어느 프로젝트에나 해당하는 규칙은 [`architecture` 스킬](../../../../.agents/skills/architecture/SKILL.md)에 있다.

| 규칙 | 근거 |
| --- | --- |
| 전역 상태 저장소를 두지 않는다 | 우리 결정. 기능정의서의 값은 모두 URL, React Query 캐시, 컴포넌트의 state에 둘 수 있다 |
| 파일은 상대경로(`./`, `../`)로 가져오지 않고 `@/`로 가져온다. `scripts`는 Node.js로 바로 실행하므로 상대경로로 가져온다. ESLint가 확인한다 | 우리 결정. 코드의 가독성을 높인다 |
| 두 화면이 함께 쓰는 도서 항목은 `features/book/shared/components/elements/BookItem`에 둔다 | 우리 결정 |
| 책 타입에 찜 여부를 넣지 않고, `BookItem`은 찜을 알지 못한다 | 우리 결정. 이유는 [기술 결정](../../../../docs/decisions.md#찜하기)에 있다 |
