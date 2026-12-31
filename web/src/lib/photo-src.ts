// Client-safe photo helpers (no API key here). Images are served through /api/place-photo.

export interface PlacePhoto {
  /** Hotel slug + position in the hotel's photo list. Google's own photo names are NOT used
   *  here: they change on every request, so putting them in the page made every hotel page
   *  "different" each day and Vercel rewrote (and billed) all of them. */
  hotel: string
  index: number
  width: number
  height: number
  author: string
  authorUri?: string
}

export type PhotoWidth = 800 | 1600

export const photoSrc = (p: PlacePhoto, width: PhotoWidth) =>
  `/api/place-photo?hotel=${encodeURIComponent(p.hotel)}&i=${p.index}&w=${width}`
