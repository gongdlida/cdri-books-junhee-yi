# 구조: 이 서비스의 규칙

어느 프로젝트에나 해당하는 규칙은 [`architecture` 스킬](../../../../.agents/skills/architecture/SKILL.md)에 있다.

| 규칙 | 근거 |
| --- | --- |
| 전역 상태 저장소를 두지 않는다 | 우리 결정. 기능정의서의 값은 모두 URL, React Query 캐시, 컴포넌트의 state에 둘 수 있다 |
