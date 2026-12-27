import pluginQuery from '@tanstack/eslint-plugin-query'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import tailwind from 'eslint-plugin-better-tailwindcss'
import checkFile from 'eslint-plugin-check-file'
import jsxA11y from 'eslint-plugin-jsx-a11y'

const CODE_FILES = '**/*.{js,jsx,mjs,ts,tsx,mts}'

const withSeverity = (setting, severity) =>
  Array.isArray(setting) ? [severity, ...setting.slice(1)] : severity

const isOff = (setting) => ['off', 0].includes([setting].flat()[0])

// 공식 설정에는 경고로 둔 규칙이 섞여 있다. 접근성만 경고로 두고 나머지는 모두 오류로 올린다.
const adjustSeverity = (config) => {
  if (!config.rules) return config

  const rules = Object.entries(config.rules).map(([name, setting]) => {
    if (isOff(setting)) return [name, setting]
    return [name, withSeverity(setting, name.startsWith('jsx-a11y/') ? 'warn' : 'error')]
  })

  return { ...config, rules: Object.fromEntries(rules) }
}

const accessibility = {
  name: 'repo/accessibility',
  files: ['**/*.{jsx,tsx}'],
  rules: {
    ...jsxA11y.flatConfigs.recommended.rules,
    // Next.js 설정이 img만 확인하도록 좁혀 두어 다시 넓힌다. next/image의 Image도 함께 확인한다.
    'jsx-a11y/alt-text': [
      'warn',
      { elements: ['img', 'object', 'area', 'input[type="image"]'], img: ['Image'] },
    ],
  },
}

export const base = [
  ...[
    ...nextVitals,
    ...nextTypescript,
    ...pluginQuery.configs['flat/recommended'],
    accessibility,
  ].map(adjustSeverity),
  {
    name: 'repo/no-inline-config',
    linterOptions: { noInlineConfig: true },
  },
  {
    name: 'repo/typescript',
    files: ['**/*.{ts,tsx,mts}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'never' },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      'func-style': ['error', 'expression'],
    },
  },
  {
    name: 'repo/interface-in-components-and-hooks',
    files: ['**/{components,hooks}/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
    },
  },
  {
    name: 'repo/react',
    files: ['**/*.{jsx,tsx}'],
    rules: { 'react/no-array-index-key': 'error' },
  },
]

export const fileNames = (caseByGlob) => ({
  name: 'repo/file-names',
  files: [CODE_FILES],
  plugins: { 'check-file': checkFile },
  rules: {
    'check-file/filename-naming-convention': [
      'error',
      caseByGlob.files,
      { ignoreMiddleExtensions: true },
    ],
    'check-file/folder-naming-convention': ['error', caseByGlob.folders],
  },
})

const tsxFileNames = (name, files, ignores, style) => ({
  name,
  files,
  ignores,
  rules: {
    'check-file/filename-naming-convention': [
      'error',
      { '**/*': style },
      { ignoreMiddleExtensions: true },
    ],
  },
})

// fileNames 뒤에 둔다. app의 파일 이름과 index.tsx는 정해진 이름이라 빼 둔다.
export const componentFileNames = [
  tsxFileNames('repo/tsx-names', ['**/*.tsx'], ['app/**'], 'CAMEL_CASE'),
  tsxFileNames(
    'repo/component-names',
    ['**/components/**/*.tsx'],
    ['app/**', '**/index.tsx'],
    'PASCAL_CASE',
  ),
]

/** @param {string} entryPoint Tailwind를 불러오는 CSS 파일. 앱 폴더를 기준으로 한 경로 */
export const tailwindClasses = (entryPoint) => ({
  name: 'repo/tailwind-classes',
  files: ['**/*.{jsx,tsx}', '**/*.variants.ts'],
  plugins: { 'better-tailwindcss': tailwind },
  settings: { 'better-tailwindcss': { entryPoint } },
  rules: {
    'better-tailwindcss/no-unknown-classes': 'warn',
    'better-tailwindcss/no-conflicting-classes': 'warn',
    'better-tailwindcss/no-concatenated-classes': 'warn',
  },
})
