import type { Metadata } from 'next'
import Link from '@/components/Link'
import { LegalPage, LegalH2, LegalNote, legalText as p, legalList as ul, legalLink as a } from '@/components/LegalPage'

const BASE = 'https://www.algarvegolfmap.com'
const TITLE = 'About us'
const DESCRIPTION =
  'Algarve Golf Map is an independent guide that helps golfers compare the Algarve’s courses and plan their trip: where to play, where to stay and how to get around.'

export function generateMetadata(): Metadata {
  const url = `${BASE}/about`
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: `${TITLE} | Algarve Golf Map`, description: DESCRIPTION, url, siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images: ['/og-default.jpg'] },
  }
}

const EMAIL = 'contact@algarvegolfmap.com'

export default function AboutPage() {
  return (
    <LegalPage title={TITLE} path="/about">
      <p style={p}>
        Algarve Golf Map is an independent guide for golfers planning a trip to the Algarve, in
        southern Portugal. We bring the region&apos;s golf courses together in one place, so you
        can compare them and decide where to play, where to stay and how to get around.
      </p>

      <LegalH2>What you&apos;ll find here</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>An <Link href="/" style={a}>interactive map</Link> of the Algarve&apos;s golf courses, with filters for price, handicap rules and more.</li>
        <li>A page for each course with green fees, facilities, dress code, handicap requirements, nearby hotels and how to get there.</li>
        <li>Scorecards, slope ratings and hole-by-hole guides for many of the courses.</li>
        <li>The <Link href="/guide" style={a}>Algarve Golf Guide</Link>: practical articles on weather, transfers, club hire, tee times and more.</li>
      </ul>

      <LegalH2>How we work</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        We research each course using official sources wherever we can, such as the clubs&apos;
        own websites, price lists and scorecards, and we update the site when things change. We
        aren&apos;t owned by any golf course or hotel.
      </p>
      <p style={p}>
        The site is free to use. We earn money from some links: if you book a hotel, tee time,
        car or transfer through them, we may get a commission, at no extra cost to you. We may
        also show advertising.
      </p>

      <LegalNote>
        Prices, rules and opening times change, and we can get things wrong. Always check the
        details with the golf course or provider before you book or travel. See our{' '}
        <a href="/terms" style={a}>terms of use</a>.
      </LegalNote>

      <LegalH2>Contact us</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        Spotted a mistake, have a question or want to work with us? Email{' '}
        <a href={`mailto:${EMAIL}`} style={a}>{EMAIL}</a>. If you run a golf-related business,
        see our <a href="/partners" style={a}>partners page</a>.
      </p>
    </LegalPage>
  )
}
