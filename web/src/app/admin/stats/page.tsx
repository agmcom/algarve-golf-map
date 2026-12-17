import Link from '@/components/Link'
import { supabaseAdmin } from '@/lib/supabase-admin'

// Admin data must be read on every visit. Without this, Next builds the page once at
// deploy time and the numbers stay frozen until the next deploy.
export const dynamic = 'force-dynamic'

// The site-wide tracker (SiteTracker) started on this date and all older rows were
// deleted then (backup: research/backups/2026-12-09-stats-reset).
const ALL_PAGES_SINCE = '9 Dec 2026'

// Supabase returns at most 1,000 rows per request, so read in pages until done.
async function fetchAll<T>(table: string, columns: string): Promise<T[]> {
  const rows: T[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from(table)
      .select(columns)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1)
    if (error || !data) break
    rows.push(...(data as T[]))
    if (data.length < PAGE) break
  }
  return rows
}

// Old rows (before the site-wide tracker) stored a page name + course slug.
const OLD_COURSE_SUBPAGES: Record<string, string> = {
  'green-fees': 'green-fees',
  'slope-rating': 'slope-rating',
  scorecard: 'scorecard',
  reviews: 'reviews',
  hole_by_hole: 'hole-by-hole',
  practice_facilities: 'practice-facilities',
  driving_range: 'driving-range',
}

function toUrl(page: string, slug: string | null): string {
  if (page.startsWith('/')) return page.length > 1 ? page.replace(/\/$/, '') : page
  if (page === 'home') return '/'
  if (page === 'course' && slug) return `/courses/${slug}`
  if (OLD_COURSE_SUBPAGES[page] && slug) return `/courses/${slug}/${OLD_COURSE_SUBPAGES[page]}`
  return slug ? `/${page}/${slug}` : `/${page}`
}

const SECTION_BY_FIRST: Record<string, string> = {
  guide: 'Guide',
  hotels: 'Hotels',
  'golf-resorts': 'Golf resorts',
  'golf-academies': 'Golf academies',
  shops: 'Shops & club rental',
  'club-rental': 'Shops & club rental',
  'driving-ranges': 'Driving ranges',
  'algarve-9-hole-courses': 'Course lists',
  'algarve-golf-courses-map-pdf': 'Course lists',
}

function sectionOf(url: string): string {
  if (url === '/') return 'Home (map)'
  const parts = url.split('/').filter(Boolean)
  if (parts[0] === 'courses') {
    if (parts.length === 1) return 'Course lists'
    if (parts.length === 2) return 'Course pages'
    return 'Course sub-pages (green fees, scorecard…)'
  }
  if (parts.length === 2 && parts[1] === 'golf-courses') return 'Golf near towns'
  return SECTION_BY_FIRST[parts[0]] ?? 'Other pages'
}

const ALL_SECTIONS = [
  'Home (map)',
  'Course pages',
  'Course sub-pages (green fees, scorecard…)',
  'Course lists',
  'Guide',
  'Hotels',
  'Golf resorts',
  'Golf academies',
  'Shops & club rental',
  'Driving ranges',
  'Golf near towns',
  'Other pages',
]

const FILTER_LABELS: Record<string, string> = {
  faro_30: 'Faro airport: under 30 min',
  faro_60: 'Faro airport: under 1 hour',
  faro_90: 'Faro airport: under 1h 30min',
  easy: 'Easy (slope < 120)',
  moderate: 'Moderate (120–130)',
  challenging: 'Challenging (> 130)',
  onsite_hotel: 'On-site hotel',
  ocean_view: 'Ocean view',
  under_100: 'Under €100',
  under_150: 'Under €150',
  clubs_rental: 'Clubs rental',
  holes_9: '9 holes',
  holes_18: '18 holes',
  holes_27: '27 holes',
  signature: 'Signature',
  driving_range: 'Driving range',
  putting_green: 'Putting green',
  golf_academy: 'Golf academy',
  restaurant: 'Restaurant',
  caddie: 'Caddie service',
  golf_shops: 'Golf shops',
  pro_shop: 'Pro shop',
  hcp_men: "Men's handicap",
  hcp_ladies: "Ladies' handicap",
}

// Where the "Played here? Rate it" stars sit (filter_events key review_cta_<key>)
const REVIEW_CTA_SOURCES: [string, string][] = [
  ['hero', 'course page, top'],
  ['bar', 'course page, phone bar'],
  ['slope_rating', 'slope rating page'],
  ['green_fees', 'green fees page'],
  ['scorecard', 'scorecard page'],
  ['hole_by_hole', 'hole-by-hole page'],
  ['reviews_page', 'reviews page'],
]

type Counts = { today: number; d7: number; d30: number; all: number }

function group<T extends { created_at: string }>(rows: T[], keyOf: (r: T) => string | null) {
  const now = Date.now()
  const todayPT = dayPT(new Date())
  const g: Record<string, Counts> = {}
  for (const r of rows) {
    const k = keyOf(r)
    if (k == null) continue
    const c = (g[k] ??= { today: 0, d7: 0, d30: 0, all: 0 })
    const d = new Date(r.created_at)
    const age = now - d.getTime()
    c.all++
    if (age <= 30 * 864e5) c.d30++
    if (age <= 7 * 864e5) c.d7++
    if (dayPT(d) === todayPT) c.today++
  }
  return Object.entries(g).sort((a, b) => b[1].d30 - a[1].d30 || b[1].all - a[1].all)
}

// Calendar day in Portugal time, not UTC
function dayPT(d: Date) {
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
}

async function getStats() {
  const [pageViews, allEvents, reviewRows] = await Promise.all([
    fetchAll<{ page: string; slug: string | null; created_at: string }>('page_views', 'page, slug, created_at'),
    fetchAll<{ filter_key: string; filter_value: string | null; created_at: string }>('filter_events', 'filter_key, filter_value, created_at'),
    fetchAll<{ status: string; created_at: string }>('course_reviews', 'status, created_at'),
  ])
  // filter_events also holds the "Played here? Rate it" clicks (review_cta_*); keep them out of map filters.
  const isReviewCta = (k: string) => k.startsWith('review_cta_')
  const filterEvents = allEvents.filter(r => !isReviewCta(r.filter_key))

  // Review funnel: clicks on the stars → form opened → submitted → confirmed by email → approved
  const sum = (rows: [string, Counts][]) => rows.reduce<Counts>((a, [, c]) => ({
    today: a.today + c.today, d7: a.d7 + c.d7, d30: a.d30 + c.d30, all: a.all + c.all,
  }), { today: 0, d7: 0, d30: 0, all: 0 })
  const zero: Counts = { today: 0, d7: 0, d30: 0, all: 0 }
  const one = (rows: [string, Counts][]) => rows[0]?.[1] ?? zero
  const reviewFunnel: [string, Counts][] = [
    ...REVIEW_CTA_SOURCES.map(([key, where]): [string, Counts] =>
      [`Clicked the stars — ${where}`, one(group(allEvents, r => (r.filter_key === `review_cta_${key}` ? 'x' : null)))]),
    ['Opened the review form', sum(group(pageViews, r => (/\/reviews\/write$/.test(toUrl(r.page, r.slug)) ? 'x' : null)))],
    ['Reviews sent', one(group(reviewRows, () => 'x'))],
    ['Confirmed by email', one(group(reviewRows, r => (r.status === 'unverified' ? null : 'x')))],
    ['Approved', one(group(reviewRows, r => (r.status === 'approved' ? 'x' : null)))],
  ]

  const total = group(pageViews, () => 'total')[0]?.[1] ?? { today: 0, d7: 0, d30: 0, all: 0 }
  const sections = group(pageViews, r => sectionOf(toUrl(r.page, r.slug)))
  // Show every section, even with no visits yet (e.g. right after tracking started)
  for (const name of ALL_SECTIONS) {
    if (!sections.some(([k]) => k === name)) sections.push([name, { today: 0, d7: 0, d30: 0, all: 0 }])
  }
  const urls = group(pageViews, r => toUrl(r.page, r.slug))
  const filters = group(filterEvents, r => (r.filter_key === 'test' ? null : FILTER_LABELS[r.filter_key] ?? r.filter_key))
  const filterTotal = group(filterEvents, r => (r.filter_key === 'test' ? null : 'total'))[0]?.[1] ?? { today: 0, d7: 0, d30: 0, all: 0 }

  return { total, sections, urls, filters, filterTotal, reviewFunnel }
}

const PER_PAGE_OPTIONS = [20, 100]

export default async function AdminStatsPage(
  { searchParams }: { searchParams: Promise<{ section?: string; per?: string; page?: string }> }
) {
  const params = await searchParams
  const { total, sections, urls, filters, filterTotal, reviewFunnel } = await getStats()

  // URL table: optional section filter + pagination, all in the query string
  const section = params.section && ALL_SECTIONS.includes(params.section) ? params.section : null
  const per = PER_PAGE_OPTIONS.includes(Number(params.per)) ? Number(params.per) : 20
  const shown = section ? urls.filter(([url]) => sectionOf(url) === section) : urls
  const pages = Math.max(1, Math.ceil(shown.length / per))
  const page = Math.min(pages, Math.max(1, Number(params.page) || 1))
  const pageRows = shown.slice((page - 1) * per, page * per)
  const href = (o: { section?: string | null; per?: number; page?: number }) => {
    const q = new URLSearchParams()
    const sec = o.section === undefined ? section : o.section
    if (sec) q.set('section', sec)
    const pp = o.per ?? per
    if (pp !== 20) q.set('per', String(pp))
    const pg = o.page ?? 1
    if (pg > 1) q.set('page', String(pg))
    const qs = q.toString()
    return `/admin/stats${qs ? `?${qs}` : ''}#urls`
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5', fontFamily: 'system-ui, sans-serif', padding: '40px 48px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111', margin: 0 }}>Statistics</h1>
          <div style={{ display: 'flex', gap: 12 }}>
            <Link href="/admin/courses" style={{ fontSize: 13, color: '#2B6090', textDecoration: 'none', fontWeight: 500 }}>Courses</Link>
            <Link href="/admin/hotels" style={{ fontSize: 13, color: '#2B6090', textDecoration: 'none', fontWeight: 500 }}>Hotels</Link>
            <Link href="/admin/reviews" style={{ fontSize: 13, color: '#2B6090', textDecoration: 'none', fontWeight: 500 }}>Reviews</Link>
          </div>
        </div>
        <p style={{ fontSize: 13, color: '#777', margin: '0 0 28px' }}>
          Our own counter: counts every visitor on every page, with or without cookie consent (bots excluded).
          Counting since {ALL_PAGES_SINCE} (all earlier data was reset).
        </p>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          <StatCard label="Page views today" value={total.today} />
          <StatCard label="Last 7 days" value={total.d7} />
          <StatCard label="Last 30 days" value={total.d30} />
          <StatCard label="All time" value={total.all} />
        </div>

        <Panel title="Page views by section">
          <CountsTable rows={sections} linkFor={name => href({ section: name, page: 1 })} />
        </Panel>

        <div id="urls" />
        <Panel title={`Page views by URL${section ? ` — ${section}` : ''} (${shown.length})`}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {[null, ...ALL_SECTIONS].map(name => (
              <Chip key={name ?? 'all'} href={href({ section: name, page: 1 })} active={section === name}>
                {name ?? 'All sections'}
              </Chip>
            ))}
          </div>
          <CountsTable rows={pageRows} external />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, fontSize: 13, color: '#666' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Show
              {PER_PAGE_OPTIONS.map(n => (
                <Chip key={n} href={href({ per: n, page: 1 })} active={per === n}>{n}</Chip>
              ))}
              per page
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {page > 1 ? <Chip href={href({ page: page - 1 })}>← Previous</Chip> : null}
              <span>Page {page} of {pages}</span>
              {page < pages ? <Chip href={href({ page: page + 1 })}>Next →</Chip> : null}
            </div>
          </div>
        </Panel>

        <Panel title="Review requests">
          <p style={{ fontSize: 13, color: '#777', margin: '0 0 12px' }}>
            From the &ldquo;Played here? Rate it&rdquo; stars to a published review. Reviews sent counts every submission, confirmed or not.
          </p>
          <CountsTable rows={reviewFunnel} />
        </Panel>

        <Panel title={`Filter use on the map (${filterTotal.d30} in 30 days, ${filterTotal.all} all time)`}>
          <CountsTable rows={filters} />
        </Panel>
      </div>
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: 16, padding: 24, marginBottom: 24 }}>
      <h2 style={{ fontSize: 14, fontWeight: 700, color: '#111', margin: '0 0 16px', textTransform: 'uppercase', letterSpacing: '.06em' }}>
        {title}
      </h2>
      {children}
    </div>
  )
}

function Chip({ href, active = false, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} style={{
      fontSize: 12, padding: '5px 10px', borderRadius: 999, textDecoration: 'none', whiteSpace: 'nowrap',
      border: `1px solid ${active ? '#2B6090' : '#ddd'}`,
      background: active ? '#2B6090' : '#fff', color: active ? '#fff' : '#444', fontWeight: 500,
    }}>
      {children}
    </Link>
  )
}

function CountsTable({ rows, external = false, linkFor }: {
  rows: [string, Counts][]
  external?: boolean
  linkFor?: (label: string) => string
}) {
  if (rows.length === 0) return <p style={{ color: '#999', fontSize: 13 }}>No data yet</p>
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={TH}></th>
          <th style={{ ...TH, textAlign: 'right' }}>Today</th>
          <th style={{ ...TH, textAlign: 'right' }}>7 days</th>
          <th style={{ ...TH, textAlign: 'right' }}>30 days</th>
          <th style={{ ...TH, textAlign: 'right' }}>All</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, c]) => (
          <tr key={label} style={{ borderBottom: '1px solid #f3f3f3' }}>
            <td style={{ padding: '8px 0', fontSize: 13, color: '#333', wordBreak: 'break-all' }}>
              {external ? (
                <a href={label} target="_blank" rel="noreferrer" style={{ color: '#2B6090', textDecoration: 'none' }}>{label}</a>
              ) : linkFor ? (
                <Link href={linkFor(label)} scroll={false} style={{ color: '#2B6090', textDecoration: 'none' }}>{label}</Link>
              ) : label}
            </td>
            <td style={NUM}>{c.today}</td>
            <td style={NUM}>{c.d7}</td>
            <td style={{ ...NUM, fontWeight: 600, color: '#111' }}>{c.d30}</td>
            <td style={NUM}>{c.all}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: 16, padding: '20px 24px' }}>
      <div style={{ fontSize: 12, color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color: '#111' }}>{value.toLocaleString()}</div>
    </div>
  )
}

const TH = { fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '.04em', padding: '0 0 8px', textAlign: 'left' as const }
const NUM = { padding: '8px 0 8px 16px', fontSize: 13, color: '#666', textAlign: 'right' as const, whiteSpace: 'nowrap' as const }
