'use client'

import { useEffect, useState } from 'react'
import { Star, X } from 'lucide-react'
import Link from '@/components/Link'
import { trackFilter } from '@/lib/analytics'

// "Played here? Rate it" — five stars that open the review form with the overall
// rating already chosen (?rating=N). Clicks are counted in filter_events as
// review_cta_<source> (hero = main course page, bar = phone bar, or the sub-page
// name, e.g. slope_rating) and shown on /admin/stats.

function Stars({ slug, source, size, emptyColor }: {
  slug: string; source: string; size: number; emptyColor: string
}) {
  const [hover, setHover] = useState(0)
  return (
    <span style={{ display: 'inline-flex', gap: 2 }} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(i => (
        <Link
          key={i}
          href={`/courses/${slug}/reviews/write?rating=${i}`}
          aria-label={`Rate ${i} star${i > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(i)}
          onClick={() => trackFilter(`review_cta_${source}`, String(i))}
          style={{ lineHeight: 0, padding: 2 }}
        >
          <Star
            size={size} strokeWidth={1.6}
            color={i <= hover ? '#f2b632' : emptyColor}
            fill={i <= hover ? '#f2b632' : 'transparent'}
          />
        </Link>
      ))}
    </span>
  )
}

// Pill shown in the hero photo of the course page and its sub-pages.
// source: 'hero' on the main course page, the sub-page name elsewhere.
export function ReviewPromptHero({ slug, source = 'hero' }: { slug: string; source?: string }) {
  return (
    <div className="no-print" style={{
      display: 'inline-flex', alignItems: 'center', gap: 10, marginTop: 14,
      background: 'rgba(0,0,0,.35)', backdropFilter: 'blur(6px)',
      border: '1px solid rgba(255,255,255,.25)', borderRadius: 999,
      padding: '6px 10px 6px 16px', flexWrap: 'wrap',
    }}>
      <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Played here? Rate it</span>
      <Stars slug={slug} source={source} size={22} emptyColor="rgba(255,255,255,.9)" />
    </div>
  )
}

const DISMISS_KEY = 'reviewBarDismissed'

// Small bar at the bottom of the screen, phones only (see .review-bar in globals.css).
// Appears once the hero has scrolled away, hides while the Reviews section is on
// screen, and stays closed for the rest of the visit once dismissed.
export function ReviewPromptBar({ slug, courseName }: { slug: string; courseName: string }) {
  const [dismissed, setDismissed] = useState(false)
  const [pastHero, setPastHero] = useState(false)
  const [reviewsVisible, setReviewsVisible] = useState(false)

  useEffect(() => {
    // Only shown after the visitor scrolls, so there is no need to check on load.
    const onScroll = () => setPastHero(window.scrollY > 450 && sessionStorage.getItem(DISMISS_KEY) !== '1')
    window.addEventListener('scroll', onScroll, { passive: true })

    const section = document.getElementById('reviews')
    const io = section
      ? new IntersectionObserver(([e]) => setReviewsVisible(e.isIntersecting))
      : null
    if (section && io) io.observe(section)

    return () => {
      window.removeEventListener('scroll', onScroll)
      io?.disconnect()
    }
  }, [])

  if (dismissed || !pastHero || reviewsVisible) return null

  return (
    <div className="review-bar" role="complementary" aria-label={`Rate ${courseName}`} style={{
      position: 'fixed', left: 10, right: 10, bottom: 10, zIndex: 40,
      background: '#fff', border: '1px solid #e4e4e4', borderRadius: 14,
      boxShadow: '0 4px 18px rgba(0,0,0,.14)',
      padding: '8px 6px 8px 14px', alignItems: 'center', gap: 8,
    }}>
      <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 600, color: '#222', lineHeight: 1.3 }}>
        Played here? Rate it
      </span>
      <Stars slug={slug} source="bar" size={22} emptyColor="#c9c9c9" />
      <button
        type="button"
        aria-label="Close"
        onClick={() => { sessionStorage.setItem(DISMISS_KEY, '1'); setDismissed(true) }}
        style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', lineHeight: 0, color: '#999' }}
      >
        <X size={18} />
      </button>
    </div>
  )
}
