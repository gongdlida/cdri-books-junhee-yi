// 규칙, 디자인 시스템, 검사 설정을 기능 코드와 한 PR에서 고치면 실패한다. 통과시키려고 검사를 고치는 일을 막는다.
import { FEATURE_CODE, listChangedFiles } from './list-files.mjs'

const RULES = [
  /^package\.json$/,
  /^AGENTS\.md$/,
  /^DESIGN\.md$/,
  /^\.agents\//,
  /^\.claude\//,
  /^\.github\/workflows\//,
  /^\.husky\//,
  /^commitlint\.config\.mjs$/,
  /^prettier\.config\.mjs$/,
  /^\.prettierignore$/,
  /^scripts\//,
  /^packages\/config-(?:eslint|tailwind|typescript)\//,
  /^(?:apps|packages)\/[^/]+\/(?:eslint\.config\.mjs|tsconfig\.json)$/,
  /^apps\/web\/(?:vitest\.config\.mts|playwright\.config\.ts)$/,
  /^apps\/web\/docs\/(?:design\.md$|rules\/)/,
]

const changed = listChangedFiles()
const rules = changed.filter((path) => RULES.some((pattern) => pattern.test(path)))
const features = changed.filter((path) => FEATURE_CODE.test(path))

if (rules.length > 0 && features.length > 0) {
  console.error('규칙, 디자인 시스템, 검사 설정은 기능 코드와 다른 PR로 고칩니다.')
  console.error(
    ['', '규칙, 디자인 시스템, 검사 설정', ...rules, '', '기능 코드', ...features].join(
      '\n',
    ),
  )
  process.exit(1)
}
