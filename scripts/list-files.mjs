import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

export const git = (...args) => {
  const { status, stdout, stderr } = spawnSync('git', args, { encoding: 'utf8' })
  if (status !== 0) throw new Error(stderr || `git ${args[0]} 실행 실패`)
  return stdout.split('\0').filter(Boolean)
}

/** 아직 커밋하지 않은 파일까지 포함한다. */
export const listFiles = (...patterns) =>
  git(
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    ...patterns,
  ).filter((path) => existsSync(path))

export const FEATURE_CODE = /^apps\/web\/(?:app|features|server|database)\/.*(?<!\.md)$/

/** base에서 갈라진 뒤에 바뀐 파일. 파일을 옮기면 원래 위치와 새 위치가 모두 나온다. */
export const listChangedFiles = (base = 'origin/main') => [
  ...new Set([
    ...git('diff', '--name-only', '--no-renames', '-z', '--merge-base', base),
    ...git('ls-files', '-z', '--others', '--exclude-standard'),
  ]),
]
