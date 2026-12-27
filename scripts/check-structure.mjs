// 기능 폴더와 server에 정한 이름의 파일만 있고, server 폴더와 주소의 이름이 같은지 확인한다.
import { listFiles } from './list-files.mjs'

const ALLOWED = [
  // features/{도메인}/{화면 또는 shared}와 features/common은 같은 구조다.
  /^features\/(?:common|(?!common\/)[^/]+\/[^/]+)\/(?:components\/index\.tsx|components\/elements\/[^/]+\.tsx|hooks\/(?:queries|mutations|use[^/]*)\.ts|(?:service|transform|constant|type)\.ts|spec\.md)$/,
  /^server\/common\/[^/]+\.ts$/,
  /^server\/upstream\/[^/]+\/(?:call|schema)\.ts$/,
  /^server\/(?!common\/|upstream\/)[^/]+\/shared\/[^/]+\.ts$/,
  /^server\/(?!common\/|upstream\/)[^/]+\/(?!shared\/)[^/]+\/[^/]+\/(?:handler|request|assemble|contract|constant)\.ts$/,
  /^app\/api\/[^/]+\/[^/]+\/[^/]+\/route\.ts$/,
]

const files = listFiles('apps/web/features', 'apps/web/server', 'apps/web/app/api').map(
  (path) => path.replace('apps/web/', ''),
)

const readTasks = (pattern) =>
  new Set(files.flatMap((path) => pattern.exec(path)?.[1] ?? []))
const served = readTasks(
  /^server\/((?!common\/|upstream\/)[^/]+\/(?!shared\/)[^/]+\/[^/]+)\/[^/]+$/,
)
const routed = readTasks(/^app\/api\/([^/]+\/[^/]+\/[^/]+)\/route\.ts$/)

const problems = [
  ...files
    .filter((path) => !ALLOWED.some((pattern) => pattern.test(path)))
    .map((path) => `apps/web/${path}: 정한 위치나 이름이 아닙니다.`),
  ...[...served]
    .filter((task) => !routed.has(task))
    .map((task) => `apps/web/server/${task}: 이름이 같은 주소가 app/api에 없습니다.`),
  ...[...routed]
    .filter((task) => !served.has(task))
    .map((task) => `apps/web/app/api/${task}: 이름이 같은 폴더가 server에 없습니다.`),
]

if (problems.length > 0) {
  console.error(problems.join('\n'))
  console.error('폴더 규칙은 architecture와 bff 스킬에 있습니다.')
  process.exit(1)
}
