import { createNextAppConfig } from '@repo/config-eslint/next-app'

export default createNextAppConfig({
  rootDir: import.meta.dirname,
  tailwindEntryPoint: './app/globals.css',
  features: { book: ['search', 'favorites'] },
})
