'use client'

import { useState, type ReactNode } from 'react'

// Season filter and "Show more" for a course's reviews. Both work in the browser so the page
// can be served from cache. Every review is in the HTML (hidden ones too) for search engines.
export function ReviewsList({ seasons, items, pageSize }: {
  seasons: { key: string; label: string }[]
  items: { id: string; season: string; card: ReactNode }[]
  pageSize: number
}) {
  const [season, setSeason] = useState<string | null>(null)
  const [limit, setLimit] = useState(pageSize)

  const matching = items.filter(i => !season || i.season === season)
  const visible = new Set(matching.slice(0, limit).map(i => i.id))
  const choose = (s: string | null) => { setSeason(s); setLimit(pageSize) }

  return (
    <>
      {seasons.length > 1 && (
        <div role="group" aria-label="Filter by season" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <button type="button" aria-pressed={!season} onClick={() => choose(null)} style={chip(!season)}>All seasons</button>
          {seasons.map(s => (
            <button key={s.key} type="button" aria-pressed={season === s.key} onClick={() => choose(s.key)} style={chip(season === s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {items.map(i => <div key={i.id} hidden={!visible.has(i.id)}>{i.card}</div>)}
      </div>

      {matching.length > limit && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
          <button type="button" onClick={() => setLimit(n => n + pageSize)} style={chip(false)}>Show more reviews</button>
        </div>
      )}
    </>
  )
}

function chip(active: boolean): React.CSSProperties {
  return {
    padding: '7px 13px', borderRadius: 18, fontSize: 13, fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer',
    border: `1.5px solid ${active ? '#2B6090' : '#dcdcdc'}`,
    background: active ? '#eaf1f8' : '#fff', color: active ? '#2B6090' : '#333',
  }
}
