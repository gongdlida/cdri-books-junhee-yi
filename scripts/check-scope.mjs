// 규칙이나 검사 설정을 기능 코드와 한 PR에서 고치면 실패한다. 통과시키려고 검사를 고치는 일을 막는다.
import { git } from './list-files.mjs'

const BASE = 'origin/main'

const RULES = [
  /^package\.json$/,
  /^AGENTS\.md$/,
  /^\.agents\//,
  /^\.claude\//,
  /^\.github\/workflows\//,
  /^\.husky\//,
  /^commitlint\.config\.mjs$/,
  /^prettier\.config\.mjs$/,
  /^\.prettierignore$/,
  /^scripts\//,
  /^packages\/config-(?:eslint|typescript)\//,
  /^(?:apps|packages)\/[^/]+\/(?:eslint\.config\.mjs|tsconfig\.json)$/,
  /^apps\/web\/(?:vitest\.config\.mts|playwright\.config\.ts)$/,
  /^apps\/web\/docs\/rules\//,
]
const FEATURES = /^apps\/web\/(?:app|features|server|database)\/.*(?<!\.md)$/

// 파일을 옮긴 것도 원래 위치까지 보이도록 삭제와 추가로 나눈다.
const changed = [
  ...new Set([
    ...git('diff', '--name-only', '--no-renames', '-z', '--merge-base', BASE),
    ...git('ls-files', '-z', '--others', '--exclude-standard'),
  ]),
]

const rules = changed.filter((path) => RULES.some((pattern) => pattern.test(path)))
const features = changed.filter((path) => FEATURES.test(path))

if (rules.length > 0 && features.length > 0) {
  console.error('규칙과 검사 설정은 기능 코드와 다른 PR로 고칩니다.')
  console.error(
    ['', '규칙과 검사 설정', ...rules, '', '기능 코드', ...features].join('\n'),
  )
  process.exit(1)
}
