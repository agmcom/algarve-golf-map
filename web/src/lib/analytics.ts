import { supabase } from './supabase'

// Our own visit counter (Supabase, no cookies). It counts every visitor, whether or not
// they accept analytics cookies, so it sees more than Google Analytics does.
// Since 2026-12-09 `page` holds the full path (e.g. "/guide/some-post") and `slug` is null.
// Older rows use page = "course" / "green-fees" / ... + slug; /admin/stats maps both.
export async function trackPageView(path: string) {
  try {
    const referrer = typeof document !== 'undefined' ? document.referrer || null : null
    await supabase.from('page_views').insert({ page: path, slug: null, referrer })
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
