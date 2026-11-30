import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const baseConfig: NextConfig = {
  turbopack: {},
  images: {
    // Supabase Storage images go through the optimizer (see src/lib/img.ts).
    // Few sizes + WebP only + a long cache keep Vercel transformations low.
    imageSizes: [192],
    deviceSizes: [640, 828, 1600],
    formats: ['image/webp'],
    minimumCacheTTL: 2678400, // 31 days
    remotePatterns: [
      { protocol: 'https', hostname: 'lltyahomlgnigxdtidys.supabase.co', pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
    ],
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
  async redirects() {
    return [
      // The easyJet guide post was renamed after it had been indexed under the old slug.
      // 308 so search engines pass ranking to the current URL instead of hitting a 404.
      {
        source: '/guide/how-much-does-easyjet-charge-for-golf-clubs-to-the-algarve',
        destination: '/guide/golf-clubs-on-easyjet-rules-sizes-and-what-it-actually-costs',
        permanent: true,
      },
      // Old course URL pattern still known to Google (e.g. /golf-courses/balaia/).
      {
        source: '/golf-courses/:slug',
        destination: '/courses/:slug',
        permanent: true,
      },
      // Mistyped slugs of the golf season post that Google picked up.
      {
        source: '/guide/algarve-golf-season-best-:typo(time-of|title-to)-play-golf',
        destination: '/guide/algarve-golf-season-best-time-to-play-golf',
        permanent: true,
      },
    ]
  },
}

// The project lives in iCloud-synced ~/Documents, and iCloud deletes files out
// of `.next/dev` while the dev server is running. Folders ending in `.nosync`
// are skipped by iCloud, so the dev server builds there instead. Production
// builds (Vercel) keep the default `.next`.
export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) return { ...baseConfig, distDir: '.next.nosync' }
  return baseConfig
}
