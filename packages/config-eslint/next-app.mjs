import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { defineConfig, globalIgnores } from 'eslint/config'

import { base, componentFileNames, fileNames, tailwindClasses } from './base.mjs'
import {
  imports,
  properties,
  restrictImports,
  restrictProperties,
  restrictSyntax,
  syntax,
} from './restrictions.mjs'

const readFolders = (path) =>
  existsSync(path)
    ? readdirSync(path, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : []

// 가져오는 방향은 {도메인} → upstream → common이다. 폴더를 읽어 만들어서 도메인이 늘어도 고치지 않는다.
const createServerZones = (rootDir) => {
  const domains = readFolders(join(rootDir, 'server')).filter(
    (name) => !['upstream', 'common'].includes(name),
  )
  const upstreams = readFolders(join(rootDir, 'server/upstream'))

  const tasks = domains.flatMap((domain) =>
    readFolders(join(rootDir, 'server', domain))
      .filter((screen) => screen !== 'shared')
      .flatMap((screen) =>
        readFolders(join(rootDir, 'server', domain, screen)).map((task) => ({
          domain,
          path: `${screen}/${task}`,
        })),
      ),
  )

  return [
    {
      target: './server/common',
      from: './server',
      except: ['./common'],
      message: 'common은 server의 다른 폴더를 가져오지 않습니다.',
    },
    ...upstreams.map((name) => ({
      target: `./server/upstream/${name}`,
      from: './server',
      except: [`./upstream/${name}`, './common'],
      message: 'upstream은 common만 가져옵니다.',
    })),
    ...domains.flatMap((domain) => [
      {
        target: `./server/${domain}`,
        from: './server',
        except: [`./${domain}`, './upstream', './common'],
        message: '다른 도메인을 가져오지 않습니다. 함께 쓰는 것은 common에 둡니다.',
      },
      {
        target: `./server/${domain}/shared`,
        from: `./server/${domain}`,
        except: ['./shared'],
        message: '공용 폴더는 다른 폴더를 가져오지 않습니다.',
      },
    ]),
    ...tasks.map(({ domain, path }) => ({
      target: `./server/${domain}/${path}`,
      from: `./server/${domain}`,
      except: [`./${path}`, './shared'],
      message: '다른 일의 폴더를 가져오지 않습니다. 함께 쓰는 것은 shared에 둡니다.',
    })),
  ]
}

/**
 * @param {object} options
 * @param {string} options.rootDir 앱 폴더의 절대 경로
 * @param {string} options.tailwindEntryPoint Tailwind를 불러오는 CSS 파일. 앱 폴더를 기준으로 한 경로
 * @param {Record<string, string[]>} options.features 도메인마다 서로 가져오면 안 되는 기능 폴더 이름
 */
export const createNextAppConfig = ({ rootDir, tailwindEntryPoint, features }) => {
  const featureFolders = Object.entries(features).flatMap(([domain, names]) =>
    names.map((name) => ({ domain, path: `./features/${domain}/${name}` })),
  )
  const allFeaturePaths = featureFolders.map(({ path }) => path)
  const sharedPaths = [
    './features/common',
    ...Object.keys(features).map((domain) => `./features/${domain}/shared`),
  ]

  const zones = [
    {
      target: ['./database', './server'],
      from: './features',
      message: '화면 코드를 가져오지 않습니다.',
    },
    {
      target: './database',
      from: './server',
      message: '저장하는 타입은 database에 따로 선언합니다.',
    },
    {
      target: './server',
      from: ['./database', './app'],
      message: '브라우저 저장소와 화면을 가져오지 않습니다.',
    },
    {
      target: './features',
      from: './database/shared',
      message: '저장 함수와 타입만 가져옵니다.',
    },
    {
      target: './features/**/!(service.ts)',
      from: './database',
      message: 'database는 service.ts에서만 가져옵니다.',
    },
    {
      target: './app',
      from: './features/**/service.ts',
      message: '데이터 요청은 features의 hooks에서 합니다.',
    },
    ...createServerZones(rootDir),
    {
      target: sharedPaths,
      from: allFeaturePaths,
      message: '공용 폴더는 기능 폴더를 가져오지 않습니다.',
    },
    {
      target: './features/!(shell)/**',
      from: './features/shell',
      message: 'shell은 app에서만 가져옵니다. 기능이 함께 쓰는 것은 common에 둡니다.',
    },
    {
      target: './features/shell',
      from: './features',
      except: ['./shell', './common'],
      message: 'shell은 features에서 common만 가져옵니다.',
    },
    ...featureFolders.map(({ path }) => ({
      target: path,
      from: allFeaturePaths.filter((other) => other !== path),
      message: '기능끼리 가져오지 않습니다. 함께 쓰는 것은 shared에 둡니다.',
    })),
  ].filter(({ from }) => from.length > 0)

  return defineConfig([
    ...base,
    tailwindClasses(tailwindEntryPoint),
    fileNames({
      files: {
        '{features,database}/**/*': 'CAMEL_CASE',
        '!(features|database)/**/*': 'KEBAB_CASE',
        '*': 'KEBAB_CASE',
      },
      folders: {
        '{features,database}/**/': 'CAMEL_CASE',
        'app/**/': 'NEXT_JS_APP_ROUTER_CASE',
        '{server,tests,public}/**/': 'KEBAB_CASE',
      },
    }),
    ...componentFileNames,
    {
      name: 'repo/component-folder-names',
      files: ['features/**/components/elements/*/**'],
      rules: {
        'check-file/folder-naming-convention': [
          'error',
          // 별표 자리의 폴더를 모두 검사하므로, 컴포넌트 폴더의 경로에는 별표를 하나만 쓴다.
          { 'features/**/elements/': 'CAMEL_CASE', 'elements/*/': 'PASCAL_CASE' },
        ],
      },
    },
    {
      name: 'repo/folder-direction',
      rules: {
        'import/no-restricted-paths': ['error', { basePath: rootDir, zones }],
      },
    },
    {
      name: 'repo/route-imports',
      files: ['app/**/route.ts'],
      rules: {
        'import/no-restricted-paths': [
          'error',
          {
            basePath: rootDir,
            zones: [
              {
                target: './app',
                from: './',
                except: ['./server', './node_modules'],
                message: 'route.ts는 우리 코드 중 server만 가져옵니다.',
              },
            ],
          },
        ],
      },
    },
    {
      name: 'repo/server-types-only',
      files: ['features/**/*.{ts,tsx}'],
      rules: {
        '@typescript-eslint/no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                regex: '(^@/|^(\\.\\./)+)server/(?!.*/contract$)',
                message: 'server에서는 contract.ts의 타입만 가져옵니다.',
              },
              {
                regex: '(^@/|^(\\.\\./)+)server/.*/contract$',
                allowTypeImports: true,
                message: 'server의 타입은 import type으로 가져옵니다.',
              },
            ],
          },
        ],
      },
    },
    {
      name: 'repo/browser-storage',
      // 테스트는 저장된 데이터가 있는 상태를 준비하려고 직접 쓴다.
      ignores: ['database/**', 'tests/**'],
      rules: {
        'no-restricted-globals': [
          'error',
          { name: 'indexedDB', message: 'DB 코드는 database 폴더에만 둡니다.' },
        ],
      },
    },
    { rules: restrictProperties(properties.manualMemo, properties.indexedDB) },
    {
      files: ['database/**', 'tests/**'],
      rules: restrictProperties(properties.manualMemo),
    },

    // 가져오기 금지. 아래로 갈수록 좁은 범위이고, 위의 설정을 바꾼다.
    {
      rules: restrictImports(
        imports.manualMemo,
        imports.relativePath,
        imports.idb,
        imports.zod,
      ),
    },
    {
      // Node.js로 바로 실행해 @/를 찾지 못한다.
      files: ['scripts/**'],
      rules: restrictImports(imports.manualMemo, imports.idb, imports.zod),
    },
    {
      files: ['database/**'],
      rules: restrictImports(imports.manualMemo, imports.relativePath, imports.zod),
    },
    {
      files: ['server/**'],
      ignores: ['server/**/contract.ts'],
      rules: restrictImports(imports.manualMemo, imports.relativePath, imports.idb),
    },
    {
      files: ['features/**/service.ts'],
      rules: restrictImports(
        imports.manualMemo,
        imports.relativePath,
        imports.idb,
        imports.zod,
        imports.reactQuery,
      ),
    },
    {
      files: ['app/**/route.ts'],
      rules: restrictImports(
        imports.manualMemo,
        imports.relativePath,
        imports.idb,
        imports.zod,
        imports.workspacePackage,
      ),
    },

    // 문법 금지
    { rules: restrictSyntax(syntax.functionStyle, syntax.asyncClientComponent) },
    {
      files: ['app/**/page.tsx'],
      rules: restrictSyntax(syntax.functionStyle, syntax.clientPage),
    },
    {
      files: ['features/**/hooks/queries.ts'],
      rules: restrictSyntax(syntax.functionStyle, syntax.queryHookName),
    },
    {
      files: ['features/**/hooks/mutations.ts'],
      rules: restrictSyntax(syntax.functionStyle, syntax.mutationHookName),
    },
    {
      files: ['tests/**'],
      rules: restrictSyntax(syntax.functionStyle, syntax.testSelector),
    },
    globalIgnores(['.next/**', 'next-env.d.ts']),
  ])
}
