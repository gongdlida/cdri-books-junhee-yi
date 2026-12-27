import { join } from 'node:path'

import { createReactPackageConfig } from '@repo/config-eslint/react-package'

export default createReactPackageConfig({
  rootDir: join(import.meta.dirname, '../..'),
  tailwindEntryPoint: './.storybook/preview.css',
})
