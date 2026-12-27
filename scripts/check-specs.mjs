// 기능마다 완료 조건이, 완료 조건마다 테스트가 있고 모든 기능정의서가 맵에 있는지 확인한다.
// 기능정의서를 구현보다 먼저 병합하므로, 테스트는 기능 코드나 테스트를 고칠 때만 확인한다.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { FEATURE_CODE, listChangedFiles, listFiles } from './list-files.mjs'

const MAP = 'apps/web/docs/README.md'

const read = (path) => readFileSync(path, 'utf8')

const specs = listFiles('apps/web/features/**/spec.md')
const documents = existsSync(MAP) ? [MAP, ...specs] : specs

const mapLinks = existsSync(MAP)
  ? [...read(MAP).matchAll(/\]\(([^)\s#]+)/g)].map(([, link]) =>
      resolve(dirname(MAP), link),
    )
  : []

// test.skip이나 주석으로 막아 둔 테스트는 세지 않는다.
const TEST_TITLE =
  /^\s*(?:test|it)(?:\.(?:each|for)\([\s\S]*?\))?\(\s*(['"`])([\s\S]*?)\1/gm
const testedIds = new Set(
  listFiles('apps/web/tests/**/*.ts')
    .flatMap((path) => [...read(path).matchAll(TEST_TITLE)])
    .flatMap(([, , title]) => title.match(/\b[A-Z]+-\d+-\d+\b/g) ?? []),
)

const needsTests = listChangedFiles().some(
  (path) => FEATURE_CODE.test(path) || path.startsWith('apps/web/tests/'),
)

const problems = [
  ...specs
    .filter((path) => !mapLinks.includes(resolve(path)))
    .map((path) => `${path}: ${MAP}에 링크가 없습니다.`),
  ...documents.flatMap((path) => {
    const text = read(path)
    // D-00은 기능이 아니라 결정의 번호다.
    const features = [...text.matchAll(/^\| ([A-Z]+-\d+) \|/gm)]
      .map(([, id]) => id)
      .filter((id) => !id.startsWith('D-'))
    const conditions = [...text.matchAll(/^- \*\*([A-Z]+-\d+-\d+)\*\*/gm)].map(
      ([, id]) => id,
    )

    return [
      ...features
        .filter((id) => !conditions.some((condition) => condition.startsWith(`${id}-`)))
        .map((id) => `${path}: ${id} 기능에 완료 조건이 없습니다.`),
      ...conditions
        .filter((id) => needsTests && !testedIds.has(id))
        .map((id) => `${path}: ${id} 완료 조건을 확인하는 테스트가 없습니다.`),
    ]
  }),
]

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
