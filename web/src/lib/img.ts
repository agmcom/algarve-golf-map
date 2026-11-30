// Supabase Storage images are served through Vercel's image optimizer instead of
// straight from Supabase. Supabase's free plan only allows ~5 GB/month of cached
// egress, and full-size originals (some course maps are >1 MB) blew through it.
// The optimizer resizes to the width we ask for, converts to WebP and caches the
// result on Vercel's CDN, so Supabase only serves each original once per cache
// lifetime (see images.minimumCacheTTL in next.config.ts).
//
// Widths must be one of the sizes listed in next.config.ts (images.imageSizes +
// images.deviceSizes), otherwise /_next/image rejects the request. Keep the list
// short: every (image, width) pair is a separate billed transformation.

export const IMG_WIDTHS = {
  thumb: 192, // 80–84 px thumbnails (2x for retina)
  card: 640, // cards and small panels
  medium: 828, // side panels, inline previews, mobile heroes
  large: 1600, // full-width heroes and zoomed maps on desktop
} as const

export type ImgWidth = (typeof IMG_WIDTHS)[keyof typeof IMG_WIDTHS]

const SUPABASE_STORAGE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//

/** Optimised URL for a Supabase Storage image; any other URL is returned unchanged. */
export function img(url: string, width: ImgWidth): string
export function img(url: string | undefined | null, width: ImgWidth): string | undefined
export function img(url: string | undefined | null, width: ImgWidth): string | undefined {
  if (!url) return url ?? undefined
  if (!SUPABASE_STORAGE.test(url)) return url
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`
}

/** srcSet for full-width heroes: the browser picks the mobile or desktop size. */
export function heroSrcSet(url: string | undefined | null): string | undefined {
  if (!url || !SUPABASE_STORAGE.test(url)) return undefined
  return `${img(url, IMG_WIDTHS.medium)} ${IMG_WIDTHS.medium}w, ${img(url, IMG_WIDTHS.large)} ${IMG_WIDTHS.large}w`
}
