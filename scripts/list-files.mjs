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
