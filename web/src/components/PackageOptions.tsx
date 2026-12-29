import { SELLERS, formatChecked, packageUrl, type GolfPackage } from '@/data/packages'

// The bookable options of one golf package. Links carry data-package-click so the site-wide
// GA4 listener in layout.tsx can track them as `package_click`.
export function PackageOptions({ pkg, source }: { pkg: GolfPackage; source: string }) {
  const seller = SELLERS[pkg.seller].name
  return (
    <>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {pkg.options.map(o => (
          <li key={o.url} style={{
            display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px',
            padding: '14px 0', borderTop: '1px solid #ebebeb',
          }}>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: '#222', lineHeight: 1.35 }}>{o.title}</div>
              {o.rounds && <div style={{ fontSize: 13.5, color: '#666', lineHeight: 1.45, marginTop: 2 }}>{o.rounds}</div>}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}>
              {o.priceFrom != null && (
                <span style={{ fontSize: 13, color: '#666', whiteSpace: 'nowrap' }}>
                  from <strong style={{ fontSize: 18, color: '#222' }}>€{o.priceFrom}</strong> pp
                </span>
              )}
              <a
                href={packageUrl(pkg, o)}
                target="_blank"
                rel="sponsored noopener noreferrer"
                data-package-click={source}
                data-package-name={`${pkg.hotelName}: ${o.title}`}
                aria-label={`${o.priceFrom != null ? 'View' : 'Check price of'} ${o.title} at ${pkg.hotelName} on ${seller}`}
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  minHeight: 44, padding: '0 16px', borderRadius: 10,
                  background: '#2B6090', color: '#fff', fontSize: 14, fontWeight: 700,
                  textDecoration: 'none', whiteSpace: 'nowrap',
                }}
              >
                {o.priceFrom != null ? `View on ${seller}` : 'Check price'}
              </a>
            </div>
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 13, color: '#666', lineHeight: 1.55, margin: 0, paddingTop: 12, borderTop: '1px solid #ebebeb' }}>
        {pkg.priceNote} Prices seen on {formatChecked(pkg.checked)}; they change with your dates, so confirm with {seller}.
      </p>
    </>
  )
}
