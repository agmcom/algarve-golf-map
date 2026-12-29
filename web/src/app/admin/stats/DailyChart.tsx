'use client'

import { useMemo, useState } from 'react'

// complete = a whole day with visitor codes (the day they started only has some),
// so only those days are used for "pages per visitor".
// suspicious = visitors who look like bots (part of visitors, see migrate_stats_suspicious.sql).
export type DailyPoint = { day: string; views: number; visitors: number | null; suspicious: number | null; complete: boolean }

const VIEWS = '#257de0'
const VISITORS = '#f47230'
const REAL = '#1a8f5a'
const realOf = (r: DailyPoint) => (r.visitors == null || r.suspicious == null ? null : r.visitors - r.suspicious)
const PRESETS: [string, string][] = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']]

function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const fmtDay = (day: string, long = false) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', long
    ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Daily page views (bars) and unique visitors (line), with a date-range picker.
export function DailyChart({ daily }: { daily: DailyPoint[] }) {
  const first = daily[0]?.day ?? ''
  const last = daily[daily.length - 1]?.day ?? ''
  const [preset, setPreset] = useState('30')
  const [from, setFrom] = useState(first)
  const [to, setTo] = useState(last)
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  const rows = useMemo(() => {
    if (preset === 'custom') return daily.filter(d => d.day >= from && d.day <= to)
    if (preset === 'all') return daily
    const start = addDays(last, -(Number(preset) - 1))
    return daily.filter(d => d.day >= start)
  }, [daily, preset, from, to, last])

  if (daily.length === 0) return <p style={{ color: '#999', fontSize: 13 }}>No data yet</p>

  const totalViews = rows.reduce((a, r) => a + r.views, 0)
  const hasVisitors = rows.some(r => r.visitors != null)
  const totalVisitors = rows.reduce((a, r) => a + (r.visitors ?? 0), 0)
  const hasReal = rows.some(r => realOf(r) != null)
  const totalReal = rows.reduce((a, r) => a + (realOf(r) ?? 0), 0)
  const complete = rows.filter(r => r.complete && r.visitors)
  const pagesPerVisitor = complete.length
    ? (complete.reduce((a, r) => a + r.views, 0) / complete.reduce((a, r) => a + (r.visitors ?? 0), 0)).toFixed(1)
    : '–'

  // Geometry
  const W = 1000, H = 260, L = 44, R = 12, T = 12, B = 28
  const pw = W - L - R, ph = H - T - B
  const max = Math.max(1, ...rows.map(r => Math.max(r.views, r.visitors ?? 0)))
  const step = niceStep(max)
  const top = Math.ceil(max / step) * step
  const y = (v: number) => T + ph - (v / top) * ph
  const slot = pw / Math.max(1, rows.length)
  const barW = Math.max(1, Math.min(28, slot - 2))
  const cx = (i: number) => L + slot * i + slot / 2
  const ticks: number[] = []
  for (let v = 0; v <= top; v += step) ticks.push(v)
  const labelEvery = Math.max(1, Math.ceil(rows.length / 10))
  const lineSegments = (valueOf: (r: DailyPoint) => number | null) => {
    const segments: string[][] = [[]]
    rows.forEach((r, i) => {
      const v = valueOf(r)
      if (v == null) segments.push([])
      else segments[segments.length - 1].push(`${cx(i)},${y(v)}`)
    })
    return segments.filter(s => s.length > 1)
  }
  const lines: [string, (r: DailyPoint) => number | null][] = [[VISITORS, r => r.visitors], [REAL, realOf]]

  const h = hover != null ? rows[hover] : null

  return (
    <div>
      {/* Range controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 16 }}>
        {PRESETS.map(([k, label]) => (
          <button key={k} onClick={() => setPreset(k)} style={chip(preset === k)}>{label}</button>
        ))}
        <span style={{ width: 8 }} />
        <label style={{ fontSize: 12, color: '#666', display: 'flex', alignItems: 'center', gap: 6 }}>
          From
          <input type="date" value={from} min={first} max={last}
            onChange={e => { setFrom(e.target.value); setPreset('custom') }} style={dateInput} />
        </label>
        <label style={{ fontSize: 12, color: '#666', display: 'flex', alignItems: 'center', gap: 6 }}>
          to
          <input type="date" value={to} min={first} max={last}
            onChange={e => { setTo(e.target.value); setPreset('custom') }} style={dateInput} />
        </label>
      </div>

      {/* Totals for the chosen range */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, marginBottom: 12, fontSize: 13, color: '#666' }}>
        <span><strong style={{ fontSize: 20, color: '#111' }}>{totalViews.toLocaleString()}</strong> page views</span>
        {hasVisitors ? <>
          <span><strong style={{ fontSize: 20, color: '#111' }}>{totalVisitors.toLocaleString()}</strong> unique visitors</span>
          {hasReal ? <span><strong style={{ fontSize: 20, color: '#111' }}>{totalReal.toLocaleString()}</strong> likely real</span> : null}
          <span><strong style={{ fontSize: 20, color: '#111' }}>{pagesPerVisitor}</strong> pages per visitor</span>
        </> : null}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#666', marginBottom: 6 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: VIEWS }} /> Page views
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 14, height: 2, background: VISITORS }} /> Unique visitors
        </span>
        {hasReal ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 14, height: 2, background: REAL }} /> Likely real visitors
          </span>
        ) : null}
      </div>

      {rows.length === 0 ? <p style={{ color: '#999', fontSize: 13 }}>No days in this range</p> : (
        <div style={{ position: 'relative' }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}
            onMouseLeave={() => setHover(null)} role="img" aria-label="Daily page views and unique visitors">
            {ticks.map(v => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#ccc' : '#eee'} strokeWidth={1} />
                <text x={L - 8} y={y(v) + 4} fontSize={11} fill="#888" textAnchor="end">{v}</text>
              </g>
            ))}
            {rows.map((r, i) => {
              const bh = Math.max(0, y(0) - y(r.views))
              return (
                <path key={r.day} d={roundedTop(cx(i) - barW / 2, y(r.views), barW, bh, Math.min(4, barW / 2))}
                  fill={VIEWS} opacity={hover == null || hover === i ? 1 : 0.55} />
              )
            })}
            {lines.map(([color, valueOf]) => (
              <g key={color}>
                {lineSegments(valueOf).map((s, k) => (
                  <polyline key={k} points={s.join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
                ))}
                {rows.map((r, i) => {
                  const v = valueOf(r)
                  return v == null ? null : (
                    <circle key={r.day} cx={cx(i)} cy={y(v)} r={hover === i ? 5 : rows.length <= 45 ? 3 : 0}
                      fill={color} stroke="#fff" strokeWidth={2} />
                  )
                })}
              </g>
            ))}
            {rows.map((r, i) => (i % labelEvery === 0 ? (
              <text key={r.day} x={cx(i)} y={H - 8} fontSize={11} fill="#888" textAnchor="middle">{fmtDay(r.day)}</text>
            ) : null))}
            {hover != null ? <line x1={cx(hover)} x2={cx(hover)} y1={T} y2={y(0)} stroke="#bbb" strokeWidth={1} strokeDasharray="3 3" /> : null}
            {/* Hit areas: a full-height column per day */}
            {rows.map((r, i) => (
              <rect key={r.day} x={L + slot * i} y={T} width={slot} height={ph} fill="transparent"
                onMouseEnter={() => setHover(i)} />
            ))}
          </svg>
          {h ? (
            <div style={{
              position: 'absolute', top: 0, pointerEvents: 'none',
              left: `${(cx(hover!) / W) * 100}%`,
              transform: `translateX(${cx(hover!) > W * 0.7 ? 'calc(-100% - 12px)' : '12px'})`,
              background: '#fff', border: '1px solid #e3e3e3', borderRadius: 10, padding: '8px 12px',
              boxShadow: '0 4px 14px rgba(0,0,0,.08)', fontSize: 12, color: '#666', whiteSpace: 'nowrap',
            }}>
              <div style={{ marginBottom: 4 }}>{fmtDay(h.day, true)}</div>
              <TipRow color={VIEWS} value={h.views} label="page views" />
              {h.visitors != null ? <>
                <TipRow color={VISITORS} value={h.visitors} label="unique visitors" />
                {h.suspicious != null ? <TipRow color={REAL} value={h.visitors - h.suspicious} label="likely real" /> : null}
              </> : null}
            </div>
          ) : null}
        </div>
      )}

      <button onClick={() => setShowTable(s => !s)} style={{ ...chip(false), marginTop: 12 }}>
        {showTable ? 'Hide table' : 'Show as table'}
      </button>
      {showTable ? (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12 }}>
          <thead>
            <tr>
              <th style={TH}>Day</th>
              <th style={{ ...TH, textAlign: 'right' }}>Page views</th>
              <th style={{ ...TH, textAlign: 'right' }}>Unique visitors</th>
              <th style={{ ...TH, textAlign: 'right' }}>Likely real</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map(r => (
              <tr key={r.day} style={{ borderBottom: '1px solid #f3f3f3' }}>
                <td style={{ padding: '6px 0', fontSize: 13, color: '#333' }}>{fmtDay(r.day, true)}</td>
                <td style={NUM}>{r.views}</td>
                <td style={NUM}>{r.visitors ?? '–'}</td>
                <td style={NUM}>{realOf(r) ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  )
}

function TipRow({ color, value, label }: { color: string; value: number; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
      <span style={{ width: 12, height: 2, background: color }} />
      <strong style={{ color: '#111', fontSize: 13 }}>{value.toLocaleString()}</strong> {label}
    </div>
  )
}

function niceStep(max: number) {
  const raw = max / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return ''
  const rr = Math.min(r, h)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

const chip = (active: boolean): React.CSSProperties => ({
  fontSize: 12, padding: '5px 10px', borderRadius: 999, cursor: 'pointer', whiteSpace: 'nowrap',
  border: `1px solid ${active ? '#2B6090' : '#ddd'}`,
  background: active ? '#2B6090' : '#fff', color: active ? '#fff' : '#444', fontWeight: 500,
})
const dateInput: React.CSSProperties = { fontSize: 12, padding: '4px 6px', border: '1px solid #ddd', borderRadius: 8, color: '#333' }
const TH = { fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '.04em', padding: '0 0 8px', textAlign: 'left' as const }
const NUM = { padding: '6px 0 6px 16px', fontSize: 13, color: '#666', textAlign: 'right' as const }
