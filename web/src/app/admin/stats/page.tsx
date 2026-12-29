import Link from '@/components/Link'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { DailyChart, type DailyPoint } from './DailyChart'

// Admin data must be read on every visit. Without this, Next builds the page once at
// deploy time and the numbers stay frozen until the next deploy.
export const dynamic = 'force-dynamic'

// The site-wide tracker (SiteTracker) started on this date and all older rows were
// deleted then (backup: research/backups/2026-12-09-stats-reset).
const ALL_PAGES_SINCE = '9 Dec 2026'

// Raw rows, for small tables only (reviews). Supabase returns at most 1,000 rows per request.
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

// Totals counted inside the database (database/migrate_stats_functions.sql), so the page
// receives a few hundred grouped rows instead of every visit. Read in pages of 1,000.
type CountRow = { today: number; d7: number; d30: number; total: number }
async function rpcAll<T>(fn: string): Promise<T[]> {
  const rows: T[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin.rpc(fn).range(from, from + PAGE - 1)
    if (error) throw new Error(`${fn}: ${error.message}`)
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}

// Add up database totals under a new key (e.g. several old/new page names → one URL)
function sumGroup<T extends CountRow>(rows: T[], keyOf: (r: T) => string | null): [string, Counts][] {
  const g: Record<string, Counts> = {}
  for (const r of rows) {
    const k = keyOf(r)
    if (k == null) continue
    const c = (g[k] ??= { today: 0, d7: 0, d30: 0, all: 0 })
    c.today += Number(r.today); c.d7 += Number(r.d7); c.d30 += Number(r.d30); c.all += Number(r.total)
  }
  return Object.entries(g).sort((a, b) => b[1].all - a[1].all || b[1].d30 - a[1].d30)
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
  'golf-packages': 'Golf packages',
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
  'Golf packages',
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
type SortCol = keyof Counts
const SORT_COLS: SortCol[] = ['today', 'd7', 'd30', 'all']
type Sort = { col: SortCol; asc: boolean } | null

// "d7" = most first, "d7-asc" = fewest first; anything else = default order
function parseSort(v: string | undefined): Sort {
  if (!v) return null
  const [col, dir] = v.split('-')
  return SORT_COLS.includes(col as SortCol) ? { col: col as SortCol, asc: dir === 'asc' } : null
}
const sortParam = (s: Sort) => (s ? `${s.col}${s.asc ? '-asc' : ''}` : null)
// Clicking a column: most first → fewest first → back to the default order
function nextSort(cur: Sort, col: SortCol): Sort {
  if (!cur || cur.col !== col) return { col, asc: false }
  return cur.asc ? null : { col, asc: true }
}
function sortRows<T extends [string, Counts]>(rows: T[], s: Sort): T[] {
  if (!s) return rows
  return [...rows].sort((a, b) => (s.asc ? a[1][s.col] - b[1][s.col] : b[1][s.col] - a[1][s.col]) || b[1].all - a[1].all)
}

// One point per calendar day (Portugal time) from the first day to today, gaps filled with 0.
// visitors stays null on days before visitor codes were recorded (20 Dec 2026).
function dailySeries(
  rows: { day: string; views: number; visitors: number }[],
  suspicious: { day: string; visitors: number }[] | null,
): DailyPoint[] {
  if (!rows.length) return []
  const byDay = new Map(rows.map(r => [r.day, r]))
  const suspiciousByDay = suspicious && new Map(suspicious.map(r => [r.day, Number(r.visitors)]))
  const firstVisitorDay = rows.find(r => Number(r.visitors) > 0)?.day ?? null
  const out: DailyPoint[] = []
  const end = dayPT(new Date())
  for (let day = rows[0].day; day <= end; ) {
    const r = byDay.get(day)
    out.push({
      day,
      views: Number(r?.views ?? 0),
      visitors: firstVisitorDay && day >= firstVisitorDay ? Number(r?.visitors ?? 0) : null,
      suspicious: suspiciousByDay ? suspiciousByDay.get(day) ?? 0 : null,
      complete: !!firstVisitorDay && day > firstVisitorDay,
    })
    const d = new Date(`${day}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + 1)
    day = d.toISOString().slice(0, 10)
  }
  return out
}

const domainOf = (url: string) => {
  if (/^mailto:/i.test(url)) return 'Email links'
  if (/^tel:/i.test(url)) return 'Phone links'
  try { return new URL(url).host.replace(/^www\./, '') } catch { return url }
}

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
  return Object.entries(g).sort((a, b) => b[1].all - a[1].all || b[1].d30 - a[1].d30)
}

// Calendar day in Portugal time, not UTC
function dayPT(d: Date) {
  return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' })
}

async function getStats() {
  type PageRow = CountRow & { page: string; slug: string | null }
  const [pageRows, uniqueRows, dailyRows, eventRows, reviewRows, clickRows, suspiciousRows, suspiciousDaily] = await Promise.all([
    rpcAll<PageRow>('stats_page_counts'),
    rpcAll<CountRow>('stats_unique_visitors'),
    rpcAll<{ day: string; views: number; visitors: number }>('stats_daily'),
    rpcAll<CountRow & { filter_key: string }>('stats_filter_counts'),
    fetchAll<{ status: string; created_at: string }>('course_reviews', 'status, created_at'),
    rpcAll<CountRow & { url: string; page: string }>('stats_click_counts'),
    // null until database/migrate_stats_suspicious.sql has been run: the page then hides these figures
    rpcAll<CountRow>('stats_suspicious_visitors').catch(() => null),
    rpcAll<{ day: string; visitors: number }>('stats_suspicious_daily').catch(() => null),
  ])
  const zero: Counts = { today: 0, d7: 0, d30: 0, all: 0 }
  const one = (rows: [string, Counts][]) => rows[0]?.[1] ?? zero

  // filter_events also holds the "Played here? Rate it" clicks (review_cta_*) and review_form_started; keep them out of map filters.
  const filterRows = eventRows.filter(r => !r.filter_key.startsWith('review_') && r.filter_key !== 'test')

  // Review funnel: clicks on the stars → form started → submitted → confirmed by email → approved
  const reviewFunnel: [string, Counts][] = [
    ...REVIEW_CTA_SOURCES.map(([key, where]): [string, Counts] =>
      [`Clicked the stars — ${where}`, one(sumGroup(eventRows, r => (r.filter_key === `review_cta_${key}` ? 'x' : null)))]),
    ['Started the review form (since 29 Dec 2026)', one(sumGroup(eventRows, r => (r.filter_key === 'review_form_started' ? 'x' : null)))],
    ['Reviews sent', one(group(reviewRows, () => 'x'))],
    ['Confirmed by email', one(group(reviewRows, r => (r.status === 'unverified' ? null : 'x')))],
    ['Approved', one(group(reviewRows, r => (r.status === 'approved' ? 'x' : null)))],
  ]

  const total = one(sumGroup(pageRows, () => 'total'))
  const sections = sumGroup(pageRows, r => sectionOf(toUrl(r.page, r.slug)))
  // Show every section, even with no visits yet (e.g. right after tracking started)
  for (const name of ALL_SECTIONS) {
    if (!sections.some(([k]) => k === name)) sections.push([name, { ...zero }])
  }
  const urls = sumGroup(pageRows, r => toUrl(r.page, r.slug))
  const filters = sumGroup(filterRows, r => FILTER_LABELS[r.filter_key] ?? r.filter_key)
  const filterTotal = one(sumGroup(filterRows, () => 'total'))

  const u = uniqueRows[0]
  const uniques: Counts = u ? { today: Number(u.today), d7: Number(u.d7), d30: Number(u.d30), all: Number(u.total) } : zero
  const hasVisitorData = uniques.all > 0
  const s = suspiciousRows?.[0]
  const suspicious: Counts | null = s ? { today: Number(s.today), d7: Number(s.d7), d30: Number(s.d30), all: Number(s.total) } : null
  const daily = dailySeries(dailyRows, suspiciousDaily)

  // Outbound clicks: by destination site, and by link + the page it was clicked on
  const clickTotal = one(sumGroup(clickRows, () => 'total'))
  const clickDomains = sumGroup(clickRows, r => domainOf(r.url))
  const clickLinks = sumGroup(clickRows, r => `${r.url}\n${r.page}`)

  return { total, sections, urls, filters, filterTotal, reviewFunnel, uniques, suspicious, hasVisitorData, daily, clickTotal, clickDomains, clickLinks }
}

const PER_PAGE_OPTIONS = [20, 100]

export default async function AdminStatsPage(
  { searchParams }: { searchParams: Promise<{ section?: string; per?: string; page?: string; sort?: string; ssort?: string; osort?: string; ocount?: string }> }
) {
  const params = await searchParams
  const { total, sections, urls, filters, filterTotal, reviewFunnel, uniques, suspicious, hasVisitorData, daily, clickTotal, clickDomains, clickLinks } = await getStats()

  // Column sorting (query string): sort = URL table, ssort = sections, osort = outbound links
  const sortUrls = parseSort(params.sort)
  const sortSections = parseSort(params.ssort)
  const sortClicks = parseSort(params.osort)
  const clickLimit = params.ocount === 'all' ? Infinity : 20

  // URL table: optional section filter + pagination, all in the query string
  const section = params.section && ALL_SECTIONS.includes(params.section) ? params.section : null
  const per = PER_PAGE_OPTIONS.includes(Number(params.per)) ? Number(params.per) : 20
  const shown = sortRows(section ? urls.filter(([url]) => sectionOf(url) === section) : urls, sortUrls)
  const pages = Math.max(1, Math.ceil(shown.length / per))
  const page = Math.min(pages, Math.max(1, Number(params.page) || 1))
  const pageRows = shown.slice((page - 1) * per, page * per)
  const href = (o: {
    section?: string | null; per?: number; page?: number
    sort?: Sort; ssort?: Sort; osort?: Sort; ocount?: string | null
  }, anchor = 'urls') => {
    const q = new URLSearchParams()
    const sec = o.section === undefined ? section : o.section
    if (sec) q.set('section', sec)
    const pp = o.per ?? per
    if (pp !== 20) q.set('per', String(pp))
    const pg = o.page ?? 1
    if (pg > 1) q.set('page', String(pg))
    const sorts: [string, Sort][] = [
      ['sort', o.sort === undefined ? sortUrls : o.sort],
      ['ssort', o.ssort === undefined ? sortSections : o.ssort],
      ['osort', o.osort === undefined ? sortClicks : o.osort],
    ]
    for (const [k, v] of sorts) { const p = sortParam(v); if (p) q.set(k, p) }
    const oc = o.ocount === undefined ? (params.ocount === 'all' ? 'all' : null) : o.ocount
    if (oc) q.set('ocount', oc)
    const qs = q.toString()
    return `/admin/stats${qs ? `?${qs}` : ''}#${anchor}`
  }
  const shownClicks = sortRows(clickLinks, sortClicks)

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

        <Panel title="Visits per day">
          <DailyChart daily={daily} />
        </Panel>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
          <StatCard label="Page views today" value={total.today} />
          <StatCard label="Last 7 days" value={total.d7} />
          <StatCard label="Last 30 days" value={total.d30} />
          <StatCard label="All time" value={total.all} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 8 }}>
          <StatCard label="Unique visitors today" value={uniques.today} suspicious={suspicious?.today} />
          <StatCard label="Last 7 days" value={uniques.d7} suspicious={suspicious?.d7} />
          <StatCard label="Last 30 days" value={uniques.d30} suspicious={suspicious?.d30} />
          <StatCard label="All time" value={uniques.all} suspicious={suspicious?.all} />
        </div>
        <p style={{ fontSize: 12, color: '#999', margin: '0 0 32px' }}>
          {hasVisitorData
            ? 'Unique visitors are counted per day: someone who comes back on another day counts again. No cookies; an anonymous code that changes daily. Suspicious = saw one single page, came from no other site and clicked no outbound link: mostly bots, but some real people do the same, so it is an estimate.'
            : 'Unique visitors: no data yet (starts once the visitor counter is live).'}
        </p>

        <div id="sections" />
        <Panel title="Page views by section">
          <CountsTable rows={sortRows(sections, sortSections)} linkFor={name => href({ section: name, page: 1 })}
            sort={sortSections} sortHref={col => href({ ssort: nextSort(sortSections, col) }, 'sections')} />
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
          <CountsTable rows={pageRows} external
            sort={sortUrls} sortHref={col => href({ sort: nextSort(sortUrls, col), page: 1 })} />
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

        <div id="outbound" />
        <Panel title={`Outbound clicks (${clickTotal.d30} in 30 days, ${clickTotal.all} all time)`}>
          <p style={{ fontSize: 13, color: '#777', margin: '0 0 12px' }}>
            Clicks on links that leave the site (hotels, tee times, car hire, course websites, email and phone links).
          </p>
          <h3 style={H3}>By destination site</h3>
          <CountsTable rows={clickDomains} />
          <h3 style={{ ...H3, marginTop: 24 }}>By link and page</h3>
          <CountsTable rows={shownClicks.slice(0, clickLimit)} clickLinks
            sort={sortClicks} sortHref={col => href({ osort: nextSort(sortClicks, col) }, 'outbound')} />
          {shownClicks.length > 20 ? (
            <div style={{ marginTop: 12 }}>
              <Chip href={href({ ocount: params.ocount === 'all' ? null : 'all' }, 'outbound')}>
                {params.ocount === 'all' ? 'Show top 20' : `Show all ${shownClicks.length}`}
              </Chip>
            </div>
          ) : null}
        </Panel>

        <Panel title="Review requests">
          <p style={{ fontSize: 13, color: '#777', margin: '0 0 12px' }}>
            From the &ldquo;Played here? Rate it&rdquo; stars to a published review. Started = a first tap or key press in the form (opening the page does not count, because bots do that too). Reviews sent counts every submission, confirmed or not.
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

const COL_LABELS: Record<SortCol, string> = { today: 'Today', d7: '7 days', d30: '30 days', all: 'All' }

function CountsTable({ rows, external = false, clickLinks = false, linkFor, sort, sortHref }: {
  rows: [string, Counts][]
  external?: boolean
  clickLinks?: boolean // label = "url\npage"
  linkFor?: (label: string) => string
  sort?: Sort
  sortHref?: (col: SortCol) => string
}) {
  if (rows.length === 0) return <p style={{ color: '#999', fontSize: 13 }}>No data yet</p>
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          {clickLinks ? <>
            <th style={{ ...TH, width: '45%' }}>Link clicked</th>
            <th style={{ ...TH, paddingLeft: 16 }}>Clicked on page (exit)</th>
          </> : <th style={TH}></th>}
          {SORT_COLS.map(col => {
            const active = sort?.col === col
            return (
              <th key={col} style={{ ...TH, textAlign: 'right' }}>
                {sortHref ? (
                  <Link href={sortHref(col)} scroll={false} title="Sort"
                    style={{ color: active ? '#2B6090' : '#888', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                    {COL_LABELS[col]} <span style={{ opacity: active ? 1 : 0.45 }}>{active ? (sort!.asc ? '▲' : '▼') : '⇅'}</span>
                  </Link>
                ) : COL_LABELS[col]}
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, c]) => (
          <tr key={label} style={{ borderBottom: '1px solid #f3f3f3' }}>
            {clickLinks ? (() => {
              const [url, page] = label.split('\n')
              return <>
                <td style={{ padding: '8px 0', fontSize: 13, wordBreak: 'break-all', verticalAlign: 'top' }}>
                  <a href={url} target="_blank" rel="noreferrer" style={{ color: '#2B6090', textDecoration: 'none' }}>{url}</a>
                </td>
                <td style={{ padding: '8px 0 8px 16px', fontSize: 13, wordBreak: 'break-all', verticalAlign: 'top' }}>
                  <a href={page} target="_blank" rel="noreferrer" style={{ color: '#2B6090', textDecoration: 'none' }}>{page}</a>
                </td>
              </>
            })() : <td style={{ padding: '8px 0', fontSize: 13, color: '#333', wordBreak: 'break-all' }}>
              {external ? (
                <a href={label} target="_blank" rel="noreferrer" style={{ color: '#2B6090', textDecoration: 'none' }}>{label}</a>
              ) : linkFor ? (
                <Link href={linkFor(label)} scroll={false} style={{ color: '#2B6090', textDecoration: 'none' }}>{label}</Link>
              ) : label}
            </td>}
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

function StatCard({ label, value, suspicious }: { label: string; value: number; suspicious?: number }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: 16, padding: '20px 24px' }}>
      <div style={{ fontSize: 12, color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color: '#111' }}>{value.toLocaleString()}</div>
      {suspicious != null ? (
        <div style={{ fontSize: 12, color: '#777', marginTop: 4 }}>
          <strong style={{ color: '#111' }}>{(value - suspicious).toLocaleString()}</strong> likely real · {suspicious.toLocaleString()} suspicious
        </div>
      ) : null}
    </div>
  )
}

const H3 = { fontSize: 12, fontWeight: 600, color: '#555', margin: '0 0 8px' }
const TH = { fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '.04em', padding: '0 0 8px', textAlign: 'left' as const }
const NUM = { padding: '8px 0 8px 16px', fontSize: 13, color: '#666', textAlign: 'right' as const, whiteSpace: 'nowrap' as const }
