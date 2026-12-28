import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { placePhotoNames } from '@/lib/hotel-photos'

// Serves a Google Places photo without exposing the API key: asks Google for a short-lived
// image URL and redirects to it. Only photos of our own hotels are allowed. The redirect is
// cached at the edge for 24 hours (like the photo list) so repeat views don't trigger new
// Photo calls; the image itself is never stored.

const NAME = /^places\/([A-Za-z0-9_-]+)\/photos\/[A-Za-z0-9_-]+$/
const WIDTHS = [800, 1600]

let allowedCache: { at: number; ids: Set<string> } | null = null

async function allowedPlaceIds(): Promise<Set<string>> {
  if (allowedCache && Date.now() - allowedCache.at < 3600_000) return allowedCache.ids
  const { data } = await supabase
    .from('hotels')
    .select('google_place_id')
    .eq('active', true)
    .not('gs_id', 'is', null)
    .not('google_place_id', 'is', null)
  const ids = new Set((data ?? []).map(h => h.google_place_id as string))
  allowedCache = { at: Date.now(), ids }
  return ids
}

export async function GET(req: NextRequest) {
  const key = process.env.GOOGLE_PLACES_API_KEY
  const name = req.nextUrl.searchParams.get('name') ?? ''
  const width = Number(req.nextUrl.searchParams.get('w'))
  const placeId = NAME.exec(name)?.[1]
  if (!key || !placeId || !WIDTHS.includes(width) || !(await allowedPlaceIds()).has(placeId)) {
    return new NextResponse('Not found', { status: 404 })
  }
  // Only photos Google currently lists for the place (a cached, free lookup), so made-up
  // photo names can't be used to run up paid Photo calls.
  if (!(await placePhotoNames(placeId)).has(name)) return new NextResponse('Not found', { status: 404 })
  const res = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true`,
    // Next's data cache keeps Google's answer for 24 hours and, unlike the edge cache,
    // survives deploys, so publishing the site does not re-ask Google for every photo.
    { headers: { 'X-Goog-Api-Key': key }, next: { revalidate: 86400 } },
  )
  if (!res.ok) return new NextResponse('Photo unavailable', { status: 502 })
  const { photoUri } = (await res.json()) as { photoUri?: string }
  if (!photoUri) return new NextResponse('Photo unavailable', { status: 502 })
  return NextResponse.redirect(photoUri, {
    status: 302,
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  })
}
