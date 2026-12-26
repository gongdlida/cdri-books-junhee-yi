/** @type {import('prettier').Config} */
const config = {
  singleQuote: true,
  jsxSingleQuote: true,
  semi: false,
  printWidth: 90,
  trailingComma: 'all',
  plugins: ['prettier-plugin-tailwindcss'],
}

export default config
