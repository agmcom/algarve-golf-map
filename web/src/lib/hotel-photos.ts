// Hotel photos from Google Places (New), the same way GolferStays does it.
// Google's terms: we store only the place id; photo lists and images are requested when
// shown, each photo keeps its author attribution, and the API key never reaches the
// browser (images go through /api/place-photo). Server-only: never import in a client file.

import type { PlacePhoto } from './photo-src'

export type { PlacePhoto }
export { photoSrc } from './photo-src'

interface DetailsResponse {
  photos?: {
    name: string
    widthPx: number
    heightPx: number
    authorAttributions?: { displayName: string; uri?: string }[]
  }[]
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

// Words too common in hotel names to tell one property from another.
const GENERIC = new Set([
  'hotel', 'hotels', 'hoteis', 'resort', 'resorts', 'golf', 'beach', 'apartments', 'apartment',
  'apartamento', 'apartamentos', 'aparthotel', 'suites', 'suite', 'village', 'villas', 'villa',
  'algarve', 'club', 'spa', 'park', 'lounge', 'marina', 'country', 'holidays', 'all', 'inclusive',
  'couples', 'turistic', 'signature', 'quinta', 'casa', 'with', 'and', 'the', 'sunplace',
  'blue', 'ocean', 'praia', 'monte', 'gordo', 'lagos', 'tavira', 'albufeira', 'vilamoura',
  'portimao', 'carvoeiro', 'alvor', 'quarteira', 'faro', 'loule', 'salgados', 'falesia',
  'mar', 'sol', 'rio', 'luz', 'dom', 'don', 'bay', 'sea', 'vila', 'das', 'dos',
])
const words = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/)
    .filter(w => w.length >= 3 && !GENERIC.has(w))

/**
 * Photos uploaded by the property itself, so guest snapshots never show. The author
 * counts as the property when its name is our hotel's name, or shares a distinctive word
 * with it (hotels often upload as "Hotel Dom Rodrigues" or "Bela Colina Holidays").
 *
 * Cost: the request asks Google for photos only (no name), which is Google's free
 * "IDs only" Place Details tier. The answer is kept in Next's data cache for 24 hours,
 * which survives deploys, so a new deploy does not ask Google again for every hotel.
 */
/** Every photo Google lists for the place (cached 24 hours; empty when calls are skipped). */
async function placePhotos(placeId: string | null | undefined): Promise<NonNullable<DetailsResponse['photos']>> {
  const key = process.env.GOOGLE_PLACES_API_KEY
  // Preview deploys would ask Google for every page they render: skip the call there.
  const env = process.env.VERCEL_ENV
  if (env && env !== 'production' && process.env.PLACES_PHOTOS_IN_PREVIEW !== '1') return []
  // Never at build time: a deploy would ask Google for every hotel at once.
  if (process.env.NEXT_PHASE === 'phase-production-build') return []
  if (!key || !placeId || !/^[A-Za-z0-9_-]+$/.test(placeId)) return []
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'photos' },
      next: { revalidate: 86400 },
    })
    if (!res.ok) {
      console.error(`Place Details ${res.status} for ${placeId}`)
      return []
    }
    return ((await res.json()) as DetailsResponse).photos ?? []
  } catch (e) {
    console.error('Place Details failed', e)
    return []
  }
}

/** Names of the photos Google currently lists for a place (used to vet photo requests). */
export async function placePhotoNames(placeId: string): Promise<Set<string>> {
  return new Set((await placePhotos(placeId)).map(p => p.name))
}

export async function getPropertyPhotos(placeId: string | null | undefined, max: number, hotelName: string): Promise<PlacePhoto[]> {
  const own = norm(hotelName)
  if (!own) return []
  const distinctive = new Set(words(hotelName))
  const isProperty = (author: string) =>
    norm(author) === own || words(author).some(w => distinctive.has(w))
  return (await placePhotos(placeId))
    .filter(p => (p.authorAttributions ?? []).some(a => isProperty(a.displayName)))
    .slice(0, max)
    .map(p => ({
      name: p.name,
      width: p.widthPx,
      height: p.heightPx,
      author: p.authorAttributions![0].displayName,
      authorUri: p.authorAttributions![0].uri,
    }))
}
