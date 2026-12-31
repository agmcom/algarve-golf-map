import { NextResponse, type NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'
import { dayHeader, ownPhotoName, MAX_HOTEL_PHOTOS } from '@/lib/hotel-photos'

// Serves a hotel's Google Places photo without exposing the API key: asks Google for a
// short-lived image URL and redirects to it. Called as ?hotel=<slug>&i=<position>&w=<width>,
// an address that never changes, so only our own hotels' photos can be requested and hotel
// pages stay identical from day to day. The redirect is cached at the edge for 24 hours
// (like the photo list) so repeat views don't trigger new Photo calls; the image itself is
// never stored.

const WIDTHS = [800, 1600]

type PhotoHotel = { name: string; google_place_id: string }
let hotelCache: { at: number; hotels: Map<string, PhotoHotel> } | null = null

async function photoHotels(): Promise<Map<string, PhotoHotel>> {
  if (hotelCache && Date.now() - hotelCache.at < 3600_000) return hotelCache.hotels
  const { data, error } = await supabase
    .from('hotels')
    .select('slug, name, google_place_id')
    .eq('active', true)
    .not('gs_id', 'is', null)
    .not('google_place_id', 'is', null)
  // Don't remember a failed lookup: it would hide every photo for an hour.
  if (error || !data) return hotelCache?.hotels ?? new Map()
  const hotels = new Map(data.map(h => [h.slug as string, h as PhotoHotel]))
  hotelCache = { at: Date.now(), hotels }
  return hotels
}

export async function GET(req: NextRequest) {
  const key = process.env.GOOGLE_PLACES_API_KEY
  const slug = req.nextUrl.searchParams.get('hotel') ?? ''
  const i = req.nextUrl.searchParams.get('i') ?? ''
  const width = Number(req.nextUrl.searchParams.get('w'))
  if (!key || !slug || !/^\d$/.test(i) || Number(i) >= MAX_HOTEL_PHOTOS || !WIDTHS.includes(width)) {
    return new NextResponse('Not found', { status: 404 })
  }
  const hotel = (await photoHotels()).get(slug)
  // A cached, free lookup.
  const name = hotel && await ownPhotoName(hotel.google_place_id, hotel.name, Number(i))
  if (!name) return new NextResponse('Not found', { status: 404 })
  const res = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true`,
    // Next's data cache keeps Google's answer for the day and, unlike the edge cache,
    // survives deploys, so publishing the site does not re-ask Google for every photo.
    { headers: { 'X-Goog-Api-Key': key, ...dayHeader() }, next: { revalidate: 86400 } },
  )
  if (!res.ok) return new NextResponse('Photo unavailable', { status: 502 })
  const { photoUri } = (await res.json()) as { photoUri?: string }
  if (!photoUri) return new NextResponse('Photo unavailable', { status: 502 })
  return NextResponse.redirect(photoUri, {
    status: 302,
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  })
}
