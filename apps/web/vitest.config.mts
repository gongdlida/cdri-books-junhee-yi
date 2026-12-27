import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    // server-only는 서버 밖에서 불러오면 오류를 낸다. Next.js가 서버에서 쓰는 빈 파일로 바꾼다.
    alias: { 'server-only': 'next/dist/compiled/server-only/empty.js' },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // TODO: 첫 테스트를 넣을 때 뺀다.
    passWithNoTests: true,
  },
})
