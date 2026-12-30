// ESLint는 같은 규칙을 두 번 설정하면 합치지 않고 뒤의 것으로 바꾼다.
// 그래서 금지할 항목을 조각으로 두고, 파일 종류마다 필요한 조각을 모두 모아 한 번에 설정한다.

export const imports = {
  manualMemo: {
    paths: [
      {
        name: 'react',
        importNames: ['useMemo', 'useCallback'],
        message: 'React Compiler가 대신 처리합니다.',
      },
    ],
  },
  relativePath: {
    patterns: [
      {
        regex: '^\\.\\.?(/|$)',
        message: '상대경로 대신 @/로 가져옵니다.',
      },
    ],
  },
  idb: {
    patterns: [
      {
        group: ['idb', 'idb/*'],
        message: 'DB 코드는 database 폴더에만 둡니다. 저장 함수를 가져와 쓰세요.',
      },
    ],
  },
  zod: {
    patterns: [
      {
        group: ['zod', 'zod/*'],
        message: 'zod는 server 폴더에서 밖에서 들어온 값을 확인할 때만 씁니다.',
      },
    ],
  },
  reactQuery: {
    patterns: [
      {
        group: ['@tanstack/react-query', '@tanstack/react-query/*'],
        message: 'service.ts에는 요청 함수만 둡니다. React Query는 hooks에서 쓰세요.',
      },
    ],
  },
  workspacePackage: {
    patterns: [
      {
        group: ['@repo/*'],
        message: 'route.ts는 요청을 server로 넘기기만 합니다.',
      },
    ],
  },
  next: {
    patterns: [
      {
        group: ['next', 'next/*'],
        message: '공용 패키지는 Next.js에 의존하지 않습니다.',
      },
    ],
  },
}

export const properties = {
  manualMemo: ['useMemo', 'useCallback'].map((property) => ({
    object: 'React',
    property,
    message: 'React Compiler가 대신 처리합니다.',
  })),
  indexedDB: ['window', 'globalThis', 'self'].map((object) => ({
    object,
    property: 'indexedDB',
    message: 'DB 코드는 database 폴더에만 둡니다.',
  })),
}

export const syntax = {
  functionStyle: [
    {
      selector: 'ExportDefaultDeclaration > FunctionDeclaration',
      message: '함수는 const fn = () => {}로 쓰고 이름으로 내보냅니다.',
    },
    {
      selector: 'VariableDeclarator > FunctionExpression',
      message: '함수는 const fn = () => {}로 씁니다.',
    },
  ],
  asyncClientComponent: [
    {
      selector:
        'Program:has(> ExpressionStatement[directive="use client"]) VariableDeclarator[id.name=/^[A-Z]/] > ArrowFunctionExpression[async=true]',
      message: '클라이언트 컴포넌트는 async로 만들 수 없습니다.',
    },
  ],
  clientPage: [
    {
      selector: 'Program > ExpressionStatement[directive="use client"]',
      message: 'page.tsx는 서버 컴포넌트로 둡니다. 상호작용하는 부분만 나눠서 붙이세요.',
    },
  ],
  queryHookName: [
    {
      selector:
        ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator[id.name=/^use[A-Z]/]:not([id.name=/^use[A-Z].*Query$/])',
      message: '조회 훅의 이름은 use...Query로 짓습니다.',
    },
  ],
  mutationHookName: [
    {
      selector:
        ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator[id.name=/^use[A-Z]/]:not([id.name=/^use[A-Z].*Mutation$/])',
      message: '저장 훅의 이름은 use...Mutation으로 짓습니다.',
    },
  ],
  testSelector: [
    {
      selector:
        'CallExpression[callee.property.name=/^(locator|\\$|\\$\\$|\\$eval|\\$\\$eval|waitForSelector)$/]',
      message:
        '요소는 역할, 이름, 글자로 찾습니다. getByRole, getByLabel, getByText를 쓰세요.',
    },
    {
      selector:
        'CallExpression[callee.object.name="page"][callee.property.name=/^(click|dblclick|tap|hover|focus|fill|press|check|uncheck|selectOption|textContent|innerText|innerHTML|inputValue|getAttribute|isVisible|isHidden|isEnabled|isDisabled|isChecked)$/]',
      message: '요소를 getByRole, getByLabel, getByText로 찾은 뒤에 동작합니다.',
    },
    {
      selector:
        'CallExpression[callee.property.name=/^(querySelector|querySelectorAll)$/]',
      message: '요소는 역할, 이름, 글자로 찾습니다. CSS 선택자를 쓰지 않습니다.',
    },
  ],
}

export const restrictImports = (...parts) => ({
  'no-restricted-imports': [
    'error',
    {
      paths: parts.flatMap((part) => part.paths ?? []),
      patterns: parts.flatMap((part) => part.patterns ?? []),
    },
  ],
})

export const restrictSyntax = (...parts) => ({
  'no-restricted-syntax': ['error', ...parts.flat()],
})

export const restrictProperties = (...parts) => ({
  'no-restricted-properties': ['error', ...parts.flat()],
})
