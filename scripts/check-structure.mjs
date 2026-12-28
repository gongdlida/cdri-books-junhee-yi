// 기능 폴더와 server에 정한 이름의 파일만 있고, server 폴더와 주소의 이름이 같은지, route.ts가 연결만 하는지 확인한다.
import { readFileSync } from 'node:fs'

import { listFiles } from './list-files.mjs'

const ALLOWED = [
  // features/{도메인}/{화면 또는 shared}와 features/common, features/shell은 같은 구조다.
  /^features\/(?:common|shell|(?!common\/|shell\/)[^/]+\/[^/]+)\/(?:components\/index\.tsx|components\/elements\/(?:[^/]+\.tsx|[^/]+\/[^/]+)|hooks\/(?:queries|mutations|use[^/]*)\.ts|(?:service|transform|constant|type)\.ts|spec\.md)$/,
  /^server\/common\/[^/]+\.ts$/,
  /^server\/upstream\/[^/]+\/(?:call|schema)\.ts$/,
  /^server\/(?!common\/|upstream\/)[^/]+\/shared\/[^/]+\.ts$/,
  /^server\/(?!common\/|upstream\/)[^/]+\/(?!shared\/)[^/]+\/[^/]+\/(?:handler|request|assemble|contract|constant)\.ts$/,
  /^app\/api\/[^/]+\/[^/]+\/[^/]+\/route\.ts$/,
]

const files = listFiles('apps/web/features', 'apps/web/server', 'apps/web/app/api').map(
  (path) => path.replace('apps/web/', ''),
)

/** 컴포넌트를 폴더로 만들면 컴포넌트 파일과 variants 파일만 둔다. */
const findComponentFolderProblems = (folder) => {
  const name = folder.split('/').at(-1)
  const expected = [
    `${folder}/${name}.tsx`,
    `${folder}/${name[0].toLowerCase()}${name.slice(1)}.variants.ts`,
  ]
  const actual = files.filter((path) => path.startsWith(`${folder}/`))
  return [
    ...expected
      .filter((path) => !actual.includes(path))
      .map((path) => `apps/web/${path}: 컴포넌트 폴더에 있어야 하는 파일이 없습니다.`),
    ...actual
      .filter((path) => !expected.includes(path))
      .map((path) => `apps/web/${path}: 컴포넌트 폴더에 둘 수 없는 파일입니다.`),
  ]
}

const readTasks = (pattern) =>
  new Set(files.flatMap((path) => pattern.exec(path)?.[1] ?? []))
const served = readTasks(
  /^server\/((?!common\/|upstream\/)[^/]+\/(?!shared\/)[^/]+\/[^/]+)\/[^/]+$/,
)
const routed = readTasks(/^app\/api\/([^/]+\/[^/]+\/[^/]+)\/route\.ts$/)

const componentFolders = readTasks(/^(features\/.+\/components\/elements\/[^/]+)\/[^/]+$/)

const blank = (text) => text.replace(/[^\n]/g, ' ')
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/.*/g
const ROUTE_STATEMENTS = [
  /^import\s+(?:[\w$*{},\s]+\sfrom\s+)?(?:'[^'\n]+'|"[^"\n]+");?/gm,
  /^export\s+const\s+(?:GET|POST|PUT|PATCH|DELETE)\s*=\s*createRoute\(\s*[\w$]+,?\s*\);?/gm,
]

/** 줄 번호를 알려줄 수 있게, 허용한 코드를 지우지 않고 빈칸으로 바꾼다. */
const findRouteLogic = (path) => {
  const source = readFileSync(`apps/web/${path}`, 'utf8')
  const rest = ROUTE_STATEMENTS.reduce(
    (text, pattern) => text.replace(pattern, blank),
    source.replace(COMMENT, blank),
  )
  const index = rest.split('\n').findIndex((line) => line.trim() !== '')
  return index === -1 ? [] : [{ line: index + 1, code: source.split('\n')[index].trim() }]
}

const problems = [
  ...files
    .filter((path) => !ALLOWED.some((pattern) => pattern.test(path)))
    .map((path) => `apps/web/${path}: 정한 위치나 이름이 아닙니다.`),
  ...[...componentFolders].flatMap(findComponentFolderProblems),
  ...[...served]
    .filter((task) => !routed.has(task))
    .map((task) => `apps/web/server/${task}: 이름이 같은 주소가 app/api에 없습니다.`),
  ...[...routed]
    .filter((task) => !served.has(task))
    .map((task) => `apps/web/app/api/${task}: 이름이 같은 폴더가 server에 없습니다.`),
  ...files
    .filter((path) => /^app\/api\/.*\/route\.ts$/.test(path))
    .flatMap((path) =>
      findRouteLogic(path).map(
        ({ line, code }) =>
          `apps/web/${path}:${line}: \`${code}\` 코드는 route.ts에 둘 수 없습니다. 로직은 ${path.replace(/^app\/api\/(.*)\/route\.ts$/, 'apps/web/server/$1/handler.ts')}의 처리 함수로 옮기고, route.ts에는 import와 \`export const GET = createRoute(처리 함수)\`만 남깁니다.`,
      ),
    ),
]

if (problems.length > 0) {
  console.error(problems.join('\n'))
  console.error('폴더 규칙은 architecture와 bff 스킬에 있습니다.')
  process.exit(1)
}
