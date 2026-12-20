import { createHmac } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase-admin'

// Our own page-view and outbound-click counter. The browser posts the path here and the server stores it with
// an anonymous visitor code: an HMAC of (day in Portugal | IP | user agent) keyed by a server
// secret. Nothing is stored on the visitor's device and no IP is saved; the code changes every
// day, so it counts unique visitors per day (like Plausible), without needing cookie consent.
const BOT_UA = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|bingpreview/i

function visitorCode(req: Request): string | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) return null
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || ''
  const ua = req.headers.get('user-agent') || ''
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
  return createHmac('sha256', secret).update(`${day}|${ip}|${ua}`).digest('hex').slice(0, 16)
}

export async function POST(req: Request) {
  try {
    if (BOT_UA.test(req.headers.get('user-agent') || '')) return new Response(null, { status: 204 })
    const body = await req.json().catch(() => null)
    const path = typeof body?.path === 'string' ? body.path.slice(0, 300) : ''
    if (!path.startsWith('/') || path.startsWith('/admin') || path.startsWith('/api')) {
      return new Response(null, { status: 204 })
    }
    // Outbound click: an external link clicked on `path`
    if (body?.type === 'click') {
      const url = typeof body?.url === 'string' ? body.url.slice(0, 1000) : ''
      if (/^(https?:|mailto:|tel:)/i.test(url)) {
        await supabaseAdmin.from('outbound_clicks').insert({ page: path, url, visitor: visitorCode(req) })
      }
      return new Response(null, { status: 204 })
    }
    const referrer = typeof body?.referrer === 'string' && body.referrer ? body.referrer.slice(0, 500) : null
    const row = { page: path, slug: null, referrer, visitor: visitorCode(req) }
    const { error } = await supabaseAdmin.from('page_views').insert(row)
    // Until the `visitor` column exists, still count the page view
    if (error) await supabaseAdmin.from('page_views').insert({ page: path, slug: null, referrer })
  } catch {
    // never fail the visitor's page for analytics
  }
  return new Response(null, { status: 204 })
}
