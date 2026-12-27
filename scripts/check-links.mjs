// 문서에서 저장소 안의 파일이나 제목을 가리키는 링크가 깨지면 실패한다.
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const { stdout } = spawnSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '*.md'],
  { encoding: 'utf8' },
)
const files = stdout
  .split('\0')
  .filter((path) => path && existsSync(path) && !lstatSync(path).isSymbolicLink())

const withoutCode = (text) =>
  text.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '')

// GitHub이 제목으로 만드는 주소와 같은 방식이다.
const readAnchors = (path) =>
  [
    ...readFileSync(path, 'utf8')
      .replace(/^```[\s\S]*?^```/gm, '')
      .matchAll(/^#+ (.+)$/gm),
  ].map(([, title]) =>
    title
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-'),
  )

const problems = files.flatMap((file) =>
  [...withoutCode(readFileSync(file, 'utf8')).matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, link]) => link)
    .filter((link) => !/^[a-z]+:/i.test(link))
    .filter((link) => {
      const [path, anchor] = decodeURI(link).split('#')
      const target = path ? resolve(dirname(file), path) : file
      if (!existsSync(target)) return true
      return Boolean(anchor) && !readAnchors(target).includes(anchor)
    })
    .map((link) => `${file}: ${link} 링크가 가리키는 곳이 없습니다.`),
)

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
