// DESIGN.md의 표와 theme.css의 토큰이 서로 다르면 실패한다.
import { readFileSync } from 'node:fs'

// DESIGN.md에 표가 아니라 문장으로 적은 토큰이라 비교하지 못한다.
const NOT_IN_TABLE = ['--font-sans', '--shadow-popup']

const design = readFileSync('DESIGN.md', 'utf8')
const theme = readFileSync('packages/config-tailwind/theme.css', 'utf8')

const readRows = (pattern) => [...design.matchAll(pattern)].map(([, ...cells]) => cells)

const expected = new Map([
  ...readRows(/^\| `([a-z]+(?:-\d+)?)` \| (#[0-9A-F]{6}) \|/gm).map(([name, value]) => [
    `--${name}`,
    value.toLowerCase(),
  ]),
  ...readRows(/^\| `[a-z-]+` \| `(--[a-z-]+)` \| `([a-z0-9-]+)` \|/gm).map(
    ([token, color]) => [token, `var(--${color})`],
  ),
  ...readRows(/^\| `(text-[a-z-]+)` \| (\d+px) \| (\d+px) \| (\d+) \|/gm).flatMap(
    ([name, size, lineHeight, weight]) => [
      [`--${name}`, size],
      [`--${name}--line-height`, lineHeight],
      [`--${name}--font-weight`, weight],
    ],
  ),
  ...readRows(/^\| `(--spacing[a-z-]*)` \| (\d+px) \|/gm),
])

const actual = new Map(
  [...theme.matchAll(/^\s*(--[a-z0-9-]+): ([^;]+);/gm)]
    .map(([, token, value]) => [token, value])
    .filter(([token]) => !NOT_IN_TABLE.includes(token)),
)

const problems = [...new Set([...expected.keys(), ...actual.keys()])]
  .filter((token) => expected.get(token) !== actual.get(token))
  .map(
    (token) =>
      `${token}: DESIGN.md는 ${expected.get(token) ?? '없음'}, theme.css는 ${actual.get(token) ?? '없음'}`,
  )

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
