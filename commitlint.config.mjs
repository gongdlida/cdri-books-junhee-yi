// 종류와 작업 범위는 docs/work-management.md의 커밋 규칙과 같아야 한다.
const types = ['feat', 'fix', 'refactor', 'docs', 'test', 'perf', 'chore']
const scopes = ['book-search', 'book-item', 'favorites', 'ui', 'bff', 'platform', 'spec']

/** @type {import('@commitlint/types').UserConfig} */
const config = {
  rules: {
    'type-empty': [2, 'never'],
    'type-enum': [2, 'always', types],
    'scope-empty': [2, 'never'],
    'scope-enum': [2, 'always', scopes],
    'subject-empty': [2, 'never'],
  },
}

export default config
