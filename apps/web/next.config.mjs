import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Workspace packages ship TypeScript sources, so this app compiles them.
  transpilePackages: ['@hyperspace/ui', '@hyperspace/repository', '@hyperspace/schema', '@hyperspace/logger', '@hyperspace/seed'],
  // TypeScript 7 has no JavaScript compiler API, so the build type-checks through the tsc CLI.
  experimental: { useTypeScriptCli: true },
  // The stock response header names the framework. Nobody needs to know.
  poweredByHeader: false,
  // No other site frames these pages, sniffs their content types, or learns their addresses from a link out.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
