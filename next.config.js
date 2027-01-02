/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.mirkovicelectric.com',
      },
    ],
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  env: {
    // Expose Cloudflare Pages branch during build
    CF_PAGES_BRANCH: process.env.CF_PAGES_BRANCH || 'main',
  },
}

// Cloudflare Pages runs `npx next build`, which skips npm's prebuild step, so the
// JM publish feed is fetched here too (once per build; `npm run build` already did it).
const { PHASE_PRODUCTION_BUILD } = require('next/constants')
const { execFileSync } = require('node:child_process')

module.exports = (phase) => {
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.ME_FEED_FETCHED) {
    process.env.ME_FEED_FETCHED = '1'
    if (process.env.npm_lifecycle_event !== 'build') {
      execFileSync(process.execPath, ['scripts/fetch-feed.mjs'], { cwd: __dirname, stdio: 'inherit' })
    }
  }
  return nextConfig
}
