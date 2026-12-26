import { createNextAppConfig } from '@repo/config-eslint/next-app'

export default createNextAppConfig({
  rootDir: import.meta.dirname,
  features: { book: ['search', 'favorites'] },
})
