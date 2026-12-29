import type { Metadata } from 'next'
import Link from '@/components/Link'
import { SiteHeader } from '@/components/SiteHeader'
import { PackageOptions } from '@/components/PackageOptions'
import { getCourses, getHotelsBySlugs } from '@/lib/queries'
import { hotelPagePath } from '@/lib/hotels'
import { shortTown } from '@/lib/seo'
import { driveEstimate, faroDistance, formatDriveTime, haversineKm } from '@/lib/distance'
import { difficultyText } from '@/lib/difficulty'
import { img } from '@/lib/img'
import { GOLF_PACKAGES, PACKAGES_LAST_CHECKED, SELLERS, formatChecked } from '@/data/packages'

const BASE = 'https://www.algarvegolfmap.com'
const URL_ = `${BASE}/golf-packages`
const H1 = 'Golf packages in the Algarve'
const SEO_TITLE = 'Algarve golf packages: hotel and green fees together'
const DESCRIPTION =
  'Compare Algarve golf packages with hotel, breakfast and green fees: nights, rounds, courses, drive times and prices per person.'

// Closer than this, the course is next to the hotel and a drive time makes no sense.
const NEXT_DOOR_KM = 1.5

export const revalidate = 86400

export const metadata: Metadata = {
  title: { absolute: SEO_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_ },
  openGraph: {
    title: SEO_TITLE, description: DESCRIPTION, url: URL_,
    siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images: ['/og-default.jpg'],
  },
}

const FAQS = [
  {
    q: 'What do these Algarve golf packages include?',
    a: 'The packages listed here include the hotel, breakfast and the green fees. Flights, airport transfers, car hire and club hire are not listed as included, so budget for them separately.',
  },
  {
    q: 'Are the prices per person?',
    a: 'Yes, they are the seller’s lowest “from” prices per person. Most are based on two golfers sharing a room. Your price depends on your dates, room and number of golfers, so check the total before you pay.',
  },
  {
    q: 'Can I cancel a golf package?',
    a: 'It depends on the seller and the hotel. With the Golfscape packages listed here, you pay a deposit of 20% or 25% that is not refunded, although you can move it to another Golfscape package. The rest is due 30 or 90 days before check-in. Read the conditions for your package before you book.',
  },
]

const link = { color: '#2B6090', textDecoration: 'none', fontWeight: 600 } as const

export default async function GolfPackagesPage() {
  const [courses, hotels] = await Promise.all([
    getCourses(),
    getHotelsBySlugs(GOLF_PACKAGES.map(p => p.hotelSlug)),
  ])
  const courseBySlug = new Map(courses.map(c => [c.slug, c]))
  const hotelBySlug = new Map(hotels.map(h => [h.slug, h]))

  const cards = GOLF_PACKAGES.map(pkg => {
    const hotel = hotelBySlug.get(pkg.hotelSlug)
    const pkgCourses = pkg.courseSlugs.flatMap(s => courseBySlug.get(s) ?? [])
    const photoCourse = pkgCourses.find(c => c.slug === pkg.photoCourse && c.photos?.length) ?? pkgCourses.find(c => c.photos?.length)
    const photo = photoCourse?.photos?.find(p => p.is_hero) ?? photoCourse?.photos?.[0]
    return { pkg, hotel, pkgCourses, photoCourse, photo }
  })

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: H1, item: URL_ },
    ],
  }
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: H1,
    itemListElement: GOLF_PACKAGES.map((p, i) => ({
      '@type': 'ListItem', position: i + 1, name: `${p.hotelName} golf packages`, url: `${URL_}#${p.id}`,
    })),
  }
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }

  return (
    <>
      {[breadcrumbLd, itemListLd, faqLd].map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      ))}

      <SiteHeader showBackToMap />

      <main className="course-directory" style={{ paddingTop: 28 }}>
        <nav aria-label="Breadcrumb" style={{ marginBottom: 20 }}>
          <ol style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 8px', listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: '#6a6a6a' }}>
            <li><Link href="/" style={{ color: '#6a6a6a', textDecoration: 'none' }}>Home</Link></li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" style={{ color: '#222', fontWeight: 600 }}>Golf packages</li>
          </ol>
        </nav>

        <h1 className="course-directory__title">{H1}</h1>
        <p style={{ maxWidth: 700, fontSize: 16, lineHeight: 1.65, color: '#444', margin: '0 0 10px' }}>
          Hotel, breakfast and green fees in one booking. Here are some packages you can book online,
          with the courses you play and how far they are from the hotel.
        </p>
        <p style={{ maxWidth: 700, fontSize: 13.5, lineHeight: 1.6, color: '#666', margin: '0 0 28px' }}>
          Packages are sold by {Object.values(SELLERS).map(s => s.name).join(', ')}, not by us, and we may earn a commission if you book.
          Last checked on {formatChecked(PACKAGES_LAST_CHECKED)}.
        </p>

        <div style={{ display: 'grid', gap: 24 }}>
          {cards.map(({ pkg, hotel, pkgCourses, photoCourse, photo }, i) => {
            const path = hotel ? hotelPagePath(hotel) : null
            const name = hotel?.name ?? pkg.hotelName
            return (
              <article key={pkg.id} id={pkg.id} style={{ border: '1px solid #e4e4e4', borderRadius: 16, overflow: 'hidden', background: '#fff', scrollMarginTop: 76 }}>
                {photo && photoCourse && (
                  <figure style={{ position: 'relative', margin: 0, height: 200, background: '#d4e6c3' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img(photo.url, 1600)}
                      alt={`${photoCourse.name} golf course, included in this package`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <figcaption style={{ position: 'absolute', right: 10, bottom: 10, background: 'rgba(0,0,0,.65)', color: '#fff', fontSize: 12, padding: '3px 8px', borderRadius: 6 }}>
                      {photoCourse.name}
                    </figcaption>
                  </figure>
                )}
                <div style={{ padding: '18px 20px 18px' }}>
                  <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, lineHeight: 1.25, color: '#222' }}>
                    {path ? <Link href={path} style={{ color: '#2B6090', textDecoration: 'none' }}>{name}</Link> : name}
                  </h2>
                  {hotel && (
                    <p style={{ fontSize: 14, color: '#666', margin: '4px 0 0', lineHeight: 1.5 }}>
                      {hotel.stars ? `${hotel.stars}-star · ` : ''}{shortTown(hotel.town)} · {formatDriveTime(faroDistance(hotel.lat, hotel.lng).mins)} from Faro Airport
                    </p>
                  )}

                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#222', margin: '16px 0 4px' }}>Courses</h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 15, lineHeight: 1.65, color: '#444' }}>
                    {pkgCourses.map(c => {
                      const nextDoor = hotel && haversineKm(hotel.lat, hotel.lng, c.lat, c.lng) < NEXT_DOOR_KM
                      const difficulty = difficultyText(c)
                      return (
                        <li key={c.slug}>
                          <Link href={`/courses/${c.slug}`} style={link}>{c.name}</Link>
                          {hotel && (nextDoor ? ' · next to the hotel' : ` · ${formatDriveTime(driveEstimate(hotel.lat, hotel.lng, c.lat, c.lng).mins)} drive`)}
                          {difficulty && ` · ${difficulty}`}
                        </li>
                      )
                    })}
                  </ul>

                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#222', margin: '14px 0 4px' }}>What’s included</h3>
                  <p style={{ fontSize: 15, lineHeight: 1.6, color: '#444', margin: '0 0 16px' }}>
                    {pkg.room} · {pkg.includes.join(' · ')}
                  </p>

                  <PackageOptions pkg={pkg} source="packages_page" />
                  <p style={{ fontSize: 13, color: '#666', lineHeight: 1.55, margin: '8px 0 0' }}>
                    <strong>Payment:</strong> {pkg.payment}
                  </p>
                </div>
              </article>
            )
          })}
        </div>

        <h2 className="course-directory__town">Before you book</h2>
        {FAQS.map(f => (
          <div key={f.q} style={{ maxWidth: 700, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#222', margin: '0 0 6px' }}>{f.q}</h3>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: '#444', margin: 0 }}>{f.a}</p>
          </div>
        ))}
        <p style={{ maxWidth: 700, fontSize: 15, lineHeight: 1.65, color: '#444' }}>
          Our{' '}
          <Link href="/guide/stay-and-play-golf-packages-in-the-algarve" style={link}>guide to stay and play packages</Link>{' '}
          covers offers sold directly by the resorts. To book the parts yourself, start with the{' '}
          <Link href="/courses" style={link}>golf courses and their green fees</Link>.
        </p>
        <p style={{ maxWidth: 700, fontSize: 13, lineHeight: 1.6, color: '#666', marginTop: 16 }}>
          We check this information but are not responsible for changes or mistakes. Always confirm the price,
          courses and conditions with the seller before you pay. Drive times are estimates.
        </p>
      </main>
    </>
  )
}
