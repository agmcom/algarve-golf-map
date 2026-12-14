import type { Metadata } from 'next'
import { LegalPage, LegalH2, LegalNote, legalText as p, legalList as ul, legalLink as a } from '@/components/LegalPage'
import { CookieSettingsLink } from '@/components/CookieBanner'

const BASE = 'https://www.algarvegolfmap.com'
const TITLE = 'Privacy policy'
const DESCRIPTION =
  'What personal data Algarve Golf Map collects when you use the site, send a message or write a review, why, who handles it and how to exercise your rights.'

export function generateMetadata(): Metadata {
  const url = `${BASE}/privacy-policy`
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: `${TITLE} | Algarve Golf Map`, description: DESCRIPTION, url, siteName: 'Algarve Golf Map', locale: 'en_GB', type: 'website', images: ['/og-default.jpg'] },
  }
}

const EMAIL = 'contact@algarvegolfmap.com'

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title={TITLE} path="/privacy-policy" updated="11 December 2026">
      <p style={p}>
        This policy explains what personal data Algarve Golf Map collects, why, who else handles
        it and what rights you have. We collect as little as we can: you can use the whole site
        without telling us who you are.
      </p>

      <LegalNote>
        <strong>In short:</strong> we don&apos;t sell your data. We only get your name and email if
        you send us a message or write a review. Analytics and advertising cookies are only used
        if you accept them.
      </LegalNote>

      <LegalH2>Who we are</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        Algarve Golf Map (www.algarvegolfmap.com) is responsible for the personal data described
        here. For anything about your data, email{' '}
        <a href={`mailto:${EMAIL}`} style={a}>{EMAIL}</a>.
      </p>

      <LegalH2>What we collect and why</LegalH2>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#222', margin: '16px 0 0' }}>When you browse the site</h3>
      <ul style={ul}>
        <li>
          Like any website, our hosting provider receives technical data such as your IP address
          and browser type so it can deliver the pages and protect the site against attacks. We
          rely on our legitimate interest in running a secure website.
        </li>
        <li>
          We count page views in our own database. That count stores the page and the site you
          came from, nothing that identifies you, and it doesn&apos;t use cookies.
        </li>
        <li>
          With your consent, Google Analytics, Google Ads and Stay22 use cookies or similar
          storage. Our <a href="/cookie-policy" style={a}>cookie policy</a> lists each one. You can
          change your choice at any time: <CookieSettingsLink style={{ ...a, fontSize: 15, textDecoration: 'underline' }} />.
        </li>
      </ul>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#222', margin: '20px 0 0' }}>When you send us a message</h3>
      <ul style={ul}>
        <li>
          The contact form asks for your name, email and message. The partner form also asks for
          your business name, type of business and website.
        </li>
        <li>
          The form sends this to our inbox by email. We use it only to reply to you and, for
          partner enquiries, to discuss working together. We rely on your request and on our
          legitimate interest in answering it.
        </li>
        <li>We keep messages only as long as we need them to deal with your enquiry.</li>
      </ul>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#222', margin: '20px 0 0' }}>When you write a review</h3>
      <ul style={ul}>
        <li>
          We collect your name, email address, country and handicap (both optional), the month
          you played and your review.
        </li>
        <li>
          We publish your review with your first name, country and handicap. Your email is never
          shown or shared. We use it only to send you a link to confirm the review, and to contact
          you about it if needed.
        </li>
        <li>
          To stop spam we also store a coded version of your IP address, which can&apos;t be
          turned back into the address.
        </li>
        <li>
          We rely on your consent, which you give with the tick box on the form. Reviews stay
          on the site while they are published. You can ask us to remove your review and your
          data at any time.
        </li>
      </ul>

      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#222', margin: '20px 0 0' }}>When you click to another website</h3>
      <p style={{ ...p, marginTop: 8 }}>
        Some links take you to hotel, tee-time, car hire or transfer websites, and we may earn a
        commission if you book. Anything you enter there, such as your name or payment details,
        goes to that company under its own privacy policy, not to us. Those companies may tell us
        that a booking was made so they can pay our commission. Our Booking.com and Expedia hotel
        links, and our Booking.com car hire and transfer links, pass through Stay22, which records the click and which of our pages it came from.
      </p>

      <LegalH2>Who handles your data for us</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>We use these service providers. They only use the data to provide their service:</p>
      <ul style={ul}>
        <li><strong>Vercel</strong>: hosts the website.</li>
        <li><strong>Supabase</strong>: stores our database, including reviews.</li>
        <li><strong>Resend</strong>: sends emails from the site, such as form messages and review confirmations.</li>
        <li><strong>Our email provider</strong>: receives the messages sent to {EMAIL}.</li>
        <li><strong>Mapbox</strong>: shows the interactive maps.</li>
        <li><strong>Google</strong> (Analytics and Ads) and <strong>Stay22</strong>&apos;s script: only with your consent, as explained in the <a href="/cookie-policy" style={a}>cookie policy</a>.</li>
      </ul>
      <p style={p}>
        Some of these providers may handle data outside the European Economic Area or the UK. When
        they do, they use the safeguards required by law, such as the European Commission&apos;s
        standard contractual clauses.
      </p>
      <p style={p}>
        We don&apos;t sell or rent your personal data. We would only share it with others if the
        law required us to.
      </p>

      <LegalH2>Your rights</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>Under data protection law (the GDPR, and the UK GDPR for UK visitors) you can ask us to:</p>
      <ul style={ul}>
        <li>see the personal data we hold about you;</li>
        <li>correct it if it&apos;s wrong;</li>
        <li>delete it;</li>
        <li>limit how we use it, or object to us using it;</li>
        <li>give you a copy in a format you can take elsewhere.</li>
      </ul>
      <p style={p}>
        Where we rely on your consent, you can withdraw it at any time. Doing so doesn&apos;t affect
        what we did before. To use any of these rights, email{' '}
        <a href={`mailto:${EMAIL}`} style={a}>{EMAIL}</a>. We&apos;ll reply within one month.
      </p>
      <p style={p}>
        If you&apos;re unhappy with how we handle your data, you can complain to the Portuguese data
        protection authority, the CNPD (<a href="https://www.cnpd.pt" style={a} rel="noopener" target="_blank">www.cnpd.pt</a>),
        or to the authority in the country where you live, such as the ICO in the UK. We&apos;d
        appreciate the chance to sort it out first, so please contact us.
      </p>

      <LegalH2>Children</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        The site is meant for adults planning golf trips. We don&apos;t knowingly collect data from
        anyone under 16. If you think a child has sent us their data, tell us and we&apos;ll delete it.
      </p>

      <LegalH2>Security</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        The site uses an encrypted connection (HTTPS), and access to our database and inbox is
        protected. No system is completely secure, but we take reasonable steps to protect your data.
      </p>

      <LegalH2>Changes to this policy</LegalH2>
      <p style={{ ...p, marginTop: 0 }}>
        We may update this policy when the site changes. The date at the top shows the latest version.
        See also our <a href="/terms" style={a}>terms of use</a>.
      </p>
    </LegalPage>
  )
}
