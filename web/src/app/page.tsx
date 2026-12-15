import type { Metadata } from 'next'
import { getCourses, getAirports } from '@/lib/queries'
import { HomeClient } from './HomeClient'
import { CourseDirectory } from '@/components/CourseDirectory'
import type { Course } from '@/types/database'

export const revalidate = 86400

export async function generateMetadata(): Promise<Metadata> {
  const count = (await getCourses()).length
  const title = `Algarve Golf Courses Map: Compare All ${count} Courses`
  const description =
    'Interactive map of every golf course in the Algarve, Portugal. Compare green fees, difficulty, ocean views and handicap rules, then plan your golf holiday.'
  return {
    title: { absolute: title },
    description,
    openGraph: { type: 'website', siteName: 'Algarve Golf Map', locale: 'en_GB', title, description, url: '/', images: ['/og-default.jpg'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-default.jpg'] },
  }
}

// Tells Google the site's name, so results show "Algarve Golf Map" instead of the domain.
const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Algarve Golf Map',
  alternateName: ['AlgarveGolfMap', 'algarvegolfmap.com'],
  url: 'https://www.algarvegolfmap.com/',
}

// The map, panel and compare modal are client components, so every field passed to
// HomeClient is shipped to the browser (and counted as Vercel ISR reads). Drop the
// fields they never use; the full rows still go to the server-rendered CourseDirectory.
function forMap(c: Course): Course {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { onsite_hotel, description, blurb, created_at, updated_at, course_map_url, email, ...rest } = c
  const extra = rest as Record<string, unknown>
  delete extra.location
  const hero = c.photos?.find(p => p.is_hero)
  return { ...rest, description: null, blurb: null, created_at: '', updated_at: '', course_map_url: null, email: null, photos: hero ? [hero] : [] } as Course
}

export default async function HomePage() {
  const [courses, airports] = await Promise.all([getCourses(), getAirports()])
  const mapCourses = courses.map(forMap)
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }} />
      <div style={{ height: '100svh', position: 'relative' }}>
        <HomeClient courses={mapCourses} hotels={[]} shops={[]} airports={airports} />
      </div>
      <CourseDirectory courses={courses} />
    </>
  )
}
