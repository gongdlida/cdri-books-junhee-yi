// 기능마다 완료 조건이 있고 모든 기능정의서가 맵에 있는지 확인한다.
// 구현을 자식 이슈로 나눠 올리므로, 테스트는 PR 본문의 `기능 번호`에 적은 기능만 요구한다.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { FEATURE_CODE, git, listChangedFiles, listFiles } from './list-files.mjs'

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
const listTestedIds = (sources) =>
  new Set(
    sources
      .flatMap((source) => [...source.matchAll(TEST_TITLE)])
      .flatMap(([, , title]) => title.match(/\b[A-Z]+-\d+-\d+\b/g) ?? []),
  )

const testedIds = listTestedIds(listFiles('apps/web/tests/**/*.ts').map(read))

const base = git('merge-base', 'origin/main', 'HEAD')[0].trim()
const testedInBase = listTestedIds(
  git('ls-tree', '-r', '-z', '--name-only', base, '--', 'apps/web/tests')
    .filter((path) => path.endsWith('.ts'))
    .map((path) => git('show', `${base}:${path}`).join('')),
)

const written = process.env.PR_BODY?.match(/기능 번호:[^\S\n]*(.*)/)?.[1].trim() ?? ''
const declaredIds = written.match(/\b[A-Z]+-\d+\b/g) ?? []
const isPullRequest = process.env.GITHUB_EVENT_NAME === 'pull_request'
const changesFeature = listChangedFiles().some((path) => FEATURE_CODE.test(path))

const specIds = new Set(
  documents.flatMap((path) =>
    [...read(path).matchAll(/^- \*\*([A-Z]+-\d+)-\d+\*\*/gm)].map(([, id]) => id),
  ),
)

const problems = [
  ...(isPullRequest && changesFeature && declaredIds.length === 0 && written !== '없음'
    ? [
        'PR 본문의 `기능 번호`에 이 PR에서 끝내는 기능을 적습니다. 없으면 `없음`이라고 적습니다.',
      ]
    : []),
  ...(written.includes('~')
    ? ['PR 본문의 `기능 번호`는 `~`로 줄이지 않고 하나씩 적습니다.']
    : []),
  ...declaredIds
    .filter((id) => !specIds.has(id))
    .map((id) => `${id}: 기능정의서에 없는 기능 번호입니다.`),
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
        .filter((id) => !testedIds.has(id))
        .filter((id) => declaredIds.includes(id.replace(/-\d+$/, '')))
        .map((id) => `${path}: ${id} 완료 조건을 확인하는 테스트가 없습니다.`),
      ...conditions
        .filter((id) => !testedIds.has(id) && testedInBase.has(id))
        .map((id) => `${path}: ${id} 완료 조건의 테스트가 main에는 있는데 없어졌습니다.`),
    ]
  }),
]

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}

const untestedIds = documents
  .flatMap((path) => [...read(path).matchAll(/^- \*\*([A-Z]+-\d+-\d+)\*\*/gm)])
  .map(([, id]) => id)
  .filter((id) => !testedIds.has(id))
if (untestedIds.length > 0) {
  console.log(
    `아직 테스트가 없는 완료 조건 ${untestedIds.length}개: ${untestedIds.join(', ')}`,
  )
}
