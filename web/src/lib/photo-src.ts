// Client-safe photo helpers (no API key here). Images are served through /api/place-photo.

export interface PlacePhoto {
  /** Photo resource name, e.g. places/ChIJ.../photos/AXC... */
  name: string
  width: number
  height: number
  author: string
  authorUri?: string
}

export type PhotoWidth = 800 | 1600

export const photoSrc = (p: PlacePhoto, width: PhotoWidth) =>
  `/api/place-photo?name=${encodeURIComponent(p.name)}&w=${width}`
