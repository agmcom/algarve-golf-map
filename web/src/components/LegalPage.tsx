import Link from '@/components/Link'
import { SiteHeader } from './SiteHeader'

// Shared shell for the legal pages (privacy policy, terms of use) and About us.

const BASE = 'https://www.algarvegolfmap.com'

export const legalText: React.CSSProperties = { maxWidth: 700, fontSize: 15, lineHeight: 1.7, color: '#444', margin: '12px 0 0' }
export const legalList: React.CSSProperties = { maxWidth: 700, fontSize: 15, lineHeight: 1.7, color: '#444', margin: '8px 0 0', paddingLeft: 22, listStyleType: 'disc', display: 'grid', gap: 6 }
export const legalLink: React.CSSProperties = { color: '#2B6090', fontWeight: 600 }

export function LegalNote({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ maxWidth: 700, margin: '20px 0 0', padding: '14px 16px', borderRadius: 12, background: '#eef4fa', border: '1px solid #cfdcea', fontSize: 15, lineHeight: 1.65, color: '#22405e' }}>
      {children}
    </div>
  )
}

export function LegalH2({ children }: { children: React.ReactNode }) {
  return <h2 className="course-directory__town">{children}</h2>
}

export function LegalPage({ title, path, updated, children }: {
  title: string
  path: string
  updated?: string
  children: React.ReactNode
}) {
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: title, item: `${BASE}${path}` },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <SiteHeader />

      <section className="course-directory">
        <nav aria-label="Breadcrumb" style={{ marginBottom: 8 }}>
          <ol style={{ display: 'flex', gap: 8, listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: '#6a6a6a' }}>
            <li><Link href="/" style={{ color: '#6a6a6a', textDecoration: 'none' }}>Home</Link></li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" style={{ color: '#222', fontWeight: 600 }}>{title}</li>
          </ol>
        </nav>

        <div className="course-directory__header" style={{ marginTop: 16 }}>
          <h1 className="course-directory__title">{title}</h1>
          {updated && <p className="course-directory__subtitle">Last updated {updated}</p>}
        </div>

        {children}

        <div style={{ height: 40 }} />
      </section>
    </>
  )
}
