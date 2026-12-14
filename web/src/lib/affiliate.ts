// Hotel affiliate links (Stay22 "Allez": https://dev.stay22.com/docs/allez).
// Also used for Booking.com car hire (booking.com/cars) and taxi/transfer (booking.com/taxi) links.
//
// Wraps a Booking.com / Expedia URL when the page is rendered, so the database and the guide
// posts keep the plain hotel URL. Needs no script or cookie consent on our side.
// Stay22 labels the click "<aid>-<campaign>"; an unknown aid shows up as "stay22-…".

const STAY22_AID = 'flycheaply'
// The Stay22 account is shared with another site. layout.tsx adds the page on click.
const CAMPAIGN = 'algarvegolfmap'

type Coords = { lat?: number | null; lng?: number | null }

export function hotelAffiliateUrl(url: string, coords: Coords = {}): string {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return url
  }

  const provider = /(^|\.)booking\.com$/.test(u.hostname) ? 'booking'
    : /(^|\.)expedia\.com$/.test(u.hostname) ? 'expedia'
    : null
  if (!provider) return url

  const out = new URL(`https://www.stay22.com/allez/${provider}`)
  out.searchParams.set('aid', STAY22_AID)
  out.searchParams.set('campaign', CAMPAIGN)

  // Stay22 drops the search text from Booking search URLs (the visitor would land on an empty
  // search), so those go by coordinates. Without coordinates, keep the plain link.
  if (provider === 'booking' && u.pathname.startsWith('/searchresults')) {
    const lat = coords.lat ?? u.searchParams.get('latitude')
    const lng = coords.lng ?? u.searchParams.get('longitude')
    if (lat == null || lng == null) return url
    out.searchParams.set('lat', String(lat))
    out.searchParams.set('lng', String(lng))
  } else {
    out.searchParams.set('link', url)
  }
  return out.toString()
}
