// Import GolferStays (GS) Algarve stays into AGM.
//   node scripts/import-golferstays.mjs            -> dry run (prints the plan, writes nothing)
//   node scripts/import-golferstays.mjs --apply    -> backup + write
//
// Rules agreed with the owner (2026-12-23):
// - Only published GS stays in Algarve zones (GS RLS only exposes published rows).
// - Match by google_place_id. A match keeps AGM's id + slug (links never break)
//   and its existing website / booking_url; everything GS has replaces AGM data.
// - GS wins on conflicts. Categories are copied, never recalculated here.
// - Services go to hotel_attributes with origin 'golferstays'.
// - Every run writes a pre-import copy + summary to research/backups.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const APPLY = process.argv.includes('--apply')
const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }),
)
const gs = createClient(env.GOLFERSTAYS_SUPABASE_URL, env.GOLFERSTAYS_SUPABASE_ANON_KEY)
const agm = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data }
async function all(client, table, cols, filter = q => q) {
  let out = []
  for (let i = 0; ; i += 1000) {
    const rows = must(await filter(client.from(table).select(cols)).range(i, i + 999), table)
    out = out.concat(rows)
    if (rows.length < 1000) return out
  }
}
const norm = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ')
  .replace(/\b(golf|golfe|course|club|country|resort|the|de|do|da|and)\b/g, ' ').replace(/\s+/g, ' ').trim()
const TYPE = { hotel: 'hotel', resort: 'resort', apartment: 'apartment', villa: 'villa' }

// ---------- read GS ----------
const zones = must(await gs.from('zones').select('id, region_id'), 'gs zones')
const algarveZones = zones.filter(z => z.region_id === 1).map(z => z.id)
const stays = must(await gs.from('accommodations')
  .select('id, slug, name, type, zone_id, address, google_place_id, stars, golf_category, category_points, locality, google_rating, google_reviews, lat, lng')
  .in('zone_id', algarveZones), 'gs stays')
const stayIds = stays.map(s => s.id)
const gsAttrs = await all(gs, 'accommodation_attributes',
  'accommodation_id, attribute_key, value_bool, value_number, value_time, value_text, source, verified_at',
  q => q.in('accommodation_id', stayIds))
const gsDefs = must(await gs.from('attribute_definitions').select('key, block, label_en, value_type, sort_order'), 'gs defs')
const gsRel = await all(gs, 'accommodation_courses', 'accommodation_id, course_id, relation, source, verified_at',
  q => q.in('accommodation_id', stayIds))
const gsCourses = await all(gs, 'courses', 'id, slug, name')

// ---------- read AGM ----------
const hotels = await all(agm, 'hotels', '*')
const courses = must(await agm.from('courses').select('id, slug, name'), 'agm courses')
const byPid = new Map(hotels.filter(h => h.google_place_id).map(h => [h.google_place_id, h]))
const slugs = new Set(hotels.map(h => h.slug))

// GS course -> AGM course (by normalised name, then manual overrides)
const COURSE_OVERRIDES = {
  'old-course-vilamoura': 'vilamoura-old-course',
  'amendoeira-o-connor-jnr': 'amendoeira-oconnor',
  'quinta-da-ria-ria': 'quinta-da-ria',
  'quinta-da-ria-cima': 'quinta-de-cima',
}
const courseMap = new Map()
const unmatchedCourses = new Set()
for (const r of gsRel) {
  if (courseMap.has(r.course_id)) continue
  const c = gsCourses.find(x => x.id === r.course_id)
  const n = norm(c?.name)
  const hit = COURSE_OVERRIDES[c?.slug]
    ? courses.find(x => x.slug === COURSE_OVERRIDES[c.slug])
    : courses.find(x => norm(x.name) === n) || courses.find(x => n && (norm(x.name).includes(n) || n.includes(norm(x.name))))
  if (hit) courseMap.set(r.course_id, hit); else unmatchedCourses.add(c?.name ?? r.course_id)
}

// ---------- build rows ----------
const now = new Date().toISOString()
const plan = stays.map(s => {
  const existing = byPid.get(s.google_place_id)
  let slug = existing?.slug ?? s.slug
  if (!existing) { let k = 2; while (slugs.has(slug)) slug = `${s.slug}-${k++}`; slugs.add(slug) }
  const inResort = gsRel.some(r => r.accommodation_id === s.id && r.relation === 'in_resort')
  const row = {
    name: s.name,
    slug,
    address: s.address,
    town: s.locality,
    // AGM region (not null): same longitude split as the existing hotels
    region: existing?.region ?? (s.lng < -8.3 ? 'west' : s.lng < -7.8 ? 'central' : 'east'),
    // lat/lng are generated from location in AGM
    location: `SRID=4326;POINT(${s.lng} ${s.lat})`,
    google_place_id: s.google_place_id,
    accommodation_type: TYPE[s.type] ?? existing?.accommodation_type ?? 'hotel',
    stars: s.stars ?? null,
    google_rating: s.google_rating ?? existing?.google_rating ?? null,
    google_user_ratings_total: s.google_reviews ?? existing?.google_user_ratings_total ?? null,
    active: true,
    onsite: existing ? existing.onsite : inResort,
    booking_url: existing?.booking_url
      ?? `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(`${s.name}, ${s.locality ?? 'Algarve'}`)}`,
    gs_id: s.id,
    gs_slug: s.slug,
    golf_category: s.golf_category,
    category_points: s.category_points,
    gs_synced_at: now,
  }
  return { s, existing, row }
})

const summary = {
  run_at: now,
  applied: APPLY,
  gs_stays: stays.length,
  replaced: plan.filter(p => p.existing).map(p => ({ gs: p.s.slug, agm: p.existing.slug, was_active: p.existing.active })),
  added: plan.filter(p => !p.existing).map(p => ({ gs: p.s.slug, agm: p.row.slug })),
  attributes: gsAttrs.length,
  course_links: gsRel.filter(r => courseMap.has(r.course_id)).length,
  unmatched_courses: [...unmatchedCourses],
}
console.log(`GS Algarve stays: ${stays.length} | replace ${summary.replaced.length} | add ${summary.added.length}`)
console.log(`attributes: ${gsAttrs.length} | definitions: ${gsDefs.length} | course links: ${gsRel.length} (matched ${summary.course_links})`)
console.log('course map:', [...courseMap].map(([id, c]) => `${gsCourses.find(x => x.id === id)?.name} -> ${c.slug}`).join(' | '))
if (unmatchedCourses.size) console.log('UNMATCHED courses:', [...unmatchedCourses].join(' | '))
console.log('reactivated:', summary.replaced.filter(r => r.was_active === false).map(r => r.agm).join(', ') || '-')

if (!APPLY) { console.log('\nDry run: nothing written. Use --apply.'); process.exit(0) }

// ---------- backup ----------
const day = now.slice(0, 10)
const dir = path.join(fileURLToPath(new URL('../../research/backups/', import.meta.url)), `${day}-golferstays-import`)
fs.mkdirSync(dir, { recursive: true })
// Never overwrite a "before" copy taken earlier the same day: a re-run after a
// partial failure would otherwise save half-imported data as the "before" state.
const keep = f => !fs.existsSync(path.join(dir, f))
const touchedIds = plan.filter(p => p.existing).map(p => p.existing.id)
if (keep('hotels-before.json')) fs.writeFileSync(path.join(dir, 'hotels-before.json'), JSON.stringify(hotels.filter(h => touchedIds.includes(h.id)), null, 1))
if (keep('hotel_attributes-before.json')) fs.writeFileSync(path.join(dir, 'hotel_attributes-before.json'), JSON.stringify(
  touchedIds.length ? await all(agm, 'hotel_attributes', '*', q => q.in('hotel_id', touchedIds)) : [], null, 1))
if (keep('hotel_courses-before.json')) fs.writeFileSync(path.join(dir, 'hotel_courses-before.json'), JSON.stringify(
  touchedIds.length ? await all(agm, 'hotel_courses', '*', q => q.in('hotel_id', touchedIds)) : [], null, 1))

// ---------- write ----------
must(await agm.from('attribute_definitions').upsert(
  gsDefs.map(d => ({ ...d, origin: 'golferstays' })), { onConflict: 'key' }), 'defs')

const gsToAgm = new Map()
for (const p of plan) {
  if (p.existing) {
    must(await agm.from('hotels').update(p.row).eq('id', p.existing.id), `update ${p.row.slug}`)
    gsToAgm.set(p.s.id, p.existing.id)
  } else {
    const [ins] = must(await agm.from('hotels').insert(p.row).select('id'), `insert ${p.row.slug}`)
    gsToAgm.set(p.s.id, ins.id)
  }
}

const agmIds = [...gsToAgm.values()]
must(await agm.from('hotel_attributes').delete().eq('origin', 'golferstays').in('hotel_id', agmIds), 'clear attrs')
const attrRows = gsAttrs.map(a => ({
  hotel_id: gsToAgm.get(a.accommodation_id),
  key: a.attribute_key,
  value_bool: a.value_bool, value_number: a.value_number, value_time: a.value_time, value_text: a.value_text,
  source: a.source, verified_at: a.verified_at, origin: 'golferstays', synced_at: now,
}))
for (let i = 0; i < attrRows.length; i += 500) must(await agm.from('hotel_attributes').upsert(attrRows.slice(i, i + 500)), 'attrs')

must(await agm.from('hotel_courses').delete().eq('origin', 'golferstays').in('hotel_id', agmIds), 'clear rel')
const relRows = gsRel.filter(r => courseMap.has(r.course_id)).map(r => ({
  hotel_id: gsToAgm.get(r.accommodation_id), course_id: courseMap.get(r.course_id).id,
  relation: r.relation, source: r.source, verified_at: r.verified_at, origin: 'golferstays',
}))
if (relRows.length) must(await agm.from('hotel_courses').upsert(relRows, { onConflict: 'hotel_id,course_id' }), 'rel')

fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1))
console.log(`\nApplied. Backup + summary in ${dir}`)
