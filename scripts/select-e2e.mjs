// 화면이 달라질 수 없는 파일만 바뀌었으면 CI가 화면 테스트를 건너뛰게 한다.
import { appendFileSync } from 'node:fs'

import { listChangedFiles } from './list-files.mjs'

// 여기에 없는 파일이 하나라도 바뀌면 화면 테스트를 실행한다.
const NO_SCREEN_EFFECT = [
  /\.md$/,
  /^\.agents\//,
  /^\.claude\//,
  /^scripts\//,
  /^packages\/config-eslint\/[^/]+\.mjs$/,
  /^(?:apps|packages)\/[^/]+\/eslint\.config\.mjs$/,
  /^\.github\/workflows\/(?:review|specs)\.yml$/,
]

const select = () => {
  try {
    const changed = listChangedFiles(process.env.BASE || undefined)
    if (changed.length === 0) return { run: true, reason: '바뀐 파일을 찾지 못했습니다.' }

    const affecting = changed.filter(
      (path) => !NO_SCREEN_EFFECT.some((pattern) => pattern.test(path)),
    )
    return affecting.length > 0
      ? {
          run: true,
          reason: '화면에 영향을 줄 수 있는 파일이 바뀌었습니다.',
          files: affecting,
        }
      : { run: false, reason: '문서나 검사 설정만 바뀌었습니다.', files: changed }
  } catch (error) {
    return { run: true, reason: `바뀐 파일을 확인하지 못했습니다. ${error.message}` }
  }
}

const { run, reason, files = [] } = select()
const report = [
  `화면 테스트: ${run ? '실행' : '건너뜀'}`,
  '',
  reason,
  '',
  ...files.map((path) => `- ${path}`),
].join('\n')

console.log(report)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `run=${run}\n`)
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
}
