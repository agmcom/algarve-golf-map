import { notFound, permanentRedirect } from 'next/navigation'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import { SiteHeader } from '@/components/SiteHeader'
import { CourseNav } from '@/components/CourseNav'
import { PartnerPrompt } from '@/components/PartnerPrompt'
import { getHotelBySlug, getCourses, getShopsNear } from '@/lib/queries'
import { RESORT_PAGES, resortForHotel } from '@/lib/resorts'
import { TOWN_PAGES, townSlug } from '@/lib/towns'
import { driveEstimate, faroDistance, formatDriveTime } from '@/lib/distance'
import { pickTitle, pickDescription, withSiteName, shortTown } from '@/lib/seo'
import { img, heroSrcSet } from '@/lib/img'
import { hotelAffiliateUrl } from '@/lib/affiliate'
import { getCourseStatus } from '@/data/course-status'
import { getPropertyPhotos, photoSrc } from '@/lib/hotel-photos'
import { PackagesSection } from '@/components/PackagesSection'
import { packagesForHotel } from '@/data/packages'
import { HotelGallery } from '@/components/HotelGallery'
import { HOTEL_SLUG_REDIRECTS } from '@/data/hotel-slug-redirects'
import {
  getHotelDetails, golfServices, facilities, closure, breakfastFrom, has, joinNames,
  GOLF_CATEGORY, TYPE_LABEL, type HotelDetails, type GolfService, type Closure,
} from '@/lib/hotel-details'
import type { Course, Hotel, Shop } from '@/types/database'
import {
  CalendarCheck, Flag, Bus, BadgePercent, Lock, Briefcase, Goal, Wind, Coffee, Sandwich,
  UtensilsCrossed, Target, GraduationCap, Users, BedDouble, PartyPopper, Award, Star,
  Building2, Clock, PlaneLanding, Car, CarTaxiFront, Check,
} from 'lucide-react'

const BASE = 'https://www.algarvegolfmap.com'
const PEXELS_FALLBACK =
  'https://images.pexels.com/photos/6048946/pexels-photo-6048946.jpeg?auto=compress&cs=tinysrgb&w=1400&h=600&fit=crop'

// Pages are rendered on the first visit and refreshed once a day (same lifetime as the
// Google photo list), never all at once at build time.
export const revalidate = 86400

export async function generateStaticParams() {
  return []
}

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  CalendarCheck, Flag, Bus, BadgePercent, Lock, Briefcase, Goal, Wind, Coffee, Sandwich,
  UtensilsCrossed, Target, GraduationCap, Users, BedDouble, PartyPopper,
}

function courseHero(course: Course): string | null {
  return course.photos?.find(p => p.is_hero)?.url ?? course.photos?.[0]?.url ?? null
}

/** Only hotels from GolferStays and the resort hotels get their own page. */
function hasPage(hotel: Hotel): boolean {
  return hotel.gs_id != null || RESORT_PAGES.some(r => r.hotelSlugs.includes(hotel.slug))
}

const RELATION_LABEL = { in_resort: 'On the resort', adjacent: 'Next to the hotel' } as const

interface CourseNear extends Course {
  km: number
  mins: number
  relation: 'in_resort' | 'adjacent' | null
}

function coursesFor(hotel: Hotel, all: Course[], details: HotelDetails) {
  const rel = new Map(details.links.map(l => [l.course_id, l.relation]))
  const withDrive: CourseNear[] = all.map(c => ({ ...c, ...driveEstimate(hotel.lat, hotel.lng, c.lat, c.lng), relation: rel.get(c.id) ?? null }))
  // Resort hotels without GolferStays links keep the resort's course list.
  const resort = resortForHotel(hotel.slug)
  if (details.links.length === 0 && resort) {
    for (const c of withDrive) if (resort.courseSlugs.includes(c.slug)) c.relation = 'in_resort'
  }
  const linked = withDrive.filter(c => c.relation).sort((a, b) => a.km - b.km)
  const nearby = withDrive.filter(c => !c.relation).sort((a, b) => a.km - b.km).slice(0, 6)
  return { linked, nearby }
}

function hotelTitle(hotel: Hotel): string {
  const town = shortTown(hotel.town)
  const name = hotel.name.replace(/, Algarve$/, '')
  return pickTitle([
    ...(hotel.seo_title ? [hotel.seo_title] : []),
    `${name}: golf hotel in ${town}`,
    `${name}, ${town}`,
    name,
  ])
}

export async function generateMetadata({ params }: { params: Promise<{ hotel: string }> }): Promise<Metadata> {
  const { hotel: slug } = await params
  if (HOTEL_SLUG_REDIRECTS[slug]) return {}
  const hotel = await getHotelBySlug(slug)
  if (!hotel || !hasPage(hotel)) return {}

  const url = `${BASE}/hotels/${slug}`
  const title = hotelTitle(hotel)
  const town = shortTown(hotel.town)
  const description = pickDescription([
    ...(hotel.meta_description ? [hotel.meta_description] : []),
    `${hotel.name}: ${hotel.stars ? `${hotel.stars}-star ` : ''}golf hotel in ${town}, Algarve. Golf services, nearby courses with drive times, and prices.`,
    hotel.description ?? `${hotel.name}: golf hotel in ${town}, Algarve.`,
  ])
  const photos = await getPropertyPhotos(hotel.google_place_id, 1, hotel.name)
  const images = photos[0]
    ? [{ url: `${BASE}${photoSrc(photos[0], 1600)}`, alt: `${hotel.name}, ${town}` }]
    : [{ url: '/og-default.jpg' }]

  return {
    title: withSiteName(title),
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images: images.map(i => i.url) },
  }
}

export default async function HotelPage({ params }: { params: Promise<{ hotel: string }> }) {
  const { hotel: slug } = await params
  if (HOTEL_SLUG_REDIRECTS[slug]) permanentRedirect(`/hotels/${HOTEL_SLUG_REDIRECTS[slug]}`)
  const hotel = await getHotelBySlug(slug)
  if (!hotel || !hasPage(hotel)) notFound()

  const [allCourses, shopsNear, details, photos] = await Promise.all([
    getCourses(),
    getShopsNear(hotel.lat, hotel.lng, 20, 25),
    getHotelDetails(hotel.id),
    getPropertyPhotos(hotel.google_place_id, 10, hotel.name),
  ])

  const town = shortTown(hotel.town)
  const { linked, nearby } = coursesFor(hotel, allCourses, details)
  const services = golfServices(details)
  const legacyPerks = hotel.gs_id == null ? legacyGolfPerks(hotel) : []
  const facilityList = hotel.gs_id != null ? facilities(details) : [...hotel.amenities]
  const shut = closure(details)
  const faro = faroDistance(hotel.lat, hotel.lng)
  const rentalShops = shopsNear.filter(sh => sh.offers_rental && sh.slug).slice(0, 3)
  const category = hotel.golf_category ? GOLF_CATEGORY[hotel.golf_category] : null
  const typeLabel = TYPE_LABEL[hotel.accommodation_type ?? ''] ?? 'Hotel'
  const description = hotel.seo_description ?? hotel.description
  const closest = linked[0] ?? nearby[0]
  const resort = resortForHotel(slug)
  const resortPage = resort && allCourses.some(c => resort.courseSlugs.includes(c.slug)) ? resort : undefined
  const townPageSlug = townSlug(hotel.town)
  const townPage = townPageSlug ? TOWN_PAGES.find(t => t.slug === townPageSlug) : undefined
  const bookingHref = hotel.booking_url ? hotelAffiliateUrl(hotel.booking_url, hotel) : null
  const websiteHref = hotel.website
    ? hotel.website.includes('?') ? `${hotel.website}&utm_source=algarvegolfmap.com` : `${hotel.website}?utm_source=algarvegolfmap.com`
    : null
  const checked = details.checkedAt ?? hotel.gs_synced_at ?? null
  const checkedLabel = checked ? new Date(checked).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : null

  // Hero: the hotel's own Google photo, else a photo of its closest course (captioned as such).
  const heroPhoto = photos[0] ?? null
  const fallbackCourse = !heroPhoto ? [...linked, ...nearby].find(c => courseHero(c)) : undefined
  const fallbackUrl = fallbackCourse ? courseHero(fallbackCourse)! : PEXELS_FALLBACK

  const faqs = buildFaqs({ hotel, details, linked, nearby, faro, shut, category: hotel.golf_category ?? null, rentalShops })

  // ── Structured data ──────────────────────────────────────────────────────
  const url = `${BASE}/hotels/${slug}`
  const schemaType = hotel.accommodation_type === 'resort' ? 'Resort'
    : hotel.accommodation_type === 'hotel' || !hotel.accommodation_type ? 'Hotel' : 'LodgingBusiness'
  const inResort = linked.filter(c => c.relation === 'in_resort')
  const lodgingLd = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    '@id': `${url}#lodging`,
    name: hotel.name,
    description: description ?? undefined,
    url,
    ...(photos.length > 0 && { image: photos.slice(0, 5).map(p => `${BASE}${photoSrc(p, 1600)}`) }),
    ...(hotel.stars && { starRating: { '@type': 'Rating', ratingValue: hotel.stars } }),
    address: {
      '@type': 'PostalAddress',
      ...(hotel.address && { streetAddress: hotel.address }),
      addressLocality: town,
      addressRegion: 'Algarve',
      addressCountry: 'PT',
    },
    geo: { '@type': 'GeoCoordinates', latitude: hotel.lat, longitude: hotel.lng },
    ...(hotel.website && { sameAs: hotel.website }),
    ...(hotel.phone && { telephone: hotel.phone }),
    ...(has(details, 'amenity_pets') && { petsAllowed: true }),
    amenityFeature: [...services.map(s => s.label), ...facilityList]
      .map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    ...(inResort.length > 0 && {
      containsPlace: inResort.map(c => ({ '@type': 'GolfCourse', name: c.name, url: `${BASE}/courses/${c.slug}` })),
    }),
    touristType: 'Golf Tourists',
    currenciesAccepted: 'EUR',
  }

  const crumbs: { name: string; href: string }[] = [{ name: 'Home', href: '/' }]
  if (resortPage) {
    crumbs.push({ name: 'Golf Resorts', href: '/golf-resorts' }, { name: resortPage.label, href: `/golf-resorts/${resortPage.slug}` })
  } else if (townPage) {
    crumbs.push({ name: `${townPage.label} golf courses`, href: `/${townPage.slug}/golf-courses` })
  }
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [...crumbs, { name: hotel.name, href: `/hotels/${slug}` }].map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: `${BASE}${c.href === '/' ? '' : c.href}`,
    })),
  }
  const faqLd = faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  } : null
  const ld = (o: unknown) => JSON.stringify(o).replace(/<\//g, '<\\/')

  // ── Quick facts ──────────────────────────────────────────────────────────
  const stats = [
    { label: 'Golf rating', value: category?.label ?? '—', icon: <Award size={15} strokeWidth={1.8} /> },
    { label: 'Stars', value: hotel.stars ? `${hotel.stars} star${hotel.stars > 1 ? 's' : ''}` : '—', icon: <Star size={15} strokeWidth={1.8} /> },
    { label: 'Type', value: typeLabel, icon: <Building2 size={15} strokeWidth={1.8} /> },
    {
      label: 'Nearest course',
      value: closest ? (closest.relation ? RELATION_LABEL[closest.relation] : formatDriveTime(closest.mins)) : '—',
      icon: <Flag size={15} strokeWidth={1.8} />,
    },
    { label: 'Breakfast from', value: breakfastFrom(details) ?? '—', icon: <Clock size={15} strokeWidth={1.8} /> },
    { label: 'Faro Airport', value: formatDriveTime(faro.mins), icon: <PlaneLanding size={15} strokeWidth={1.8} /> },
  ]

  const packages = shut ? [] : packagesForHotel(slug)

  const navSections = [
    ...(description ? [{ id: 'about', label: 'About' }] : []),
    ...(services.length || legacyPerks.length ? [{ id: 'golf-services', label: 'Golf services' }] : []),
    ...(packages.length ? [{ id: 'golf-packages', label: 'Packages' }] : []),
    { id: 'golf-courses', label: 'Golf courses' },
    ...(facilityList.length ? [{ id: 'facilities', label: 'Facilities' }] : []),
    { id: 'getting-there', label: 'Getting there' },
    ...(rentalShops.length ? [{ id: 'club-hire', label: 'Club hire' }] : []),
    ...(faqs.length ? [{ id: 'faq', label: 'FAQ' }] : []),
  ]

  const breadcrumbNav = (
    <nav aria-label="Breadcrumb" style={{ marginTop: heroPhoto ? 0 : 18, marginBottom: heroPhoto ? 14 : 0 }}>
      <ol style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 8px', listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: '#6a6a6a' }}>
        {crumbs.map(c => (
          <li key={c.href} style={{ display: 'flex', gap: 8 }}>
            <Link href={c.href} style={{ color: '#6a6a6a', textDecoration: 'none' }}>{c.name}</Link>
            <span aria-hidden="true">›</span>
          </li>
        ))}
        <li aria-current="page" style={{ color: '#222', fontWeight: 600 }}>{hotel.name}</li>
      </ol>
    </nav>
  )

  const bookingCard = (source: string) => (
    <BookingCard hotel={hotel} bookingHref={bookingHref} websiteHref={websiteHref} shut={shut} source={source} />
  )

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(lodgingLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(breadcrumbLd) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(faqLd) }} />}

      <div style={{ minHeight: '100vh', background: '#f9f9f9', fontFamily: 'var(--font-body)' }}>
        <SiteHeader showBackToMap />

        {heroPhoto ? (
          <div style={{ maxWidth: 900, margin: '0 auto', padding: '20px 24px 8px' }}>
            {breadcrumbNav}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {category && <span style={pageTag}>⛳ {category.label}</span>}
              <span style={{ ...pageTag, background: '#f1f1f1', color: '#444' }}>{typeLabel}</span>
              {shut?.kind === 'until' && <span style={{ ...pageTag, background: '#FDECEC', color: '#8A1F1F' }}>Closed until {shut.text}</span>}
            </div>
            <h1 style={{ fontSize: 32, fontWeight: 800, color: '#222', margin: 0, lineHeight: 1.15 }}>{hotel.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '8px 0 18px', flexWrap: 'wrap', fontSize: 15, color: '#555' }}>
              <span>📍 {town}, Algarve</span>
              {hotel.stars && <Stars n={hotel.stars} />}
              {resortPage && (
                <Link href={`/golf-resorts/${resortPage.slug}`} style={{ fontSize: 14, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
                  Part of {resortPage.label} Golf Resort →
                </Link>
              )}
            </div>
            <HotelGallery photos={photos} name={hotel.name} />
          </div>
        ) : (
          <>
          {/* Hero */}
          <div style={{ position: 'relative', height: 420, background: '#d4e6c3', overflow: 'hidden' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img(fallbackUrl, 1600)}
                srcSet={heroSrcSet(fallbackUrl)}
                sizes="100vw"
                alt={fallbackCourse ? `${fallbackCourse.name} golf course, near ${hotel.name}` : 'Golf course in the Algarve'}
                fetchPriority="high"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.68) 0%, rgba(0,0,0,.1) 60%)' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '32px 32px 28px', maxWidth: 900, margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {category && <span style={heroTag}>⛳ {category.label}</span>}
                <span style={heroTag}>{typeLabel}</span>
                {shut?.kind === 'until' && <span style={{ ...heroTag, background: 'rgba(200,40,40,.85)' }}>Closed until {shut.text}</span>}
              </div>
              <h1 style={{ fontSize: 36, fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.15 }}>{hotel.name}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 15, color: 'rgba(255,255,255,.88)' }}>📍 {town}, Algarve</span>
                {hotel.stars && (
                  <span role="img" aria-label={`${hotel.stars}-star hotel`} style={{ display: 'flex', gap: 2 }}>
                    {Array.from({ length: hotel.stars }).map((_, i) => (
                      <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="#f4b942" aria-hidden="true">
                        <path d="M12 2l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.8 6.1 20.8l1.2-6.6L2.5 9l6.6-.9z" />
                      </svg>
                    ))}
                  </span>
                )}
                {resortPage && (
                  <a href={`/golf-resorts/${resortPage.slug}`} style={{ fontSize: 13, fontWeight: 600, color: '#fff', background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(4px)', padding: '4px 12px', borderRadius: 12, textDecoration: 'none' }}>
                    Part of {resortPage.label} Golf Resort →
                  </a>
                )}
              </div>
            </div>
            <PhotoCredit course={fallbackCourse} />
          </div>
          </>
        )}

        <CourseNav sections={navSections} />

        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>
          {!heroPhoto && breadcrumbNav}

          {shut && <ClosureNotice shut={shut} name={hotel.name} />}

          {/* Quick facts */}
          <div style={{ margin: '24px 0 28px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, background: '#ebebeb', border: '1px solid #ebebeb', borderRadius: 16, overflow: 'hidden' }}>
              {stats.map(({ label, value, icon }) => (
                <div key={label} style={{ background: '#fff', padding: '12px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 5, color: '#b0b0b0' }}>
                    {icon}
                    <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase' }}>{label}</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#222', lineHeight: 1.2 }}>{value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="course-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>
            {/* Left column */}
            <div style={{ minWidth: 0 }}>
              {description && (
                <section id="about" style={{ marginBottom: 32 }}>
                  <h2 style={sectionTitle}>About {hotel.name}</h2>
                  {description.split(/\n\s*\n/).map((p, i) => (
                    <p key={i} style={{ fontSize: 15.5, lineHeight: 1.75, color: '#444', margin: i ? '14px 0 0' : 0 }}>{p}</p>
                  ))}
                </section>
              )}

              {/* Mobile booking card */}
              <section className="course-booking-mobile" id="booking" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Prices and booking</h2>
                {bookingCard('hotel_page_mobile')}
              </section>

              {(services.length > 0 || legacyPerks.length > 0) && (
                <section id="golf-services" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Golf services at {hotel.name}</h2>
                  {category && (
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', padding: '14px 16px', borderRadius: 14, background: '#eef5ee', border: '1px solid #d3e6d3', marginBottom: 16 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: '#fff', background: '#2f7a3e', borderRadius: 8, padding: '4px 10px', whiteSpace: 'nowrap' }}>⛳ {category.label}</span>
                      <p style={{ flex: '1 1 260px', fontSize: 14, lineHeight: 1.55, color: '#2c4a30', margin: 0 }}>
                        <strong>What it means:</strong> {category.blurb}
                      </p>
                    </div>
                  )}
                  {services.length > 0 ? (
                    <div className="hotel-services" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                      {services.map(s => <ServiceCard key={s.key} service={s} />)}
                    </div>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
                      {legacyPerks.map(p => (
                        <li key={p} style={{ fontSize: 14.5, color: '#333', display: 'flex', gap: 8 }}>
                          <span style={{ color: '#22a06b', fontWeight: 700 }}>✓</span> {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              <PackagesSection packages={packages} title={`Golf packages at ${hotel.name}`} source="hotel_page" />

              <section id="golf-courses" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Golf courses near {hotel.name}</h2>
                {linked.length > 0 && (
                  <ul className="course-list" style={{ marginBottom: 18 }}>
                    {linked.map(c => (
                      <li key={c.id} className="course-list-item">
                        <Link href={`/courses/${c.slug}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img(courseHero(c) ?? PEXELS_FALLBACK, 192)} alt={`${c.name} golf course`} width={80} height={80} loading="lazy" />
                          <div className="course-list-item__body">
                            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#2f7a3e' }}>
                              {c.relation ? RELATION_LABEL[c.relation] : ''}
                            </span>
                            <h3 className="course-list-item__name">{c.name}</h3>
                            <span className="course-list-item__meta">
                              {c.holes} holes{c.par != null && ` · Par ${c.par}`}
                              {c.difficulty && ` · ${c.difficulty.charAt(0).toUpperCase() + c.difficulty.slice(1)}`}
                            </span>
                            <CourseBadges course={c} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {nearby.length > 0 && (
                  <>
                    {linked.length > 0 && <h3 style={{ fontSize: 15, fontWeight: 700, color: '#222', margin: '0 0 10px' }}>More courses a short drive away</h3>}
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
                      {nearby.map(c => {
                        const badge = getCourseStatus(c.slug)?.badge
                        return (
                          <li key={c.id}>
                            <Link href={`/courses/${c.slug}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 16px', border: '1px solid #ebebeb', borderRadius: 12, background: '#fff', textDecoration: 'none', color: '#222' }}>
                              <span style={{ minWidth: 0 }}>
                                <span style={{ fontWeight: 700 }}>{c.name}</span>
                                <span style={{ display: 'block', fontSize: 13, color: badge ? '#8A1F1F' : '#6a6a6a', marginTop: 2 }}>
                                  {c.holes} holes{c.par != null ? ` · Par ${c.par}` : ''}
                                  {badge ? ` · ${badge}` : c.price_from != null ? ` · from €${c.price_from}` : ''}
                                </span>
                              </span>
                              <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{formatDriveTime(c.mins)}</span>
                                <span style={{ fontSize: 12, color: '#8a8a8a' }}>{c.km} km</span>
                              </span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
                <p style={{ fontSize: 12.5, color: '#8a8a8a', margin: '10px 0 0' }}>Drive times are estimates by road from the hotel and can be longer at busy times.</p>
              </section>

              {facilityList.length > 0 && (
                <section id="facilities" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Hotel facilities</h2>
                  <ul className="hotel-facilities" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 20px' }}>
                    {facilityList.map(f => (
                      <li key={f} style={{ fontSize: 14, color: '#444', display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Check size={15} strokeWidth={2.4} color="#22a06b" aria-hidden="true" /> {f}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section id="getting-there" style={{ marginBottom: 36 }}>
                <h2 style={sectionTitle}>Getting there</h2>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: 12, border: '1px solid #ebebeb', background: '#fff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: '#f4f4f4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#222' }}>
                      <PlaneLanding size={15} strokeWidth={1.8} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#222' }}>Faro Airport <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, color: '#888', background: '#f4f4f4', borderRadius: 5, padding: '1px 5px' }}>FAO</span></span>
                  </div>
                  <div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#222' }}>{faro.km} km</span>
                    <span style={{ fontSize: 13, color: '#888', marginLeft: 8 }}>{formatDriveTime(faro.mins)}</span>
                  </div>
                </div>
                {has(details, 'amenity_airport_transfer') && (
                  <p style={{ fontSize: 14, color: '#444', margin: '10px 0 0' }}>The hotel can arrange an airport transfer; ask when you book.</p>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                  {[
                    { partner: 'booking_cars', href: hotelAffiliateUrl('https://www.booking.com/cars'), label: 'Compare car hire prices', icon: <Car size={14} strokeWidth={1.8} /> },
                    { partner: 'booking_taxi', href: hotelAffiliateUrl('https://www.booking.com/taxi'), label: 'Check transfer prices', icon: <CarTaxiFront size={14} strokeWidth={1.8} /> },
                  ].map(l => (
                    <a key={l.partner} href={l.href} target="_blank" rel="sponsored noopener noreferrer" data-transport-click={l.partner} data-hotel-name={hotel.name} style={outlineBtn}>
                      {l.icon}{l.label} ↗
                    </a>
                  ))}
                </div>
              </section>

              {rentalShops.length > 0 && (
                <section id="club-hire" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Club hire near {hotel.name}</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {rentalShops.map(sh => (
                      <Link key={sh.id} href={`/shops/${sh.slug}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: 14, border: '1px solid #ebebeb', background: '#fff', textDecoration: 'none', gap: 12 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#222' }}>{sh.name}<span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: '#6a6a6a', marginTop: 3 }}>{sh.town} · Club rental</span></span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#222', whiteSpace: 'nowrap' }}>{Math.round(sh.distance_km)} km away</span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {faqs.length > 0 && (
                <section id="faq" style={{ marginBottom: 36 }}>
                  <h2 style={sectionTitle}>Frequently asked questions</h2>
                  {faqs.map(f => (
                    <div key={f.q} style={{ marginBottom: 18 }}>
                      <h3 style={{ fontSize: 15.5, fontWeight: 700, color: '#222', margin: '0 0 6px' }}>{f.q}</h3>
                      <p style={{ fontSize: 14.5, lineHeight: 1.7, color: '#444', margin: 0 }}>{f.a}</p>
                    </div>
                  ))}
                </section>
              )}

              <div style={{ padding: '16px 20px', borderRadius: 14, background: '#fff', border: '1px solid #ebebeb', fontSize: 13, lineHeight: 1.6, color: '#6a6a6a' }}>
                {checkedLabel && <>Information last checked in {checkedLabel}. </>}
                Services, opening dates and prices can change, and we are not responsible for errors. Please confirm the details with the hotel before you book.
              </div>

              <PartnerPrompt />
            </div>

            {/* Right column: sticky booking card (desktop only) */}
            <div className="course-booking-desktop" style={{ position: 'sticky', top: 124 }}>
              <div style={{ background: '#fff', border: '1px solid #ebebeb', borderRadius: 20, padding: '24px 22px', boxShadow: '0 4px 24px rgba(0,0,0,.08)' }}>
                {bookingCard('hotel_page')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ── Pieces ─────────────────────────────────────────────────────────────────

function Stars({ n }: { n: number }) {
  return (
    <span role="img" aria-label={`${n}-star hotel`} style={{ display: 'flex', gap: 2 }}>
      {Array.from({ length: n }).map((_, i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="#f4b942" aria-hidden="true">
          <path d="M12 2l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.8 6.1 20.8l1.2-6.6L2.5 9l6.6-.9z" />
        </svg>
      ))}
    </span>
  )
}

// Prices from GolferStays will go here later (live price for chosen dates, plus a daily
// "from" price). For now the card sends visitors to Booking/Expedia through Stay22.
function BookingCard({ hotel, bookingHref, websiteHref, shut, source }: {
  hotel: Hotel; bookingHref: string | null; websiteHref: string | null; shut: Closure | null; source: string
}) {
  return (
    <div>
      <div style={{ fontSize: 17, fontWeight: 800, color: '#222', marginBottom: 4 }}>Check prices for your dates</div>
      <p style={{ fontSize: 13.5, lineHeight: 1.55, color: '#6a6a6a', margin: '0 0 16px' }}>
        {shut?.kind === 'until'
          ? `Closed until ${shut.text}. You can still check dates after it reopens.`
          : 'See live prices and availability for your dates.'}
      </p>
      {bookingHref && (
        <a href={bookingHref} target="_blank" rel="sponsored noopener noreferrer" data-hotel-click={source} data-hotel-name={hotel.name} style={ctaBtn}>
          Check prices →
        </a>
      )}
      {websiteHref && (
        <a href={websiteHref} target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', marginTop: 12, fontSize: 13.5, fontWeight: 600, color: '#2B6090', textDecoration: 'none' }}>
          Visit the hotel website ↗
        </a>
      )}
    </div>
  )
}

function ServiceCard({ service }: { service: GolfService }) {
  const Icon = ICONS[service.icon] ?? Check
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 8px', borderRadius: 14, border: '1.5px solid #e8e8e8', background: '#fff', textAlign: 'center' }}>
      <div style={{ color: '#222' }}><Icon size={20} strokeWidth={1.7} /></div>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: '#222', lineHeight: 1.3 }}>{service.label}</span>
    </div>
  )
}

function CourseBadges({ course }: { course: Course }) {
  const status = getCourseStatus(course.slug)
  if (status?.badge) return <span className="course-list-item__badges"><span className="course-list-item__price" style={{ color: '#8A1F1F' }}>{status.badge}</span></span>
  if (course.price_from == null) return null
  return <span className="course-list-item__badges"><span className="course-list-item__price">From €{course.price_from}</span></span>
}

function PhotoCredit({ course }: { course?: Course }) {
  if (!course) return null
  return (
    <div style={{ position: 'absolute', top: 10, right: 12, fontSize: 11, color: 'rgba(255,255,255,.9)', background: 'rgba(0,0,0,.35)', padding: '2px 8px', borderRadius: 8 }}>
      Pictured: {course.name} golf course
    </div>
  )
}

function ClosureNotice({ shut, name }: { shut: Closure; name: string }) {
  const closed = shut.kind === 'until'
  return (
    <aside role="note" aria-label="Opening dates" style={{
      background: closed ? '#FDECEC' : '#FFF4DB', border: `1px solid ${closed ? '#F3C2C2' : '#F2DCA6'}`, color: closed ? '#8A1F1F' : '#7A5200',
      borderRadius: 14, padding: '14px 18px', margin: '18px 0 0',
    }}>
      <div style={{ fontSize: 16, fontWeight: 800 }}>
        <span aria-hidden="true" style={{ marginRight: 8 }}>{closed ? '⛔' : '📅'}</span>
        {closed ? `Closed until ${shut.text}` : `Closed for part of the year: ${shut.text}`}
      </div>
      <p style={{ fontSize: 14.5, lineHeight: 1.55, margin: '6px 0 0' }}>
        {closed
          ? `${name} is temporarily closed. Check the reopening date with the hotel before you book.`
          : `${name} closes for part of the year. Check that it is open for your dates before you book.`}
      </p>
    </aside>
  )
}

// Old boolean fields, only for resort hotels that are not in GolferStays.
function legacyGolfPerks(hotel: Hotel): string[] {
  return [
    hotel.has_golf_package && (hotel.golf_package_desc ?? 'Golf packages available'),
    hotel.has_shuttle && (hotel.shuttle_courses.length ? `Shuttle to ${hotel.shuttle_courses.join(', ')}` : 'Shuttle to the golf courses'),
    hotel.club_storage && 'Golf bag storage',
    hotel.club_cleaning && 'Club cleaning',
    hotel.drying_room && 'Drying room for golf shoes and clothing',
    hotel.early_breakfast && 'Early breakfast for morning tee times',
    hotel.late_checkout && 'Late checkout available',
    hotel.offers_rental && 'Golf club rental',
  ].filter((p): p is string => Boolean(p))
}

// Built only from data we hold; questions without data are left out. Answers are written
// to stand alone, because search engines and AI assistants quote them on their own.
function buildFaqs({ hotel, details, linked, nearby, faro, shut, category, rentalShops }: {
  hotel: Hotel
  details: HotelDetails
  linked: CourseNear[]
  nearby: CourseNear[]
  faro: { km: number; mins: number }
  shut: Closure | null
  category: keyof typeof GOLF_CATEGORY | null
  rentalShops: (Shop & { distance_km: number })[]
}): { q: string; a: string }[] {
  const n = hotel.name
  const faqs: { q: string; a: string }[] = []
  const onResort = linked.filter(c => c.relation === 'in_resort')
  const nextTo = linked.filter(c => c.relation === 'adjacent')
  const playable = (c: Course) => !['closed', 'private'].includes(getCourseStatus(c.slug)?.kind ?? '')

  if (onResort.length > 0) {
    faqs.push({
      q: `Does ${n} have its own golf course?`,
      a: `Yes. ${joinNames(onResort.map(c => `${c.name} (${c.holes} holes)`))} ${onResort.length === 1 ? 'is' : 'are'} on the same resort as ${n}.`,
    })
  } else if (nextTo.length > 0) {
    faqs.push({ q: `Is ${n} next to a golf course?`, a: `Yes. ${n} is next to ${joinNames(nextTo.map(c => c.name))}.` })
  }

  const open = nearby.filter(playable)
  if (open.length > 0) {
    faqs.push({
      q: `Which golf courses are near ${n}?`,
      a: `${linked.length ? 'Other courses close to' : 'The closest courses to'} ${n} are ${joinNames(open.slice(0, 4).map(c => `${c.name} (about ${c.mins} minutes by car)`))}. Drive times are estimates.`,
    })
  }

  const help: string[] = []
  if (has(details, 'tee_time_booking')) help.push('books tee times for guests')
  if (has(details, 'golf_desk')) help.push('has a golf desk or golf staff')
  if (has(details, 'course_agreements')) help.push('has agreements with local courses')
  if (has(details, 'club_rental')) help.push('rents golf clubs')
  if (help.length > 0) faqs.push({ q: `Can ${n} book tee times and help with golf?`, a: `Yes. ${n} ${joinNames(help)}.` })

  if (has(details, 'golf_transfer_included')) {
    faqs.push({ q: `Does ${n} offer transport to the golf courses?`, a: `Yes. Transfers to the golf courses are included at ${n}.` })
  } else if (has(details, 'golf_transfer_on_request')) {
    faqs.push({ q: `Does ${n} offer transport to the golf courses?`, a: `Yes. ${n} can arrange transfers to the golf courses on request.` })
  }

  const storage = has(details, 'secure_bag_storage') ? 'secure storage for golf clubs'
    : has(details, 'golf_bag_room') ? 'a golf bag room'
    : has(details, 'luggage_storage') ? 'luggage storage that can take a golf bag' : null
  if (storage) faqs.push({ q: `Can I store my golf clubs at ${n}?`, a: `Yes. ${n} has ${storage}.` })

  const bf = breakfastFrom(details)
  if (bf || has(details, 'breakfast_to_go')) {
    faqs.push({
      q: `What time is breakfast at ${n}?`,
      a: [bf && `Breakfast at ${n} starts at ${bf}.`, has(details, 'breakfast_to_go') && 'A packed breakfast is available for early tee times.'].filter(Boolean).join(' '),
    })
  }

  const group: string[] = []
  if (has(details, 'society_terms')) group.push('terms for golf societies')
  if (has(details, 'twin_rooms')) group.push('twin rooms')
  if (has(details, 'event_space')) group.push('space for dinners or prize-givings')
  if (group.length > 0) faqs.push({ q: `Is ${n} good for golf groups?`, a: `${n} offers ${joinNames(group)}, which suit golf groups and societies.` })

  if (rentalShops.length > 0 && !has(details, 'club_rental')) {
    faqs.push({
      q: `Where can I hire golf clubs near ${n}?`,
      a: `${joinNames(rentalShops.map(sh => `${sh.name} in ${sh.town} (about ${Math.round(sh.distance_km)} km)`))} ${rentalShops.length === 1 ? 'rents' : 'rent'} golf clubs.`,
    })
  }

  faqs.push({
    q: `How far is ${n} from Faro Airport?`,
    a: `${n} is about ${faro.km} km from Faro Airport, roughly ${faro.mins} minutes by car.${has(details, 'amenity_airport_transfer') ? ' The hotel can arrange an airport transfer.' : ''}`,
  })

  if (shut) {
    faqs.push({
      q: `Is ${n} open all year?`,
      a: shut.kind === 'until'
        ? `No. ${n} is closed until ${shut.text}. Check the reopening date with the hotel.`
        : `No. ${n} closes for part of the year (${shut.text}). Check that it is open for your dates.`,
    })
  }

  if (category) {
    const c = GOLF_CATEGORY[category]
    faqs.push({ q: `What does the ${c.label} rating of ${n} mean?`, a: `${n} has the ${c.label} golf rating on Algarve Golf Map. ${c.blurb}` })
  }

  return faqs
}

const pageTag: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12,
  background: '#2f7a3e', color: '#fff', letterSpacing: '.04em', textTransform: 'uppercase',
}

const heroTag: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12,
  background: 'rgba(255,255,255,.2)', color: '#fff', backdropFilter: 'blur(4px)',
  letterSpacing: '.04em', textTransform: 'uppercase',
}

const ctaBtn: React.CSSProperties = {
  display: 'block', textAlign: 'center', padding: '13px 16px', borderRadius: 12,
  background: '#2B6090', color: '#fff', fontSize: 15, fontWeight: 700, textDecoration: 'none',
}

const outlineBtn: React.CSSProperties = {
  flex: '1 1 200px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  padding: '7px 14px', borderRadius: 8, background: '#fff', color: '#2B6090', border: '1.5px solid #cfdcea',
  fontSize: 13, fontWeight: 600, textDecoration: 'none',
}

const sectionTitle: React.CSSProperties = {
  fontSize: 18, fontWeight: 700, color: '#222', margin: '0 0 16px', paddingBottom: 10, borderBottom: '2px solid #ebebeb',
}
