import { supabase } from './supabase'
import type { Course, CoursePrice, CourseReview, Hotel, Shop, Airport, GuidePost } from '@/types/database'
import { MOCK_COURSES } from '@/data/courses'
import { FALLBACK_AIRPORTS } from '@/data/airports'

export async function getCourses(): Promise<Course[]> {
  const { data, error } = await supabase
    .from('courses')
    .select('*, photos:course_photos(url, alt, is_hero, position), onsite_hotel:hotels!onsite_hotel_id(*)')
    .eq('active', true)
    .order('rating', { ascending: false })

  if (error || !data?.length) {
    console.error('getCourses error:', error?.message)
    return MOCK_COURSES
  }

  const mockBySlug = new Map(MOCK_COURSES.map(c => [c.slug, c]))
  return data.map(c => {
    const mock = mockBySlug.get(c.slug)
    if (!mock) return c
    const dbNonNull = Object.fromEntries(
      Object.entries(c).filter(([, v]) =>
        v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)
      )
    )
    return { ...mock, ...dbNonNull }
  })
}

export async function getHotels(): Promise<Hotel[]> {
  const { data, error } = await supabase
    .from('hotels')
    .select('*')
    .eq('active', true)
    .order('stars', { ascending: false })

  if (error) {
    console.error('getHotels error:', error.message)
    return []
  }
  return data ?? []
}

export async function getShops(): Promise<Shop[]> {
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .eq('active', true)
    .order('name', { ascending: true })

  if (error) {
    console.error('getShops error:', error.message)
    return []
  }
  return data ?? []
}

export async function getCourseBySlug(slug: string): Promise<(Course & { prices: CoursePrice[] }) | null> {
  const { data: course, error } = await supabase
    .from('courses')
    .select('*, photos:course_photos(url, alt, is_hero, position), onsite_hotel:hotels!onsite_hotel_id(*)')
    .eq('slug', slug)
    .eq('active', true)
    .single()

  if (error || !course) {
    const mock = MOCK_COURSES.find(c => c.slug === slug)
    return mock ? { ...mock, prices: [] } : null
  }

  const { data: prices } = await supabase
    .from('course_prices')
    .select('*')
    .eq('course_id', course.id)
    .eq('rate_type', 'visitor')
    .order('month')
    .order('time_slot')

  const mock = MOCK_COURSES.find(c => c.slug === slug)
  const dbNonNull = Object.fromEntries(
    Object.entries(course).filter(([k, v]) => {
      if (v === null || v === undefined) return false
      if (Array.isArray(v) && v.length === 0) return false
      // Always prefer DB onsite_hotel (joined) over mock — even if mock had one
      return true
    })
  )
  return {
    ...mock,
    ...dbNonNull,
    prices: prices ?? [],
  } as Course & { prices: CoursePrice[] }
}

export async function getHotelBySlug(slug: string): Promise<Hotel | null> {
  const { data, error } = await supabase
    .from('hotels')
    .select('*, photos:hotel_photos(url, alt, is_hero, position)')
    .eq('slug', slug)
    .eq('active', true)
    .single()

  if (error || !data) return null
  return data
}

/** The few hotel fields a package card needs. */
export async function getHotelsBySlugs(slugs: string[]): Promise<Pick<Hotel, 'slug' | 'name' | 'town' | 'stars' | 'lat' | 'lng' | 'gs_id'>[]> {
  const { data, error } = await supabase
    .from('hotels')
    .select('slug, name, town, stars, lat, lng, gs_id')
    .in('slug', slugs)
    .eq('active', true)

  if (error) {
    console.error('getHotelsBySlugs error:', error.message)
    return []
  }
  return data ?? []
}

// Hotels with their own page: the ones copied from GolferStays (resort hotels are added
// by the sitemap from RESORT_PAGES).
/** Slugs of active hotels with a page: every GolferStays stay, plus the given resort-page hotels. */
export async function getHotelPageSlugs(resortHotelSlugs: string[] = []): Promise<string[]> {
  const { data } = await supabase.from('hotels').select('slug, gs_id').eq('active', true)
  const resort = new Set(resortHotelSlugs)
  return (data ?? []).filter(h => h.gs_id || resort.has(h.slug as string)).map(h => h.slug as string)
}

// Hostels and campsites stay in the DB but are hidden from golf-trip suggestions by default
const HIDDEN_BY_DEFAULT_TYPES = '(hostel,camping)'

export async function getHotelsNear(lat: number, lng: number, radiusKm = 50, limit = 10): Promise<(Hotel & { distance_km: number })[]> {
  const { data, error } = await supabase
    .from('hotels')
    .select('*, services:hotel_services(service, detail, is_paid)')
    .eq('active', true)
    .not('accommodation_type', 'in', HIDDEN_BY_DEFAULT_TYPES)

  if (error || !data) return []

  return data
    .map(h => ({ ...h, distance_km: haversineKm(lat, lng, h.lat, h.lng) }))
    .filter(h => h.distance_km <= radiusKm)
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, limit)
}

export async function getShopsNear(lat: number, lng: number, n = 5, radiusKm = 50): Promise<(Shop & { distance_km: number })[]> {
  const { data, error } = await supabase
    .from('shops')
    .select('*')
    .eq('active', true)

  if (error || !data) return []

  return data
    .map(s => ({ ...s, distance_km: haversineKm(lat, lng, s.lat, s.lng) }))
    .filter(s => s.distance_km <= radiusKm)
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, n)
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function getAirports(): Promise<Airport[]> {
  const { data, error } = await supabase
    .from('airports')
    .select('*')
    .eq('active', true)
    .order('code')

  if (error || !data?.length) return FALLBACK_AIRPORTS
  return data
}

export async function getCoursesNear(lat: number, lng: number, excludeId: string, n = 3): Promise<(Course & { distanceKm: number })[]> {
  const { data, error } = await supabase
    .from('courses')
    .select('*, photos:course_photos(url, alt, is_hero, position)')
    .eq('active', true)

  // The course itself is dropped here, not in the query: one shared query is cached once,
  // instead of a separate copy of every course for each page.
  const source: Course[] = error || !data?.length ? MOCK_COURSES : data

  return source
    .filter(c => c.id !== excludeId)
    .map(c => ({ ...c, distanceKm: Math.round(haversineKm(lat, lng, c.lat, c.lng)) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, n)
}

export async function getAllCourseSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from('courses')
    .select('slug')
    .eq('active', true)

  if (data?.length) return data.map(c => c.slug)
  return MOCK_COURSES.map(c => c.slug)
}

// Active courses that have enough pricing data to warrant a standalone
// /courses/[slug]/green-fees page — a month-by-month visitor rate table,
// or at least a `price_from`.
export async function getCourseSlugsWithGreenFees(): Promise<string[]> {
  const { data: courses } = await supabase
    .from('courses')
    .select('id, slug, price_from')
    .eq('active', true)

  if (!courses?.length) {
    return MOCK_COURSES.filter(c => c.price_from != null).map(c => c.slug)
  }

  const { data: priceRows } = await supabase
    .from('course_prices')
    .select('course_id')
    .eq('rate_type', 'visitor')

  const priced = new Set((priceRows ?? []).map(r => r.course_id))
  return courses
    .filter(c => priced.has(c.id) || c.price_from != null)
    .map(c => c.slug)
}

export interface GreenFeeComparable {
  slug: string
  name: string
  town: string
  // Lowest visitor rate we can quote: cheapest standard month, else cheapest
  // twilight month (covers the twilight-only courses), else the course `price_from`.
  priceFrom: number
}

// Every course that has a /courses/[slug]/green-fees page, with a single
// comparable "from" price — used to list courses in a similar price bracket.
export async function getGreenFeeComparables(): Promise<GreenFeeComparable[]> {
  const { data: courses } = await supabase
    .from('courses')
    .select('id, slug, name, town, price_from')
    .eq('active', true)

  if (!courses?.length) {
    return MOCK_COURSES
      .filter(c => c.price_from != null)
      .map(c => ({ slug: c.slug, name: c.name, town: c.town, priceFrom: c.price_from as number }))
  }

  const { data: priceRows } = await supabase
    .from('course_prices')
    .select('course_id, price_eur, time_slot')
    .eq('rate_type', 'visitor')

  const standardMin = new Map<string, number>()
  const twilightMin = new Map<string, number>()
  for (const r of priceRows ?? []) {
    const bucket = r.time_slot === 'twilight' || r.time_slot === 'sunset' ? twilightMin : standardMin
    const cur = bucket.get(r.course_id)
    if (cur == null || r.price_eur < cur) bucket.set(r.course_id, r.price_eur)
  }

  const out: GreenFeeComparable[] = []
  for (const c of courses) {
    const price = standardMin.get(c.id) ?? twilightMin.get(c.id) ?? c.price_from
    if (price == null) continue
    out.push({ slug: c.slug, name: c.name, town: c.town, priceFrom: price })
  }
  return out
}

export interface VisitorPriceRange {
  // Lowest and highest standard visitor rate across the season (twilight-only courses
  // fall back to their twilight range, then to `price_from` with no upper bound).
  from: number
  to: number | null
  twilightFrom: number | null
}

// Season price range per course id — used to compare the courses on a town page.
export async function getVisitorPriceRanges(courses: Pick<Course, 'id' | 'price_from'>[]): Promise<Map<string, VisitorPriceRange>> {
  const { data: priceRows } = await supabase
    .from('course_prices')
    .select('course_id, price_eur, time_slot')
    .eq('rate_type', 'visitor')

  const standard = new Map<string, number[]>()
  const twilight = new Map<string, number[]>()
  for (const r of priceRows ?? []) {
    const bucket = r.time_slot === 'twilight' || r.time_slot === 'sunset' ? twilight : standard
    const list = bucket.get(r.course_id) ?? []
    list.push(r.price_eur)
    bucket.set(r.course_id, list)
  }

  const out = new Map<string, VisitorPriceRange>()
  for (const c of courses) {
    const std = standard.get(c.id)
    const tw = twilight.get(c.id)
    const twilightFrom = tw?.length ? Math.min(...tw) : null
    if (std?.length) out.set(c.id, { from: Math.min(...std), to: Math.max(...std), twilightFrom })
    else if (tw?.length) out.set(c.id, { from: Math.min(...tw), to: Math.max(...tw), twilightFrom: null })
    else if (c.price_from != null) out.set(c.id, { from: c.price_from, to: null, twilightFrom: null })
  }
  return out
}

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  const { data, error } = await supabase
    .from('shops')
    .select('*, course:courses(*)')
    .eq('slug', slug)
    .eq('active', true)
    .single()

  if (error || !data) return null
  return data
}

// Slug + last edit date of active courses / shops, for real <lastmod> dates in the sitemap.
export async function getCourseSitemapRows(): Promise<{ slug: string; updated_at: string | null }[]> {
  const { data } = await supabase.from('courses').select('slug, updated_at').eq('active', true)
  if (data?.length) return data
  return MOCK_COURSES.map(c => ({ slug: c.slug, updated_at: null }))
}

export async function getShopSitemapRows(): Promise<{ slug: string; updated_at: string | null }[]> {
  const { data } = await supabase.from('shops').select('slug, updated_at').eq('active', true).not('slug', 'is', null)
  return (data ?? []) as { slug: string; updated_at: string | null }[]
}

export async function getAllShopSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from('shops')
    .select('slug')
    .eq('active', true)
    .not('slug', 'is', null)

  return data?.map(s => s.slug as string) ?? []
}

/** A guide post without its article text, for lists and links. */
export type GuidePostSummary = Omit<GuidePost, 'content'>
const GUIDE_SUMMARY = 'id, title, slug, categories, excerpt, hero_image_url, hero_image_alt, published, created_at, updated_at'

export async function getPublishedGuidePosts(): Promise<GuidePostSummary[]> {
  const { data, error } = await supabase
    .from('guide_posts')
    .select(GUIDE_SUMMARY)
    .eq('published', true)
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return data
}

export async function getGuidePostBySlug(slug: string): Promise<GuidePost | null> {
  const { data, error } = await supabase
    .from('guide_posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .single()

  if (error || !data) return null
  return data
}

export async function getAllGuidePostSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from('guide_posts')
    .select('slug')
    .eq('published', true)

  return data?.map(p => p.slug as string) ?? []
}

export async function getRelatedGuidePosts(postId: string, categories: string[], limit = 3): Promise<GuidePostSummary[]> {
  if (categories.length === 0) return []

  const { data, error } = await supabase
    .from('guide_posts')
    .select(GUIDE_SUMMARY)
    .eq('published', true)
    .neq('id', postId)
    .overlaps('categories', categories)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error || !data) return []
  return data
}

// ---- Course reviews ----

// Approved reviews for one course (public view — no email/IP), newest round first.
export async function getApprovedReviews(courseId: string): Promise<CourseReview[]> {
  const { data, error } = await supabase
    .from('course_reviews_public')
    .select('*')
    .eq('course_id', courseId)
    .order('played_month', { ascending: false })
    .order('approved_at', { ascending: false })

  if (error) {
    console.error('getApprovedReviews error:', error.message)
    return []
  }
  return (data ?? []) as CourseReview[]
}

// Slugs of courses with at least `min` approved reviews (their reviews page is indexable).
export async function getCourseSlugsWithReviews(min = 1): Promise<string[]> {
  const { data, error } = await supabase
    .from('courses')
    .select('slug, review_count')
    .eq('active', true)
    .gte('review_count', min)

  if (error) return []
  return (data ?? []).map(c => c.slug)
}
