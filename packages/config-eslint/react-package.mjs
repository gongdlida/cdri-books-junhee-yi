import { defineConfig } from 'eslint/config'

import { base, componentFileNames, fileNames } from './base.mjs'
import {
  imports,
  properties,
  restrictImports,
  restrictProperties,
  restrictSyntax,
  syntax,
} from './restrictions.mjs'

const withoutNextRules = (config) => {
  if (!config.rules) return config

  return {
    ...config,
    rules: Object.fromEntries(
      Object.entries(config.rules).filter(([name]) => !name.startsWith('@next/next/')),
    ),
  }
}

/**
 * @param {object} options
 * @param {string} options.rootDir 저장소 루트의 절대 경로
 */
export const createReactPackageConfig = ({ rootDir }) =>
  defineConfig([
    ...base.map(withoutNextRules),
    fileNames({ files: { '**/*': 'KEBAB_CASE' }, folders: { '**/': 'KEBAB_CASE' } }),
    ...componentFileNames,
    {
      name: 'repo/component-folder-names',
      files: ['components/**'],
      rules: {
        'check-file/folder-naming-convention': [
          'error',
          { 'components/*/': 'PASCAL_CASE' },
        ],
      },
    },
    {
      name: 'repo/no-app-import',
      rules: {
        'import/no-restricted-paths': [
          'error',
          {
            basePath: rootDir,
            zones: [
              {
                target: './packages',
                from: './apps',
                message: '공용 패키지는 앱을 가져오지 않습니다.',
              },
            ],
          },
        ],
        ...restrictImports(imports.manualMemo, imports.next),
        ...restrictProperties(properties.manualMemo),
        ...restrictSyntax(syntax.functionStyle, syntax.asyncClientComponent),
      },
    },
  ])
