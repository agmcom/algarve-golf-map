import Link from '@/components/Link'
import { PackageOptions } from '@/components/PackageOptions'
import type { GolfPackage } from '@/data/packages'

// "Golf packages" section on hotel and course pages.
export function PackagesSection({ packages, title, source, showHotel = false }: {
  packages: GolfPackage[]
  title: string
  source: string
  /** Course pages: name the hotel of each package. */
  showHotel?: boolean
}) {
  if (packages.length === 0) return null
  return (
    <section id="golf-packages" style={{ marginBottom: 36 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: '#222', margin: '0 0 16px', paddingBottom: 10, borderBottom: '2px solid #ebebeb' }}>
        {title}
      </h2>
      <div style={{ display: 'grid', gap: 16 }}>
        {packages.map(p => (
          <div key={p.id} style={{ border: '1px solid #ebebeb', borderRadius: 14, background: '#fff', padding: '16px 18px' }}>
            {showHotel && (
              <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: '0 0 4px', lineHeight: 1.3 }}>
                <Link href={`/golf-packages#${p.id}`} style={{ color: '#2B6090', textDecoration: 'none' }}>{p.hotelName}</Link>
              </h3>
            )}
            <p style={{ fontSize: 14, color: '#555', lineHeight: 1.5, margin: '0 0 12px' }}>
              {p.room}, breakfast and green fees included.
            </p>
            <PackageOptions pkg={p} source={source} />
          </div>
        ))}
      </div>
      <p style={{ fontSize: 13, color: '#666', lineHeight: 1.5, margin: '12px 0 0' }}>
        We may earn a commission if you book.{' '}
        <Link href="/golf-packages" style={{ color: '#2B6090', fontWeight: 600 }}>See more Algarve golf packages</Link>
      </p>
    </section>
  )
}
