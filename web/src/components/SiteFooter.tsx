import { SocialLinks } from './SocialLinks'
import { CookieSettingsLink } from './CookieBanner'

const LINKS = [
  { href: '/', label: 'Golf Courses in the Algarve' },
  { href: '/algarve-9-hole-courses', label: 'Algarve 9 Hole Golf Courses' },
  { href: '/driving-ranges', label: 'Driving Ranges in the Algarve' },
  { href: '/club-rental', label: 'Golf Club Rental in the Algarve' },
  { href: '/golf-resorts', label: 'Golf Resorts in the Algarve' },
  { href: '/golf-packages', label: 'Golf Packages in the Algarve' },
  { href: '/shops', label: 'Golf Shops in the Algarve' },
  { href: '/golf-academies', label: 'Golf Academies in the Algarve' },
  { href: '/guide', label: 'Algarve Golf Guide' },
  { href: '/partners', label: 'Partner with us' },
  { href: '/about', label: 'About us' },
]

export function SiteFooter() {
  return (
    <footer style={{
      borderTop: '1px solid #ebebeb',
      background: '#fafafa',
      padding: '32px 24px',
    }}>
      <div style={{
        maxWidth: 900,
        margin: '0 auto',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}>
        <nav aria-label="Footer">
          <ul style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 24px',
            listStyle: 'none',
            padding: 0,
            margin: 0,
          }}>
            {LINKS.map(link => (
              <li key={link.href}>
                <a
                  href={link.href}
                  style={{ fontSize: 13, fontWeight: 500, color: '#6a6a6a', textDecoration: 'none' }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
          <a href="/terms" style={{ fontSize: 12, color: '#9a9a9a', textDecoration: 'none' }}>Terms of use</a>
          <a href="/privacy-policy" style={{ fontSize: 12, color: '#9a9a9a', textDecoration: 'none' }}>Privacy policy</a>
          <a href="/cookie-policy" style={{ fontSize: 12, color: '#9a9a9a', textDecoration: 'none' }}>Cookie policy</a>
          <CookieSettingsLink style={{ fontSize: 12, color: '#9a9a9a' }} />
          <SocialLinks />
          <span style={{ fontSize: 12, color: '#9a9a9a' }}>
            © {new Date().getFullYear()} Algarve Golf Map
          </span>
        </div>
      </div>
      <p style={{ maxWidth: 900, margin: '20px auto 0', fontSize: 12, lineHeight: 1.6, color: '#9a9a9a' }}>
        Information on this site is for general guidance only and can change without notice.
        Always check prices, rules and opening times with the golf course or provider before you
        book or travel. <a href="/terms" style={{ color: '#9a9a9a' }}>Terms of use</a>.
      </p>
    </footer>
  )
}
