// Hotel photos from Google Places (New), the same way GolferStays does it.
// Google's terms: we store only the place id; photo lists and images are requested when
// shown, each photo keeps its author attribution, and the API key never reaches the
// browser (images go through /api/place-photo). Server-only: never import in a client file.

import type { PlacePhoto } from './photo-src'

export type { PlacePhoto }
export { photoSrc } from './photo-src'

interface DetailsResponse {
  displayName?: { text: string }
  photos?: {
    name: string
    widthPx: number
    heightPx: number
    authorAttributions?: { displayName: string; uri?: string }[]
  }[]
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

/**
 * Photos uploaded by the property itself (author = the place's own name), so guest
 * snapshots never show. The list is cached for 24 hours, so a hotel page costs at most
 * one Place Details call a day.
 */
export async function getPropertyPhotos(placeId: string | null | undefined, max = 8): Promise<PlacePhoto[]> {
  const key = process.env.GOOGLE_PLACES_API_KEY
  // Preview deploys would ask Google for every page they render: skip the paid call there.
  const env = process.env.VERCEL_ENV
  if (env && env !== 'production' && process.env.PLACES_PHOTOS_IN_PREVIEW !== '1') return []
  // Never at build time: a deploy would ask Google for every hotel at once.
  if (process.env.NEXT_PHASE === 'phase-production-build') return []
  if (!key || !placeId || !/^[A-Za-z0-9_-]+$/.test(placeId)) return []
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'displayName,photos' },
      next: { revalidate: 86400 },
    })
    if (!res.ok) {
      console.error(`Place Details ${res.status} for ${placeId}`)
      return []
    }
    const data = (await res.json()) as DetailsResponse
    const own = norm(data.displayName?.text ?? '')
    if (!own) return []
    return (data.photos ?? [])
      .filter(p => (p.authorAttributions ?? []).some(a => norm(a.displayName) === own))
      .slice(0, max)
      .map(p => ({
        name: p.name,
        width: p.widthPx,
        height: p.heightPx,
        author: p.authorAttributions![0].displayName,
        authorUri: p.authorAttributions![0].uri,
      }))
  } catch (e) {
    console.error('Place Details failed', e)
    return []
  }
}
