import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactCompiler: true,
  // 에이전트 안내는 저장소 루트의 AGENTS.md에 직접 적는다. 두 설정을 끄지 않으면 Next.js가 앱 폴더에 AGENTS.md를 만든다.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default nextConfig
