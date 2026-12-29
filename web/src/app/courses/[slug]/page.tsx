import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import { getCourseBySlug, getAllCourseSlugs, getHotelsNear, getAirports, getCoursesNear, getShopsNear, getApprovedReviews } from '@/lib/queries'
import { RESORT_PAGES, resortSlugForCourse } from '@/lib/resorts'
import { TOWN_PAGES } from '@/lib/towns'
import { summarizePrices } from '@/lib/prices'
import { pickTitle, pickDescription, withSiteName, shortTown } from '@/lib/seo'
import { summarizeReviews, sortReviews, MIN_REVIEWS_TO_INDEX } from '@/lib/reviews'
import { ReviewStars } from '@/components/ReviewStars'
import { ReviewCard } from '@/components/ReviewCard'
import { ReviewPromptHero, ReviewPromptBar } from '@/components/ReviewPrompt'
import { CoursePriceTable } from '@/components/CoursePriceTable'
import { CourseBuggies } from '@/components/CourseBuggies'
import { CourseWalking } from '@/components/CourseWalking'
import { getWalkingInfo } from '@/data/walking'
import { getPaceInfo } from '@/data/pace'
import { CoursePace } from '@/components/CoursePace'
import { CoursePractice } from '@/components/CoursePractice'
import { getPracticeGround } from '@/data/practice'
import { MOCK_COURSES } from '@/data/courses'
import { tripCostGuideFor } from '@/data/tripCostGuides'
import { COURSE_RATINGS, slopeRange } from '@/data/course-ratings'
import { SCORECARDS } from '@/data/scorecards'
import { HOLE_GUIDES } from '@/data/hole-guides'
import { academyForCourse, PRICE_STATUS_LABEL } from '@/data/academies'
import { applyBuggyFacts, getBuggyInfo } from '@/data/buggies'
import { TeeTimeButtons } from '@/components/TeeTimeButtons'
import { CourseStatusNotice } from '@/components/CourseStatusNotice'
import { getCourseStatus, isUnbookable } from '@/data/course-status'
import { CourseMapImage } from '@/components/CourseMapImage'
import { CourseNav } from '@/components/CourseNav'
import { SiteHeader } from '@/components/SiteHeader'
import { ShareButtons } from '@/components/ShareButtons'
import { PackagesSection } from '@/components/PackagesSection'
import { packagesForCourse } from '@/data/packages'
import { NearbyHotels } from '@/components/NearbyHotels'
import { pageHotelsFirst, toHotelListItem } from '@/lib/hotels'
import { hotelAffiliateUrl } from '@/lib/affiliate'
import { handicapRule, handicapRuleLabel } from '@/lib/handicap'
import { difficultyText } from '@/lib/difficulty'
import { Goal, ShoppingBag, UtensilsCrossed, BedDouble, User, Store, PlaneLanding, Car, CarTaxiFront, Flag, Hash, Ruler, Award, Gauge, CircleDot, GraduationCap } from 'lucide-react'

import type { Airport } from '@/types/database'
import { faroDistance } from '@/lib/distance'
import { img, heroSrcSet } from '@/lib/img'

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function airportDistances(lat: number, lng: number, airports: Airport[]) {
  return airports.map(ap => {
    const straightKm = haversineKm(lat, lng, ap.lat, ap.lng)
    const faro       = ap.code === 'FAO' ? faroDistance(lat, lng) : null
    const roadKm     = faro ? faro.km : Math.round(straightKm * ap.road_factor)
    const minutes    = faro ? faro.mins : Math.round((roadKm / ap.avg_speed_kmh) * 60)
    const hours      = Math.floor(minutes / 60)
    const mins       = minutes % 60
    const time       = hours > 0 ? `${hours}h ${mins > 0 ? `${mins} min` : ''}`.trim() : `${mins} min`
    return { ...ap, roadKm, time }
  })
}

// Everything within 15 km (30 km where the area is sparse): the course's own hotel at
// the top, then hotels with their own page, then the rest, each group closest first.
const NEARBY_HOTEL_RADIUS_KM = 15
const SPARSE_AREA_RADIUS_KM = 30
const MIN_NEARBY_HOTELS = 5

async function getNearbyHotels(lat: number, lng: number, onsiteHotelId: string | null | undefined) {
  let hotels = await getHotelsNear(lat, lng, NEARBY_HOTEL_RADIUS_KM, 200)
  if (hotels.length < MIN_NEARBY_HOTELS) hotels = await getHotelsNear(lat, lng, SPARSE_AREA_RADIUS_KM, 200)
  return pageHotelsFirst(hotels.map(toHotelListItem), onsiteHotelId)
}

const PEXELS_FALLBACK = 'https://images.pexels.com/photos/6048946/pexels-photo-6048946.jpeg?auto=compress&cs=tinysrgb&w=1400&h=600&fit=crop'

// Pre-generate static pages for all courses
export async function generateStaticParams() {
  const slugs = await getAllCourseSlugs()
  return slugs.map(slug => ({ slug }))
}

const SITE_URL = 'https://www.algarvegolfmap.com'

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params
  const course = await getCourseBySlug(slug)
  if (!course) return {}

  const town = shortTown(course.town)
  const nameHasTown = course.name.toLowerCase().includes(town.toLowerCase())
  // People search "<name> golf course", so make sure the title says it once (no "Golf Golf" / "Course Course").
  const lower = course.name.toLowerCase()
  const courseName = lower.endsWith(' course') ? course.name
    : lower.endsWith(' golf') ? `${course.name} Course`
    : lower.includes('golf') ? course.name
    : `${course.name} Golf Course`
  const mapName = courseName.toLowerCase().endsWith(' course') ? `${courseName} Map` : `${courseName} Course Map`
  // Closed or private courses: say so in the title, since people search "is <course> open".
  const status = getCourseStatus(course.slug)
  const statusInTitle = status && (status.kind === 'closed' || status.kind === 'private')
  const title = statusInTitle
    ? pickTitle([`${courseName}: ${status.badge}`, courseName])
    : pickTitle(course.course_map_url
    ? [
        ...(nameHasTown ? [] : [`${mapName} & Guide, ${town}`]),
        `${mapName} & Guide`,
        mapName,
      ]
    : [
        ...(nameHasTown ? [] : [`${courseName}, ${town}: Guide & Prices`]),
        `${courseName}: Guide & Prices`,
        `${courseName} Guide`,
      ])

  const s = summarizePrices(applyBuggyFacts(course.slug, course.prices ?? []))
  const priceFrom = s.primary?.min ?? course.price_from
  const layout = [course.holes && `${course.holes}-hole`, course.par && `par-${course.par}`].filter(Boolean).join(', ')
  const intro = `${nameHasTown ? course.name : `${course.name}, ${town}`}${layout ? `: ${layout} course` : ''}`
  const extras = `${course.course_map_url ? 'Course map, g' : 'G'}reen fees${priceFrom != null ? ` from €${priceFrom}` : ''}, facilities and hotels nearby.`
  const description = statusInTitle
    ? pickDescription([`${status.headline}. ${status.detail}`, status.detail, `${status.headline}. ${status.detail.split('. ')[0]}.`])
    : pickDescription([
    ...(course.designer ? [`${intro} by ${course.designer}. ${extras}`] : []),
    `${intro}. ${extras}`,
    `${intro}.`,
  ])

  const heroPhoto = course.photos?.find(p => p.is_hero)
  const ogImages = heroPhoto
    ? [{ url: heroPhoto.url, width: 1400, height: 600, alt: `${course.name} golf course in the Algarve` }]
    : [{ url: '/og-default.jpg', width: 1200, height: 630, alt: 'Algarve Golf Map' }]

  const canonicalUrl = `${SITE_URL}/courses/${slug}`

  return {
    title: withSiteName(title),
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Algarve Golf Map',
      locale: 'en_GB',
      type: 'website',
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImages.map(i => i.url),
    },
  }
}


export default async function CoursePage(
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const course = await getCourseBySlug(slug)
  if (!course) notFound()

  const [hotels, airportList, nearbyCourses, nearbyShops, approvedReviews] = await Promise.all([
    getNearbyHotels(course.lat, course.lng, course.onsite_hotel_id),
    getAirports(),
    getCoursesNear(course.lat, course.lng, course.id, 5),
    getShopsNear(course.lat, course.lng, 5),
    getApprovedReviews(course.id),
  ])
  const reviewSummary = summarizeReviews(approvedReviews)
  const latestReviews = sortReviews(approvedReviews).slice(0, 2)
  const airports = airportDistances(course.lat, course.lng, airportList).sort((a, b) => a.roadKm - b.roadKm)

  const priceSummary = summarizePrices(applyBuggyFacts(course.slug, course.prices))
  const buggyInfo = getBuggyInfo(course.slug)
  const walkingInfo = getWalkingInfo(course.slug)
  const paceInfo = getPaceInfo(course.slug)
  const practiceGround = getPracticeGround(course.slug)
  const courseStatus = getCourseStatus(course.slug)
  const unbookable = isUnbookable(course.slug)
  const showGreenFeesLink = !unbookable && (priceSummary.hasPrices || course.price_from != null)
  const websiteWithUtm = course.website
    ? (course.website.includes('?') ? `${course.website}&utm_source=algarvegolfmap.com` : `${course.website}?utm_source=algarvegolfmap.com`)
    : null

  const resortSlug = resortSlugForCourse(course.slug)
  const resort = resortSlug ? RESORT_PAGES.find(r => r.slug === resortSlug) ?? null : null
  const zonePage = TOWN_PAGES.find(t => t.towns.includes(course.town ?? '')) ?? null

  const facilities = [
    { label: 'Driving range',  active: course.driving_range },
    { label: 'Pro shop',       active: course.pro_shop },
    { label: 'Restaurant',     active: course.restaurant },
    { label: 'Caddie service', active: course.caddie_service },
    { label: 'Club hire',      active: course.offers_rental },
  ].filter(f => f.active)

  // JSON-LD structured data
  const heroPhotoUrl = course.photos?.find(p => p.is_hero)?.url
  const allPhotoUrls = course.photos?.map(p => p.url) ?? []

  const amenityFeatures = [
    course.driving_range  && { '@type': 'LocationFeatureSpecification', name: 'Driving Range',  value: true },
    course.putting_green  && { '@type': 'LocationFeatureSpecification', name: 'Putting Green',  value: true },
    course.golf_academy   && { '@type': 'LocationFeatureSpecification', name: 'Golf Academy',   value: true },
    course.pro_shop       && { '@type': 'LocationFeatureSpecification', name: 'Pro Shop',       value: true },
    course.restaurant     && { '@type': 'LocationFeatureSpecification', name: 'Restaurant',     value: true },
    course.caddie_service && { '@type': 'LocationFeatureSpecification', name: 'Caddie Service', value: true },
    course.offers_rental  && { '@type': 'LocationFeatureSpecification', name: 'Club Hire',      value: true },
  ].filter(Boolean)

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['GolfCourse', 'SportsActivityLocation'],
    name: course.name,
    description: course.blurb ?? `Golf course in ${course.town}, Algarve, Portugal. ${course.holes} holes, par ${course.par}.`,
    url: `${SITE_URL}/courses/${course.slug}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: course.town,
      addressRegion: 'Algarve',
      addressCountry: 'PT',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: course.lat,
      longitude: course.lng,
    },
    ...(course.website    && { sameAs: course.website }),
    ...(course.phone      && { telephone: course.phone }),
    ...(course.price_from && !unbookable && { priceRange: `From €${course.price_from}` }),
    ...(heroPhotoUrl      && { image: allPhotoUrls.length > 1 ? allPhotoUrls : heroPhotoUrl }),
    ...(course.designer   && { architect: { '@type': 'Person', name: course.designer } }),
    ...(course.year_opened && { foundingDate: String(course.year_opened) }),
    numberOfHoles: course.holes,
    ...(course.par        && { courseLength: course.length_meters ? `${course.length_meters}m` : undefined }),
    ...(amenityFeatures.length > 0 && { amenityFeature: amenityFeatures }),
    currenciesAccepted: 'EUR',
    touristType: 'Golf Tourists',
    ...(reviewSummary.count >= MIN_REVIEWS_TO_INDEX && reviewSummary.overall != null && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: reviewSummary.overall,
        reviewCount: reviewSummary.count,
        bestRating: 5,
        worstRating: 1,
      },
    }),
    ...(resort && {
      isPartOf: {
        '@type': 'Resort',
        name: `${resort.label} Golf Resort`,
        url: `${SITE_URL}/golf-resorts/${resort.slug}`,
      },
    }),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/<\//g, '<\\/') }}
      />

      <div style={{ minHeight: '100vh', background: '#f9f9f9', fontFamily: 'var(--font-body)' }}>

        <SiteHeader showBackToMap />
        <ReviewPromptBar slug={slug} courseName={course.name} />

        {/* Hero */}
        <div style={{ position: 'relative', height: 420, background: '#d4e6c3', overflow: 'hidden' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img(course.photos?.find(p => p.is_hero)?.url ?? PEXELS_FALLBACK, 1600)}
            srcSet={heroSrcSet(course.photos?.find(p => p.is_hero)?.url ?? PEXELS_FALLBACK)}
            sizes="100vw"
            alt={course.photos?.find(p => p.is_hero)
              ? (course.photos.find(p => p.is_hero)!.alt ?? `${course.name} golf course in ${shortTown(course.town)}, Algarve`)
              : 'Golf course in the Algarve'}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to top, rgba(0,0,0,.65) 0%, rgba(0,0,0,.1) 60%)',
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            padding: '32px 32px 28px',
            maxWidth: 900, margin: '0 auto',
          }}>
            {/* Tags */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {course.tags.map(tag => (
                <span key={tag} style={{
                  fontSize: 11, fontWeight: 600, padding: '3px 10px',
                  borderRadius: 12, background: 'rgba(255,255,255,.2)',
                  color: '#fff', backdropFilter: 'blur(4px)',
                  letterSpacing: '.04em', textTransform: 'uppercase',
                }}>
                  {tag}
                </span>
              ))}
            </div>
            <h1 style={{ fontSize: 36, fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.15 }}>
              {course.name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15, color: 'rgba(255,255,255,.85)' }}>
                📍 {course.town}, Algarve
              </span>
              {resort && (
                <a
                  href={`/golf-resorts/${resort.slug}`}
                  style={{
                    fontSize: 13, fontWeight: 600, color: '#fff',
                    background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(4px)',
                    padding: '4px 12px', borderRadius: 12, textDecoration: 'none',
                  }}
                >
                  Part of {resort.label} Golf Resort →
                </a>
              )}
            </div>
            <ReviewPromptHero slug={slug} />
          </div>
        </div>

        {/* Section nav */}
        <CourseNav sections={[
          ...(course.blurb ? [{ id: 'about', label: 'About' }] : []),
          { id: 'facilities', label: 'Facilities' },
          { id: 'nearby-hotels', label: 'Nearby Hotels' },
          ...(!unbookable && packagesForCourse(course.slug).length ? [{ id: 'golf-packages', label: 'Packages' }] : []),
          { id: 'getting-there', label: 'Getting There' },
          ...(practiceGround ? [{ id: 'practice', label: 'Practice' }] : []),
          ...(academyForCourse(course.slug) ? [{ id: 'academy', label: 'Golf Academy' }] : []),
          ...(course.onsite_hotel ? [{ id: 'onsite-hotel', label: 'On-site Hotel' }] : []),
          ...(course.dress_code ? [{ id: 'dress-code', label: 'Dress Code' }] : []),
          ...(walkingInfo ? [{ id: 'walking', label: 'Walking' }] : []),
          ...(paceInfo ? [{ id: 'pace-of-play', label: 'Pace of Play' }] : []),
          ...(buggyInfo ? [{ id: 'buggies', label: 'Buggies' }] : []),
          { id: 'reviews', label: 'Reviews' },
          { id: 'course-map', label: 'Course Map' },
          { id: 'nearby-courses', label: 'Nearby Courses' },
          { id: 'nearby-shops', label: 'Nearby Shops' },
        ]} />

        {/* Content */}
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>

          {courseStatus && <CourseStatusNotice status={courseStatus} />}

          {/* Quick stats */}
          {(() => {
            const hcpValue = (() => {
              const m = course.handicap_required_men
              const l = course.handicap_required_ladies
              if (m != null && l != null) return `Men ${m}  ·  Ladies ${l}`
              if (m != null) return `Men ${m}`
              if (l != null) return `Ladies ${l}`
              return handicapRuleLabel(handicapRule(course))
            })()
            const stats = [
              { label: 'Holes',      value: `${course.holes}`,                                                          icon: <Flag size={15} strokeWidth={1.8} /> },
              { label: 'Par',        value: course.par != null ? `${course.par}` : '—',                                 icon: <Hash size={15} strokeWidth={1.8} /> },
              { label: 'Distance',   value: course.length_meters != null ? `${course.length_meters.toLocaleString()} m` : '—', icon: <Ruler size={15} strokeWidth={1.8} /> },
              { label: 'Max HCP',    value: hcpValue ?? '—',                                                            icon: <Award size={15} strokeWidth={1.8} /> },
              { label: 'Slope (back tees)', value: course.slope_rating != null ? `${course.slope_rating}` : '—',               icon: <Gauge size={15} strokeWidth={1.8} /> },
              { label: 'Difficulty', value: difficultyText(course) ?? '—',              icon: <Gauge size={15} strokeWidth={1.8} /> },
            ]
            const slopes = COURSE_RATINGS[slug] ? slopeRange(slug, 'men') : null
            return (
              <div style={{ margin: '28px 0' }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 1, background: '#ebebeb',
                  border: '1px solid #ebebeb', borderRadius: 16,
                  overflow: 'hidden',
                }}>
                  {stats.map(({ label, value, icon }) => (
                    <div key={label} style={{ background: '#fff', padding: '12px 12px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 5, color: '#b0b0b0' }}>
                        {icon}
                        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase' }}>{label}</span>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#222', lineHeight: 1.2 }}>{value}</div>
                    </div>
                  ))}
                </div>
                {slopes && (
                  <div style={{ marginTop: 10, fontSize: 13, color: '#6a6a6a', textAlign: 'center' }}>
                    {slopes.min === slopes.max ? `Men's slope ${slopes.max}` : `Men's slope ${slopes.min}–${slopes.max} depending on tees`}
                    {' · '}
                    <Link href={`/courses/${slug}/slope-rating`} style={{ color: '#2B6090', fontWeight: 600, textDecoration: 'none' }}>
                      See ratings for every tee →
                    </Link>
                  </div>
                )}
                {SCORECARDS[slug] && (
                  <div style={{ marginTop: slopes ? 6 : 10, fontSize: 13, color: '#6a6a6a', textAlign: 'center' }}>
                    Par, stroke index and length of every hole ·{' '}
                    <Link href={`/courses/${slug}/scorecard`} style={{ color: '#2B6090', fontWeight: 600, textDecoration: 'none' }}>
                      See the {course.name} scorecard →
                    </Link>
                  </div>
                )}
                {HOLE_GUIDES[slug] && (
                  <div style={{ marginTop: slopes || SCORECARDS[slug] ? 6 : 10, fontSize: 13, color: '#6a6a6a', textAlign: 'center' }}>
                    What each hole looks like and how to play it ·{' '}
                    <Link href={`/courses/${slug}/hole-by-hole`} style={{ color: '#2B6090', fontWeight: 600, textDecoration: 'none' }}>
                      {course.name} hole by hole →
                    </Link>
                  </div>
                )}
              </div>
            )
          })()}

          {/* Two-column layout */}
          <div className="course-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>

            {/* Left column */}
            <div>
              {/* Blurb */}
              {course.blurb && (
                <section id="about" style={{ marginBottom: 32 }}>
                  <h2 style={sectionTitle}>About</h2>
                  <p style={{ fontSize: 17, lineHeight: 1.7, color: '#333', margin: 0 }}>
                    {course.blurb}
                  </p>
                </section>
              )}

              {/* Designer / year */}
              {(course.designer || course.year_opened) && (
                <p style={{ fontSize: 13, color: '#888', margin: '0 0 32px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {course.designer && <span>Designed by <strong style={{ color: '#555' }}>{course.designer}</strong></span>}
                  {course.designer && course.year_opened && <span>·</span>}
                  {course.year_opened && <span>Opened <strong style={{ color: '#555' }}>{course.year_opened}</strong></span>}
                </p>
              )}

              {/* Facilities */}
              <section id="facilities" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Facilities</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  {[
                    { icon: <Goal size={28} strokeWidth={1.8} />,            label: 'Driving Range',  active: course.driving_range },
                    { icon: <CircleDot size={28} strokeWidth={1.8} />,       label: 'Putting Green',  active: course.putting_green },
                    { icon: <GraduationCap size={28} strokeWidth={1.8} />,   label: 'Golf Academy',   active: course.golf_academy },
                    { icon: <ShoppingBag size={28} strokeWidth={1.8} />,     label: 'Pro Shop',       active: course.pro_shop },
                    { icon: <UtensilsCrossed size={28} strokeWidth={1.8} />, label: 'Restaurant',     active: course.restaurant },
                    { icon: <BedDouble size={28} strokeWidth={1.8} />,       label: 'On-site Hotel',  active: !!course.onsite_hotel },
                    { icon: <User size={28} strokeWidth={1.8} />,            label: 'Caddie Service', active: course.caddie_service },
                    { icon: <Store size={28} strokeWidth={1.8} />,           label: 'Club Hire',      active: course.offers_rental },
                  ].sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0)).map(f => (
                    <FacilityCard key={f.label} icon={f.icon} label={f.label} active={f.active} />
                  ))}
                </div>
                {course.offers_rental && course.rental_price_per_round != null && (
                  <p style={{ fontSize: 13, color: '#444', marginTop: 10 }}>
                    Club hire from <strong>€{course.rental_price_per_round}</strong> / round
                    {course.rental_brands.length > 0 && ` · ${course.rental_brands.join(', ')}`}
                  </p>
                )}
              </section>

              {/* Nearby Hotels */}
              {hotels.length > 0 && (
                <section id="nearby-hotels" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Nearby Hotels</h2>
                  <NearbyHotels hotels={hotels} onsiteHotelId={course.onsite_hotel_id ?? null} />
                  <a
                    href={hotelAffiliateUrl(`https://www.booking.com/searchresults.html?ss=${encodeURIComponent('hotels near ' + course.name)}`, course)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-hotel-click="course_hotel_search"
                    style={{
                      display: 'block', textAlign: 'center', marginTop: 14,
                      padding: '12px 0', borderRadius: 12,
                      border: '1.5px solid #2B6090', color: '#2B6090',
                      fontSize: 14, fontWeight: 600, textDecoration: 'none',
                      background: '#eef7f2',
                    }}
                  >
                    Search all hotels near {course.town} →
                  </a>
                </section>
              )}

              {!unbookable && (
                <PackagesSection
                  packages={packagesForCourse(course.slug)}
                  title={`Golf packages with ${course.name}`}
                  source="course_page"
                  showHotel
                />
              )}

              {/* Getting There */}
              <section id="getting-there" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Getting There</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {airports.map(ap => (
                    <div key={ap.code} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', borderRadius: 12,
                      border: '1px solid #ebebeb', background: '#fff',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: '#f4f4f4', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#222',
                        }}>
                          <PlaneLanding size={15} strokeWidth={1.8} />
                        </div>
                        <div>
                          <span style={{ fontSize: 14, fontWeight: 600, color: '#222' }}>{ap.city}</span>
                          <span style={{
                            marginLeft: 7, fontSize: 10, fontWeight: 700, color: '#888',
                            background: '#f4f4f4', borderRadius: 5, padding: '1px 5px',
                            letterSpacing: '.04em',
                          }}>{ap.code}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#222' }}>{ap.roadKm} km</span>
                        <span style={{ fontSize: 13, color: '#888', marginLeft: 8 }}>{ap.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                  {[
                    { partner: 'booking_cars', href: hotelAffiliateUrl('https://www.booking.com/cars'), label: 'Compare car hire prices', icon: <Car size={14} strokeWidth={1.8} /> },
                    { partner: 'booking_taxi', href: hotelAffiliateUrl('https://www.booking.com/taxi'), label: 'Check transfer prices',   icon: <CarTaxiFront size={14} strokeWidth={1.8} /> },
                  ].map(l => (
                    <a
                      key={l.partner}
                      href={l.href}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      data-transport-click={l.partner}
                      data-course-name={course.name}
                      style={{
                        flex: '1 1 200px', boxSizing: 'border-box',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        padding: '7px 14px', borderRadius: 8,
                        background: '#fff', color: '#2B6090', border: '1.5px solid #cfdcea',
                        fontSize: 13, fontWeight: 600, textDecoration: 'none',
                      }}
                    >
                      {l.icon}{l.label} ↗
                    </a>
                  ))}
                </div>
              </section>

              {practiceGround && (
                <CoursePractice
                  ground={practiceGround}
                  courseSlug={course.slug}
                  courseName={course.name}
                  courseNames={Object.fromEntries(MOCK_COURSES.map(c => [c.slug, c.name]))}
                />
              )}

              {/* Golf academy summary → full academy page */}
              {(() => {
                const academy = academyForCourse(course.slug)
                if (!academy) return null
                return (
                  <section id="academy" style={{ marginBottom: 36 }}>
                    <h2 style={sectionTitle}>Golf Academy</h2>
                    <Link href={`/golf-academies/${academy.slug}`} style={{
                      display: 'block', padding: '16px 18px', borderRadius: 14,
                      border: '1px solid #ebebeb', background: '#fff', textDecoration: 'none',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 16, color: '#222' }}>{academy.name}</strong>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#222' }}>
                          {academy.lessonFrom ? `Lessons from €${academy.lessonFrom.price} / ${academy.lessonFrom.duration}` : 'Price on request'}
                        </span>
                      </div>
                      <p style={{ fontSize: 14.5, color: '#555', margin: '8px 0 0', lineHeight: 1.6 }}>{academy.tagline}</p>
                      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10, fontSize: 12.5, color: '#6a6a6a' }}>
                        {academy.beginnerProgramme && <span>✓ Beginner programme</span>}
                        {academy.juniors && <span>✓ Junior lessons</span>}
                        {academy.lessonFrom && academy.priceStatus !== 'current' && <span>{PRICE_STATUS_LABEL[academy.priceStatus]}</span>}
                      </div>
                      <div style={{ marginTop: 12, fontSize: 14, fontWeight: 600, color: '#2B6090' }}>See the full academy page →</div>
                    </Link>
                  </section>
                )
              })()}

              {/* On-site Hotel */}
              {course.onsite_hotel && (
                <section id="onsite-hotel" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>On-site Hotel</h2>
                  <div style={{ borderRadius: 16, border: '1.5px solid #e8e8e8', overflow: 'hidden' }}>
                    {/* Header */}
                    <div style={{
                      padding: '20px 22px 16px',
                      borderBottom: '1px solid #f0f0f0',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12,
                    }}>
                      <div>
                        <div style={{ fontSize: 17, fontWeight: 700, color: '#222', lineHeight: 1.3 }}>
                          {course.onsite_hotel.name}
                        </div>
                        {course.onsite_hotel.stars && (
                          <div style={{ marginTop: 4, display: 'flex', gap: 2 }}>
                            {Array.from({ length: course.onsite_hotel.stars }).map((_, i) => (
                              <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill="#f4b942" stroke="none">
                                <path d="M12 2l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.8 6.1 20.8l1.2-6.6L2.5 9l6.6-.9z"/>
                              </svg>
                            ))}
                          </div>
                        )}
                      </div>
                      {course.onsite_hotel.price_from && (
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 11, color: '#888', marginBottom: 2 }}>From</div>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#222' }}>€{course.onsite_hotel.price_from}</div>
                          <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>/night</div>
                        </div>
                      )}
                    </div>
                    {/* Description */}
                    {course.onsite_hotel.description && (
                      <div style={{ padding: '16px 22px', borderBottom: '1px solid #f0f0f0' }}>
                        <p style={{ fontSize: 14, lineHeight: 1.65, color: '#444', margin: 0 }}>
                          {course.onsite_hotel.description}
                        </p>
                      </div>
                    )}
                    {/* Amenities */}
                    {course.onsite_hotel.amenities.length > 0 && (
                      <div style={{ padding: '14px 22px', borderBottom: course.onsite_hotel.website || course.onsite_hotel.gs_id ? '1px solid #f0f0f0' : 'none' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px' }}>
                          {course.onsite_hotel.amenities.map(a => (
                            <span key={a} style={{ fontSize: 12.5, color: '#555', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span style={{ color: '#22a06b', fontWeight: 700, fontSize: 13 }}>✓</span> {a}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* CTA */}
                    {(course.onsite_hotel.website || course.onsite_hotel.gs_id) && (
                      <div style={{ padding: '14px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 20px' }}>
                        {course.onsite_hotel.gs_id && (
                          <a
                            href={`/hotels/${course.onsite_hotel.slug}`}
                            style={{
                              display: 'inline-block', padding: '8px 14px', borderRadius: 8,
                              background: '#2B6090', color: '#fff', fontSize: 13.5, fontWeight: 600, textDecoration: 'none',
                            }}
                          >
                            View hotel →
                          </a>
                        )}
                        {course.onsite_hotel.website && <a
                          href={course.onsite_hotel.website.includes('?') ? `${course.onsite_hotel.website}&utm_source=algarvegolfmap.com` : `${course.onsite_hotel.website}?utm_source=algarvegolfmap.com`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            fontSize: 13.5, fontWeight: 600, color: '#2B6090',
                            textDecoration: 'none',
                          }}
                        >
                          Visit hotel website ↗
                        </a>}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Dress Code */}
              {course.dress_code && (
                <section id="dress-code" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Dress Code</h2>
                  <p style={{ fontSize: 17, lineHeight: 1.7, color: '#333', margin: 0 }}>
                    {course.dress_code}
                  </p>
                </section>
              )}

              {walkingInfo && <CourseWalking info={walkingInfo} />}

              {paceInfo && <CoursePace info={paceInfo} />}

              {buggyInfo && <CourseBuggies info={buggyInfo} phone={course.phone} />}

              {(() => {
                const tripGuide = tripCostGuideFor(course.slug)
                return (
                  <section id="trip-cost" style={{ marginBottom: 36 }}>
                    <h2 style={sectionTitle}>Planning a golf trip?</h2>
                    <p style={{ fontSize: 17, lineHeight: 1.7, color: '#333', margin: 0 }}>
                      See{' '}
                      <Link href={tripGuide.href} style={{ color: '#2B6090', fontWeight: 600 }}>
                        how much a golf trip to {tripGuide.place} costs
                      </Link>{' '}
                      if you book it yourself, with month-by-month totals and example hotels.
                    </p>
                  </section>
                )
              })()}

              {/* Prices & Booking — mobile only (desktop shows in right column) */}
              <section className="course-booking-mobile" id="booking" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Prices & Booking</h2>
                {unbookable && courseStatus && (
                  <p style={{ fontSize: 15, lineHeight: 1.6, color: '#444', margin: 0 }}>
                    {courseStatus.kind === 'closed'
                      ? `${course.name} is closed, so there are no green fees or tee times to book right now.`
                      : `${course.name} is not open to the public, so it does not sell green fees to visitors.`}
                  </p>
                )}
                {!unbookable && course.price_from != null && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 12, color: '#6a6a6a' }}>From</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                      <span style={{ fontSize: 34, fontWeight: 800, color: '#222' }}>€{course.price_from}</span>
                      <span style={{ fontSize: 14, color: '#6a6a6a' }}>/ round</span>
                    </div>
                  </div>
                )}
                {!unbookable && priceSummary.hasPrices && <CoursePriceTable summary={priceSummary} />}
                {!unbookable && <TeeTimeButtons
                  bookingUrl={course.booking_url}
                  websiteUrl={websiteWithUtm}
                  phone={course.phone}
                  courseName={course.name}
                  source="course_page_mobile"
                />}
                {showGreenFeesLink && (
                  <Link href={`/courses/${slug}/green-fees`} style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 13, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
                    See full green fee breakdown →
                  </Link>
                )}
              </section>

              {/* Reviews */}
              <section id="reviews" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Reviews</h2>
                {reviewSummary.count > 0 && reviewSummary.overall != null ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                      <span style={{ fontSize: 30, fontWeight: 800, color: '#222', lineHeight: 1 }}>{reviewSummary.overall}</span>
                      <ReviewStars value={reviewSummary.overall} size={17} />
                      <span style={{ fontSize: 14, color: '#6a6a6a' }}>
                        {reviewSummary.count} review{reviewSummary.count === 1 ? '' : 's'}
                        {reviewSummary.recommendPct != null && ` · ${reviewSummary.recommendPct}% recommend`}
                      </span>
                    </div>
                    {reviewSummary.recent && (
                      <p style={{ fontSize: 14, color: '#444', margin: '0 0 14px', lineHeight: 1.6 }}>
                        Recent condition ({reviewSummary.recent.rangeLabel}):{' '}
                        {reviewSummary.recent.condition.map((c, i) => (
                          <span key={c.key}>{i > 0 && ' · '}{c.label} <strong>{c.average}/5</strong></span>
                        ))}
                      </p>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {latestReviews.map(r => <ReviewCard key={r.id} review={r} clampLines={4} />)}
                    </div>
                    <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 14 }}>
                      <Link href={`/courses/${slug}/reviews`} style={{ fontSize: 14, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
                        Read all {reviewSummary.count} review{reviewSummary.count === 1 ? '' : 's'} →
                      </Link>
                      <Link href={`/courses/${slug}/reviews/write`} style={{ fontSize: 14, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
                        Write a review
                      </Link>
                    </div>
                  </>
                ) : (
                  <div style={{
                    padding: '22px 20px', borderRadius: 14,
                    border: '1px solid #ebebeb', background: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap',
                  }}>
                    <span style={{ fontSize: 14.5, color: '#444', lineHeight: 1.6, flex: '1 1 260px' }}>
                      No reviews yet. Played {course.name} recently? Tell other golfers how the course was playing.
                    </span>
                    <Link href={`/courses/${slug}/reviews/write`} style={{
                      padding: '11px 18px', borderRadius: 12, background: '#2B6090', color: '#fff',
                      fontSize: 14, fontWeight: 700, textDecoration: 'none', flexShrink: 0,
                    }}>
                      Write a review
                    </Link>
                  </div>
                )}
              </section>

              {/* Course Map */}
              <section id="course-map" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Course Map</h2>
                {course.course_map_url ? (
                  <CourseMapImage
                    src={course.course_map_url}
                    alt={`${course.name} course map`}
                  />
                ) : (
                  <div style={{
                    padding: '28px 20px', borderRadius: 14,
                    border: '1px solid #ebebeb', background: '#fafafa',
                    textAlign: 'center', color: '#8a8a8a', fontSize: 14,
                  }}>
                    Map not available
                  </div>
                )}
              </section>

              {/* Nearby Courses */}
              {nearbyCourses.length > 0 && (
                <section id="nearby-courses" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Nearby Courses</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {nearbyCourses.map(n => (
                      <Link key={n.id} href={`/courses/${n.slug}`} style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '14px 16px', borderRadius: 14,
                        border: '1px solid #ebebeb', background: '#fff',
                        textDecoration: 'none', gap: 12,
                      }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            ⛳ {n.name}
                          </div>
                          <div style={{ fontSize: 12, color: '#6a6a6a', marginTop: 3 }}>
                            {n.town} · {n.holes} holes · par {n.par}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#222' }}>{n.distanceKm} km away</div>
                          {n.price_from != null && (
                            <div style={{ fontSize: 12, color: '#6a6a6a' }}>from €{n.price_from}</div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* Town page link */}
              {zonePage && (
                <Link href={`/${zonePage.slug}/golf-courses`} style={{
                  display: 'block', marginBottom: 36,
                  padding: '14px 16px', borderRadius: 14, background: '#f2f7fb',
                  border: '1px solid #d6e6f2', color: '#2B6090', fontSize: 14, fontWeight: 600,
                  textDecoration: 'none',
                }}>
                  All golf courses in {zonePage.label}: green fees compared, where to stay &amp; FAQs →
                </Link>
              )}

              {/* Nearby Shops */}
              {nearbyShops.length > 0 && (
                <section id="nearby-shops" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Nearby Shops</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {nearbyShops.map(shop => {
                      const card = (
                        <>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              🛍️ {shop.name}
                            </div>
                            <div style={{ fontSize: 12, color: '#6a6a6a', marginTop: 3 }}>
                              {shop.town}
                              {shop.offers_rental && ' · Club rental'}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: '#222' }}>{Math.round(shop.distance_km)} km away</div>
                          </div>
                        </>
                      )
                      const rowStyle: React.CSSProperties = {
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '14px 16px', borderRadius: 14,
                        border: '1px solid #ebebeb', background: '#fff',
                        textDecoration: 'none', gap: 12,
                      }
                      return shop.slug ? (
                        <Link key={shop.id} href={`/shops/${shop.slug}`} style={rowStyle}>{card}</Link>
                      ) : (
                        <div key={shop.id} style={rowStyle}>{card}</div>
                      )
                    })}
                  </div>
                </section>
              )}

              <div style={{
                marginTop: 40, padding: '18px 22px', borderRadius: 14,
                background: '#fff', border: '1px solid #ebebeb',
              }}>
                <ShareButtons url={`${SITE_URL}/courses/${slug}`} title={`${course.name} — Algarve Golf Map`} label="Share this course" contentType="course" />
              </div>

            </div>

            {/* Right column — sticky booking card (desktop only) */}
            <div className="course-booking-desktop" style={{ position: 'sticky', top: 124 }}>
              <div style={{
                display: 'flex', flexDirection: 'column',
                maxHeight: 'calc(100vh - 140px)',
                background: '#fff', border: '1px solid #ebebeb',
                borderRadius: 20, padding: '24px 22px',
                boxShadow: '0 4px 24px rgba(0,0,0,.08)',
              }}>
                {unbookable && courseStatus && (
                  <p style={{ fontSize: 15, lineHeight: 1.6, color: '#444', margin: 0 }}>
                    {courseStatus.kind === 'closed'
                      ? `${course.name} is closed, so there are no green fees or tee times to book right now.`
                      : `${course.name} is not open to the public, so it does not sell green fees to visitors.`}
                  </p>
                )}
                {!unbookable && course.price_from != null && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 12, color: '#6a6a6a' }}>From</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                      <span style={{ fontSize: 34, fontWeight: 800, color: '#222' }}>€{course.price_from}</span>
                      <span style={{ fontSize: 14, color: '#6a6a6a' }}>/ round</span>
                    </div>
                  </div>
                )}

                {/* Price breakdown by month — scrolls inside the card so the booking buttons stay on screen */}
                {!unbookable && priceSummary.hasPrices && (
                  <div className="no-scrollbar" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
                    <CoursePriceTable summary={priceSummary} />
                  </div>
                )}

                {!unbookable && <TeeTimeButtons
                  bookingUrl={course.booking_url}
                  websiteUrl={websiteWithUtm}
                  phone={course.phone}
                  courseName={course.name}
                  source="course_page"
                />}

                {showGreenFeesLink && (
                  <Link href={`/courses/${slug}/green-fees`} style={{ display: 'block', textAlign: 'center', marginTop: 16, fontSize: 13, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
                    See full green fee breakdown →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}


const sectionTitle: React.CSSProperties = {
  fontSize: 18, fontWeight: 700, color: '#222',
  margin: '0 0 16px', paddingBottom: 10,
  borderBottom: '2px solid #ebebeb',
}

function FacilityCard({ icon, label, active }: { icon: React.ReactNode; label: string; active: boolean }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 8, padding: '16px 8px', borderRadius: 14,
      border: `1.5px solid ${active ? '#e8e8e8' : '#f0f0f0'}`,
      background: '#fff',
      opacity: active ? 1 : 0.45,
      textAlign: 'center',
    }}>
      <div style={{ color: active ? '#222' : '#ccc' }}>{icon}</div>
      <span style={{ fontSize: 12, fontWeight: 600, color: active ? '#222' : '#aaa', lineHeight: 1.3 }}>
        {label}
      </span>
    </div>
  )
}
