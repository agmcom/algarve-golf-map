'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/analytics'

const BOT_UA = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|bingpreview/i

// Counts one page view per URL path on every public page (mounted once in the root layout).
export function SiteTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return
    if (navigator.webdriver || BOT_UA.test(navigator.userAgent)) return
    trackPageView(pathname)
  }, [pathname])
  return null
}
