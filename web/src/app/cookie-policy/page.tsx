import type { Metadata } from 'next'
import Link from '@/components/Link'
import { SiteHeader } from '@/components/SiteHeader'
import { CookieSettingsLink } from '@/components/CookieBanner'

const BASE = 'https://www.algarvegolfmap.com'
const TITLE = 'Cookie policy'
const DESCRIPTION =
  'Which cookies and similar storage Algarve Golf Map uses, what each one is for, how long it lasts and how to change your choice.'

export function generateMetadata(): Metadata {
  const url = `${BASE}/cookie-policy`
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: `${TITLE} | Algarve Golf Map`, description: DESCRIPTION, url, siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images: ['/og-default.jpg'] },
  }
}

type Row = { name: string; provider: string; purpose: string; duration: string }

const GROUPS: { title: string; intro: string; rows: Row[] }[] = [
  {
    title: 'Necessary',
    intro: 'These keep the site working. They do not need your consent and cannot be switched off.',
    rows: [
      { name: 'agm_consent_v1 (local storage)', provider: 'Algarve Golf Map', purpose: 'Remembers your cookie choice so we don’t ask on every page.', duration: '12 months' },
      { name: 'mapbox.eventData… (local storage)', provider: 'Mapbox', purpose: 'Used by the interactive map to load and count map views.', duration: 'Until you clear your browser storage' },
      { name: '__cf_bm, _cfuvid', provider: 'Cloudflare (on some photos)', purpose: 'Protects the photo host against bots.', duration: '30 minutes / session' },
    ],
  },
  {
    title: 'Analytics',
    intro: 'Only set if you accept analytics cookies.',
    rows: [
      { name: '_ga', provider: 'Google Analytics', purpose: 'Tells visits apart so we can count visitors and see which pages are useful.', duration: '13 months' },
      { name: '_ga_95WX0L3Z7W', provider: 'Google Analytics', purpose: 'Keeps track of the current visit.', duration: '13 months' },
    ],
  },
  {
    title: 'Marketing',
    intro: 'Only set if you accept marketing cookies.',
    rows: [
      { name: '_gcl_au, _gcl_ls (local storage)', provider: 'Google Ads', purpose: 'Measures whether someone who clicked one of our Google ads then used the site, so we can see if the ads work.', duration: '90 days' },
      { name: 'sid22, hip22 (local storage)', provider: 'Stay22', purpose: 'Turns our hotel links into affiliate links, so we earn a commission if you book. The price you pay is the same.', duration: 'Until you clear your browser storage' },
    ],
  },
]

const p: React.CSSProperties = { maxWidth: 700, fontSize: 15, lineHeight: 1.7, color: '#444', margin: '12px 0 0' }
const card: React.CSSProperties = { border: '1px solid #ebebeb', borderRadius: 12, padding: '12px 14px', background: '#fff' }

export default function CookiePolicyPage() {
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: TITLE, item: `${BASE}/cookie-policy` },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <SiteHeader />

      <section className="course-directory" id="cookie-policy">
        <nav aria-label="Breadcrumb" style={{ marginBottom: 8 }}>
          <ol style={{ display: 'flex', gap: 8, listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: '#6a6a6a' }}>
            <li><Link href="/" style={{ color: '#6a6a6a', textDecoration: 'none' }}>Home</Link></li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" style={{ color: '#222', fontWeight: 600 }}>{TITLE}</li>
          </ol>
        </nav>

        <div className="course-directory__header" style={{ marginTop: 16 }}>
          <h1 className="course-directory__title">{TITLE}</h1>
          <p className="course-directory__subtitle">Last updated 11 December 2026</p>
        </div>

        <p style={p}>
          Cookies are small files a website saves in your browser. &ldquo;Local storage&rdquo; does a
          similar job. This page lists everything Algarve Golf Map saves, why, and for how long.
        </p>
        <p style={p}>
          When you first visit, we ask before saving anything that isn&apos;t needed for the site to
          work. Until you choose, Google Analytics and Google Ads run without cookies and Stay22&apos;s
          script doesn&apos;t load at all. Rejecting cookies doesn&apos;t stop you using any part of the site.
        </p>
        <p style={{ ...p, fontWeight: 600 }}>
          You can change your choice at any time:{' '}
          <CookieSettingsLink style={{ fontSize: 15, fontWeight: 600, color: '#2B6090', textDecoration: 'underline' }} />
        </p>

        {GROUPS.map(g => (
          <div key={g.title}>
            <h2 className="course-directory__town">{g.title}</h2>
            <p style={{ ...p, marginTop: 0 }}>{g.intro}</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0', maxWidth: 700, display: 'grid', gap: 10 }}>
              {g.rows.map(r => (
                <li key={r.name} style={card}>
                  <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13, fontWeight: 600, color: '#222', wordBreak: 'break-word' }}>{r.name}</div>
                  <div style={{ fontSize: 14, lineHeight: 1.55, color: '#444', marginTop: 6 }}>{r.purpose}</div>
                  <div style={{ fontSize: 13, color: '#6a6a6a', marginTop: 6 }}>
                    Set by {r.provider} · Lasts: {r.duration}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <h2 className="course-directory__town">Page counts without cookies</h2>
        <p style={{ ...p, marginTop: 0 }}>
          We also count page views in our own database. That count stores the page and the site you
          came from, nothing that identifies you, and it doesn&apos;t use cookies.
        </p>

        <h2 className="course-directory__town">Other websites</h2>
        <p style={{ ...p, marginTop: 0 }}>
          When you click through to a hotel, car hire or transfer site (our Booking.com and Expedia
          links pass through Stay22), a tee-time site, or to a golf
          course&apos;s own website, that site sets its own cookies under its own policy.
        </p>

        <h2 className="course-directory__town">Questions</h2>
        <p style={{ ...p, marginTop: 0, marginBottom: 40 }}>
          Email <a href="mailto:contact@algarvegolfmap.com" style={{ color: '#2B6090' }}>contact@algarvegolfmap.com</a>.
        </p>
      </section>
    </>
  )
}
