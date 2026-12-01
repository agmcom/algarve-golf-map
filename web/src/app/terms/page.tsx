import type { Metadata } from 'next'
import { LegalPage, LegalH2, LegalNote, legalText as p, legalList as ul, legalLink as a } from '@/components/LegalPage'

const BASE = 'https://www.algarvegolfmap.com'
const TITLE = 'Terms of use'
const DESCRIPTION =
  'The terms for using Algarve Golf Map: information is for guidance only and must be checked with the course or provider, plus affiliate links, reviews and liability.'

export function generateMetadata(): Metadata {
  const url = `${BASE}/terms`
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: `${TITLE} | Algarve Golf Map`, description: DESCRIPTION, url, siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images: ['/og-default.jpg'] },
  }
}

const EMAIL = 'contact@algarvegolfmap.com'

export default function TermsPage() {
  return (
    <LegalPage title={TITLE} path="/terms" updated="1 December 2026">
      <p style={p}>
        These terms apply to everyone who uses Algarve Golf Map (www.algarvegolfmap.com). By
        using the site you accept them. If you don&apos;t agree, please don&apos;t use the site.
      </p>

      <LegalNote>
        <strong>Please check before you book or travel.</strong> Everything on this site is for
        general guidance only. Prices, opening times, handicap rules, dress codes, buggy rules,
        course status, distances and other details change, sometimes without notice, and we can
        get things wrong. Always confirm the information with the golf course, hotel or other
        provider before you book, pay or travel. Algarve Golf Map is not responsible for
        decisions you make based on information on this site.
      </LegalNote>

      <LegalH2>What Algarve Golf Map is</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>An independent guide to golf in the Algarve. We are not part of, and don&apos;t speak for, any golf course, hotel or other business we list, unless we clearly say so.</li>
        <li>We don&apos;t sell tee times, rooms, transfers or anything else. When you book, you book directly with another company, under that company&apos;s own terms, prices and cancellation rules.</li>
        <li>Using the site is free.</li>
      </ul>

      <LegalH2>Accuracy of the information</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        We work hard to keep the site accurate and up to date, and we use official sources where we
        can. Even so:
      </p>
      <ul style={ul}>
        <li>
          <strong>Prices</strong> are indicative. They may be out of date, depend on the date,
          season and time of day, and may not include extras such as buggies, trolleys or club hire.
        </li>
        <li>
          <strong>Rules and facilities</strong> (handicap limits, dress codes, buggies, practice
          areas, restaurants, opening days) are set by each course and can change at any time.
        </li>
        <li>
          <strong>Maps, distances and drive times</strong> are approximate. Check your route before
          you travel.
        </li>
        <li>
          <strong>Weather, seasons and course conditions</strong> are general descriptions, not a
          forecast or a promise.
        </li>
        <li>
          <strong>Guide articles</strong> share our research and opinions to help you plan. They
          are not professional, legal, medical or travel advice.
        </li>
      </ul>
      <p style={p}>
        We make no promise that the information is complete, correct or current, and you use it at
        your own risk. If you spot a mistake, please tell us at{' '}
        <a href={`mailto:${EMAIL}`} style={a}>{EMAIL}</a>{' '}and we&apos;ll fix it.
      </p>

      <LegalH2>Links and commissions</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>
          Some links to hotels, tee-time sites, car hire and transfers are affiliate links. If you
          book through them, we may earn a commission. It doesn&apos;t change the price you pay, and
          it&apos;s how we keep the site free.
        </li>
        <li>
          Other websites are run by other companies. We don&apos;t control them and aren&apos;t
          responsible for their content, prices, services, availability or privacy practices.
          Any booking or purchase is between you and them.
        </li>
      </ul>

      <LegalH2>Reviews and other content you send us</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>Reviews are the personal opinions of the golfers who write them, not the views of Algarve Golf Map.</li>
        <li>
          Only review a course you have actually played. Be honest and respectful: no insults,
          personal attacks, discrimination, advertising, links, other people&apos;s personal data
          or anything illegal.
        </li>
        <li>We check every review before publishing it, and we may refuse, shorten or remove any review without giving a reason.</li>
        <li>
          When you send a review, you allow us to publish it on the site, free of charge and for
          as long as we keep it online. You can ask us to remove it at any time.
        </li>
        <li>How we handle your personal data is explained in our <a href="/privacy-policy" style={a}>privacy policy</a>.</li>
      </ul>

      <LegalH2>Using our content</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>
          The text, maps, data and design of this site belong to Algarve Golf Map or to the people
          who licensed them to us. Photos and logos of courses, hotels and other businesses belong
          to their owners.
        </li>
        <li>You&apos;re welcome to share links to our pages and to print pages for your own trip.</li>
        <li>
          Please don&apos;t copy, republish or sell our content, or collect it in bulk with
          automated tools, without our written permission.
        </li>
      </ul>

      <LegalH2>Using the site fairly</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        Don&apos;t use the site for anything illegal, try to break or overload it, get into areas
        that aren&apos;t public, or send spam or harmful code through our forms.
      </p>

      <LegalH2>Our liability</LegalH2>
      <ul style={{ ...ul, marginTop: 0 }}>
        <li>
          As far as the law allows, Algarve Golf Map is not liable for any loss or damage that comes
          from using the site or relying on its information. This includes, for example, a wasted
          journey, a price that has changed, a course that is closed or full, or a booking problem
          with another company.
        </li>
        <li>
          We don&apos;t promise that the site will always be available or free of errors, and we
          may change, pause or remove any part of it at any time.
        </li>
        <li>
          Nothing in these terms limits any liability that the law doesn&apos;t allow us to limit,
          or takes away your rights as a consumer.
        </li>
      </ul>

      <LegalH2>Changes to these terms</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        We may update these terms from time to time. The date at the top shows the latest version,
        and the version on the site when you use it is the one that applies.
      </p>

      <LegalH2>Law</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        These terms are governed by Portuguese law. If you&apos;re a consumer, you also keep the
        protections given by the law of the country where you live.
      </p>

      <LegalH2>Contact</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        Questions about these terms? Email <a href={`mailto:${EMAIL}`} style={a}>{EMAIL}</a>.
      </p>
    </LegalPage>
  )
}
