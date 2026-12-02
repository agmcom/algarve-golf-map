'use client'

import { useEffect, useState } from 'react'

// Cookie consent banner (EU/UK rules + Google Consent Mode v2).
//
// The choice is stored in localStorage under CONSENT_KEY. layout.tsx reads the same key
// before Google's tag runs, so a returning visitor's choice applies from the first hit.
//   analytics → Google Analytics (analytics_storage)
//   marketing → Google Ads conversion tracking (ad_storage, ad_user_data, ad_personalization)
//               and Stay22, the script that turns hotel links into affiliate links
// Keep CONSENT_KEY and CONSENT_MAX_AGE_DAYS in sync with the inline scripts in layout.tsx.

export const CONSENT_KEY = 'agm_consent_v1'
const CONSENT_MAX_AGE_DAYS = 365
export const OPEN_SETTINGS_EVENT = 'agm:open-cookie-settings'

type Consent = { analytics: boolean; marketing: boolean; ts: number }

type ConsentWindow = Window & {
  gtag?: (...a: unknown[]) => void
  agmLoadStay22?: () => void
}

function readConsent(): Consent | null {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null') as Consent | null
    if (!c || typeof c.ts !== 'number') return null
    if (Date.now() - c.ts > CONSENT_MAX_AGE_DAYS * 86400000) return null
    return c
  } catch {
    return null
  }
}

// Remove what Google and Stay22 left behind once a visitor withdraws consent.
function clearTrackingStorage(analytics: boolean, marketing: boolean) {
  const host = location.hostname.replace(/^www\./, '')
  const names = document.cookie.split(';').map(c => c.split('=')[0].trim())
  for (const name of names) {
    const isAnalytics = name === '_ga' || name.startsWith('_ga_')
    const isMarketing = name.startsWith('_gcl')
    if ((isAnalytics && !analytics) || (isMarketing && !marketing)) {
      for (const domain of ['', `; domain=.${host}`, `; domain=${location.hostname}`]) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`
      }
    }
  }
  if (!marketing) {
    try {
      for (const key of ['_gcl_ls', 'sid22', 'hip22']) localStorage.removeItem(key)
    } catch {
      // storage blocked: nothing to clear
    }
  }
}

function applyConsent(next: { analytics: boolean; marketing: boolean }) {
  const prev = readConsent()
  const consent: Consent = { ...next, ts: Date.now() }
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent))
  } catch {
    // storage blocked: the choice still applies to this page view
  }

  const w = window as ConsentWindow
  const ad = next.marketing ? 'granted' : 'denied'
  w.gtag?.('consent', 'update', {
    analytics_storage: next.analytics ? 'granted' : 'denied',
    ad_storage: ad,
    ad_user_data: ad,
    ad_personalization: ad,
  })

  if (next.marketing) w.agmLoadStay22?.()

  const withdrew = prev && ((prev.analytics && !next.analytics) || (prev.marketing && !next.marketing))
  if (withdrew) {
    clearTrackingStorage(next.analytics, next.marketing)
    // Stay22 has already rewritten the links on this page; a reload drops it.
    if (prev.marketing && !next.marketing) location.reload()
  }
}

const btn: React.CSSProperties = {
  flex: '0 0 auto',
  padding: '7px 16px',
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
  border: '1.5px solid #2B6090',
  background: 'transparent',
  color: '#2B6090',
}

const linkBtn: React.CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  fontSize: 13.5,
  fontWeight: 600,
  color: '#2B6090',
  textDecoration: 'underline',
  cursor: 'pointer',
  fontFamily: 'inherit',
}

function Toggle({ label, desc, checked, disabled, onChange }: {
  label: string
  desc: string
  checked: boolean
  disabled?: boolean
  onChange?: (v: boolean) => void
}) {
  return (
    <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 0', borderTop: '1px solid #ebebeb', cursor: disabled ? 'default' : 'pointer' }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={e => onChange?.(e.target.checked)}
        style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0, accentColor: '#2B6090' }}
      />
      <span>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#222' }}>
          {label}{disabled && <span style={{ fontWeight: 500, color: '#8a8a8a' }}> · always on</span>}
        </span>
        <span style={{ display: 'block', fontSize: 13, lineHeight: 1.5, color: '#6a6a6a', marginTop: 2 }}>{desc}</span>
      </span>
    </label>
  )
}

export function CookieBanner() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)

  useEffect(() => {
    const c = readConsent()
    // Reading localStorage can only happen in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!c) setOpen(true)

    const onOpen = () => {
      const cur = readConsent()
      setAnalytics(cur?.analytics ?? false)
      setMarketing(cur?.marketing ?? false)
      setSettings(true)
      setOpen(true)
    }
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen)
  }, [])

  if (!open) return null

  const choose = (a: boolean, m: boolean) => {
    applyConsent({ analytics: a, marketing: m })
    setOpen(false)
    setSettings(false)
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie choices"
      style={{
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 12,
        zIndex: 10000,
        margin: '0 auto',
        maxWidth: 640,
        maxHeight: 'calc(100vh - 24px)',
        overflowY: 'auto',
        background: '#fff',
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        border: '1px solid #ebebeb',
        padding: '18px 20px',
        fontFamily: 'var(--font-figtree), system-ui, sans-serif',
      }}
    >
      <button
        type="button"
        aria-label="Close"
        title="Close"
        onClick={() => {
          // TEMPORARY (user's choice, 2026-12-02): with no choice stored yet, closing counts as
          // "Accept all". Under EU rules closing shouldn't count as consent; switch this to
          // choose(false, false) when the user says so. When reopened from the footer it just
          // closes and keeps the earlier choice.
          if (readConsent()) {
            setOpen(false)
            setSettings(false)
          } else {
            choose(true, true)
          }
        }}
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          width: 32,
          height: 32,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          borderRadius: 999,
          background: 'transparent',
          color: '#6a6a6a',
          fontSize: 22,
          lineHeight: 1,
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        ×
      </button>
      <p style={{ margin: 0, paddingRight: 32, fontSize: 15, fontWeight: 700, color: '#222' }}>
        {settings ? 'Cookie settings' : 'Cookies on Algarve Golf Map'}
      </p>
      <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.55, color: '#444' }}>
        We&apos;d like to use cookies to see how the site is used, to measure our Google ads, and to
        earn a small commission when you book a hotel through our links. It doesn&apos;t change what
        you pay. You can accept, reject or choose. See our{' '}
        <a href="/cookie-policy" style={{ color: '#2B6090', fontWeight: 600 }}>cookie policy</a>.
      </p>

      {settings && (
        <div style={{ marginTop: 10 }}>
          <Toggle
            label="Necessary"
            desc="Keep the site and the map working, and remember your cookie choice."
            checked
            disabled
          />
          <Toggle
            label="Analytics"
            desc="Google Analytics: which pages are read and which links are clicked, so we know what to improve."
            checked={analytics}
            onChange={setAnalytics}
          />
          <Toggle
            label="Marketing"
            desc="Google Ads conversion measurement, and Stay22, which turns our hotel links into affiliate links so we earn a commission on bookings."
            checked={marketing}
            onChange={setMarketing}
          />
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 14 }}>
        {!settings && (
          <button type="button" style={linkBtn} onClick={() => setSettings(true)}>Choose which cookies</button>
        )}
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          {settings ? (
            <>
              <button type="button" style={btn} onClick={() => choose(analytics, marketing)}>Save choices</button>
              <button type="button" style={btn} onClick={() => choose(true, true)}>Accept all</button>
            </>
          ) : (
            <>
              <button type="button" style={btn} onClick={() => choose(false, false)}>Reject all</button>
              <button type="button" style={btn} onClick={() => choose(true, true)}>Accept all</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Footer link that reopens the banner in settings view.
export function CookieSettingsLink({ style }: { style?: React.CSSProperties }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', ...style }}
    >
      Cookie settings
    </button>
  )
}
