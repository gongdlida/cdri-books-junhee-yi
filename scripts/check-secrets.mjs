// Git에 올라갈 파일에 .env 파일이나 .env에 적은 값이 있으면 실패한다.
import { spawnSync } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { parseEnv } from 'node:util'

// 짧은 값은 다른 코드와 우연히 같을 수 있다.
const MIN_SECRET_LENGTH = 16

const git = (args, input) => {
  const { status, stdout, stderr } = spawnSync('git', args, { input, encoding: 'utf8' })
  // git grep은 찾지 못하면 1로 끝난다.
  if (status > 1 || status === null) throw new Error(stderr || `git ${args[0]} 실행 실패`)
  return stdout.split('\0').filter(Boolean)
}

const envFiles = git(['ls-files', '--cached', '-z']).filter((path) =>
  /^\.env($|\.)/.test(basename(path)),
)

const secrets = globSync('apps/*/.env*').flatMap((path) =>
  Object.entries(parseEnv(readFileSync(path, 'utf8')))
    .filter(([, value]) => value.length >= MIN_SECRET_LENGTH)
    .map(([name, value]) => ({ name, value })),
)

// 값이 프로세스 목록이나 화면에 남지 않도록 표준 입력으로 넘기고, 이름만 출력한다.
const leaks = secrets.flatMap(({ name, value }) =>
  git(['grep', '--cached', '-z', '-l', '-F', '-f', '-'], value).map(
    (path) => `${path}: .env의 ${name} 값이 들어 있습니다.`,
  ),
)

const problems = [
  ...envFiles.map((path) => `${path}: .env 파일은 올리지 않습니다.`),
  ...leaks,
]

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
