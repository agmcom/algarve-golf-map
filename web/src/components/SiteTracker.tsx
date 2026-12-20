'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackOutboundClick, trackPageView } from '@/lib/analytics'

const BOT_UA = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|bingpreview/i
const isBot = () => navigator.webdriver || BOT_UA.test(navigator.userAgent)

// Counts one page view per URL path on every public page (mounted once in the root layout),
// and every click on a link that leaves the site (with the page it was clicked on).
export function SiteTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return
    if (isBot()) return
    trackPageView(pathname)
  }, [pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button > 1) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || location.pathname.startsWith('/admin') || isBot()) return
      let url: URL
      try { url = new URL(a.href, location.href) } catch { return }
      const external = url.protocol === 'mailto:' || url.protocol === 'tel:'
        || (/^https?:$/.test(url.protocol) && url.host !== location.host)
      if (external) trackOutboundClick(location.pathname, url.href)
    }
    // Capture phase so links that stop propagation are still counted; auxclick = middle click
    document.addEventListener('click', onClick, true)
    document.addEventListener('auxclick', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('auxclick', onClick, true)
    }
  }, [])
  return null
}
