import { supabase } from './supabase' // filter events still go straight to Supabase

// Our own visit counter (Supabase, no cookies). It counts every visitor, whether or not
// they accept analytics cookies, so it sees more than Google Analytics does.
// Since 2026-12-09 `page` holds the full path (e.g. "/guide/some-post") and `slug` is null.
// Older rows use page = "course" / "green-fees" / ... + slug; /admin/stats maps both.
export async function trackPageView(path: string) {
  try {
    const referrer = typeof document !== 'undefined' ? document.referrer || null : null
    // Sent to our own API route, which adds the anonymous daily visitor code (see api/track)
    await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, referrer }),
      keepalive: true,
    })
  } catch {
    // never block the UI for analytics
  }
}

// Outbound link click. sendBeacon survives the page being left right after the click.
export function trackOutboundClick(path: string, url: string) {
  try {
    const body = JSON.stringify({ type: 'click', path, url })
    if (navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) return
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
  } catch {
    // never block the UI for analytics
  }
}

export async function trackFilter(filterKey: string, filterValue?: string) {
  try {
    await supabase.from('filter_events').insert({ filter_key: filterKey, filter_value: filterValue ?? null })
  } catch {
    // never block the UI for analytics
  }
}
