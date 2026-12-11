import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import { GUIDE_SEO } from '@/lib/guide-seo'
import { pickDescription, withSiteName } from '@/lib/seo'
import { getGuidePostBySlug, getAllGuidePostSlugs, getCourseBySlug, getHotelBySlug, getShopBySlug, getRelatedGuidePosts } from '@/lib/queries'
import type { GuideBlock, GuideCardRefType, GuideHotelBlock, GuidePost } from '@/types/database'
import { CATEGORY_LABELS } from '@/lib/guideCategories'
import { hotelAffiliateUrl } from '@/lib/affiliate'
import { renderInlineText } from '@/lib/richText'
import { SiteHeader } from '@/components/SiteHeader'
import { SocialLinks } from '@/components/SocialLinks'
import { ShareButtons } from '@/components/ShareButtons'
import { GuideHotelMap } from '@/components/GuideHotelMap'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { img, heroSrcSet } from '@/lib/img'

const BASE = 'https://www.algarvegolfmap.com'

const PEXELS_FALLBACK =
  'https://images.pexels.com/photos/6048946/pexels-photo-6048946.jpeg?auto=compress&cs=tinysrgb&w=1400&h=600&fit=crop'

interface ResolvedCard {
  href: string
  icon: string
  title: string
  subtitle: string
  meta: string
  image: string | null
}

async function resolveCard(refType: GuideCardRefType, slug: string): Promise<ResolvedCard | null> {
  if (refType === 'course') {
    const c = await getCourseBySlug(slug)
    if (!c) return null
    return {
      href: `/courses/${c.slug}`,
      icon: '⛳',
      title: c.name,
      subtitle: `${c.town} · ${c.holes} holes${c.par ? ` · par ${c.par}` : ''}`,
      meta: c.price_from != null ? `from €${c.price_from}` : '',
      image: c.photos?.find(p => p.is_hero)?.url ?? c.photos?.[0]?.url ?? null,
    }
  }
  if (refType === 'hotel') {
    const h = await getHotelBySlug(slug)
    if (!h) return null
    return {
      href: `/hotels/${h.slug}`,
      icon: '🏨',
      title: h.name,
      subtitle: `${h.town}${h.stars ? ` · ${'★'.repeat(h.stars)}` : ''}`,
      meta: h.price_from != null ? `from €${h.price_from}/night` : '',
      image: h.photos?.find(p => p.is_hero)?.url ?? h.photos?.[0]?.url ?? null,
    }
  }
  const s = await getShopBySlug(slug)
  if (!s || !s.slug) return null
  return {
    href: `/shops/${s.slug}`,
    icon: '🛍️',
    title: s.name,
    subtitle: `${s.town}${s.offers_rental ? ' · Club rental' : ''}`,
    meta: '',
    image: s.photo_url ?? null,
  }
}

// Outline icons (24×24, stroked) that a table block can show before each row label via rowIcons.
const TABLE_ICONS: Record<string, string[]> = {
  sun: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z', 'M12 2v2', 'M12 20v2', 'm4.93 4.93 1.41 1.41', 'm17.66 17.66 1.41 1.41',
    'M2 12h2', 'M20 12h2', 'm6.34 17.66-1.41 1.41', 'm19.07 4.93-1.41 1.41'],
  moon: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z'],
  'cloud-rain': ['M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2', 'M16 14v6', 'M8 14v6', 'M12 16v6'],
  droplet: ['M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z'],
  umbrella: ['M22 12a10.06 10.06 1 0 0-20 0Z', 'M12 12v8a2 2 0 0 0 4 0', 'M12 2v1'],
  clock: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z', 'M12 6v6l4 2'],
  sunset: ['M12 10V2', 'm4.93 10.93 1.41 1.41', 'M2 18h2', 'M20 18h2', 'm19.07 10.93-1.41 1.41', 'M22 22H2',
    'm16 6-4 4-4-4', 'M16 18a4 4 0 0 0-8 0'],
  sunrise: ['M12 2v8', 'm4.93 10.93 1.41 1.41', 'M2 18h2', 'M20 18h2', 'm19.07 10.93-1.41 1.41', 'M22 22H2',
    'm8 6 4-4 4 4', 'M16 18a4 4 0 0 0-8 0'],
  thermometer: ['M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z'],
}

// Local draft preview: with GUIDE_PREVIEW_DRAFTS=1 (never set in production) unpublished
// posts render too, so a draft can be checked on the dev server before publishing.
async function loadPost(slug: string) {
  const post = await getGuidePostBySlug(slug)
  if (post || process.env.GUIDE_PREVIEW_DRAFTS !== '1') return post
  const { data } = await supabaseAdmin.from('guide_posts').select('*').eq('slug', slug).maybeSingle()
  return (data as GuidePost | null) ?? null
}

export async function generateStaticParams() {
  const slugs = await getAllGuidePostSlugs()
  return slugs.map(slug => ({ slug }))
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params
  const post = await loadPost(slug)
  if (!post) return {}

  const seo = GUIDE_SEO[slug] ?? {}
  const title = seo.title ?? post.title
  const description = seo.description ?? pickDescription([post.excerpt ?? `${post.title} — a guide from Algarve Golf Map.`])
  const canonicalUrl = `${BASE}/guide/${slug}`
  const ogImages = post.hero_image_url
    ? [{ url: post.hero_image_url, width: 1400, height: 600, alt: post.hero_image_alt ?? post.title }]
    : []

  return {
    title: withSiteName(title),
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Algarve Golf Map',
      locale: 'en_GB',
      type: 'article',
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImages.map(i => i.url),
    },
  }
}

export default async function GuidePostPage(
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const post = await loadPost(slug)
  if (!post) notFound()

  const cardBlocks = post.content.filter(b => b.type === 'card')
  const cardEntries = await Promise.all(
    cardBlocks.map(async b => [`${b.refType}:${b.slug}`, await resolveCard(b.refType, b.slug)] as const)
  )
  const cardData = new Map(cardEntries)

  const relatedPosts = await getRelatedGuidePosts(post.id, post.categories)

  // Hotel list: numbered in article order; each gets an anchor id the map pins reuse
  const hotelBlocks = post.content.filter((b): b is GuideHotelBlock => b.type === 'hotel')
  const hotelNumber = new Map(hotelBlocks.map((b, i) => [b, i + 1]))
  const mapBlock = post.content.find(b => b.type === 'hotelMap')
  const mapCourse = mapBlock?.type === 'hotelMap' ? await getCourseBySlug(mapBlock.courseSlug) : null
  const extraMapCourses = mapBlock?.type === 'hotelMap' && mapBlock.extraCourseSlugs?.length
    ? (await Promise.all(mapBlock.extraCourseSlugs.map(s => getCourseBySlug(s)))).filter(c => c != null)
    : []

  const pageUrl = `${BASE}/guide/${slug}`
  const followAt = followBoxIndex(post.content)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt ?? undefined,
    image: post.hero_image_url ?? undefined,
    datePublished: post.created_at,
    dateModified: post.updated_at,
    author: { '@type': 'Organization', name: 'Algarve Golf Map' },
    publisher: { '@type': 'Organization', name: 'Algarve Golf Map' },
    mainEntityOfPage: pageUrl,
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
      { '@type': 'ListItem', position: 2, name: 'Guide', item: `${BASE}/guide` },
      { '@type': 'ListItem', position: 3, name: post.title, item: pageUrl },
    ],
  }

  const hotelListLd = hotelBlocks.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: post.title,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: hotelBlocks.length,
    itemListElement: hotelBlocks.map((h, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${pageUrl}#hotel-${i + 1}`,
      name: h.name,
    })),
  } : null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/<\//g, '<\\/') }}
      />
      {hotelListLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(hotelListLd).replace(/<\//g, '<\\/') }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div style={{ minHeight: '100vh', background: '#f9f9f9', fontFamily: 'var(--font-body)' }}>
        <SiteHeader back={{ href: '/guide', label: 'Back to guides', shortLabel: 'Guides' }} />

        {/* Hero */}
        <div style={{ position: 'relative', height: 360, background: '#d4e6c3', overflow: 'hidden' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img(post.hero_image_url ?? PEXELS_FALLBACK, 1600)}
            srcSet={heroSrcSet(post.hero_image_url ?? PEXELS_FALLBACK)}
            sizes="100vw"
            alt={post.hero_image_alt ?? post.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to top, rgba(0,0,0,.65) 0%, rgba(0,0,0,.1) 60%)',
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            padding: '32px 32px 28px',
            maxWidth: 760, margin: '0 auto',
          }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {post.categories.map(c => (
                <span key={c} style={{
                  fontSize: 11, fontWeight: 600, padding: '3px 10px',
                  borderRadius: 12, background: 'rgba(255,255,255,.2)',
                  color: '#fff', backdropFilter: 'blur(4px)',
                  letterSpacing: '.04em', textTransform: 'uppercase',
                }}>
                  {CATEGORY_LABELS[c] ?? c}
                </span>
              ))}
            </div>
            <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.2 }}>
              {post.title}
            </h1>
          </div>
        </div>

        {/* Content */}
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 24px 80px' }}>
          <nav aria-label="Breadcrumb" style={{ marginBottom: 28 }}>
            <ol style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 8px', listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: '#6a6a6a' }}>
              <li><Link href="/" style={{ color: '#6a6a6a', textDecoration: 'none' }}>Home</Link></li>
              <li aria-hidden="true">›</li>
              <li><Link href="/guide" style={{ color: '#6a6a6a', textDecoration: 'none' }}>Guide</Link></li>
              <li aria-hidden="true">›</li>
              <li aria-current="page" style={{ color: '#222', fontWeight: 600 }}>{post.title}</li>
            </ol>
          </nav>

          {post.excerpt && (
            <p style={{ fontSize: 18, lineHeight: 1.6, color: '#555', margin: '0 0 32px', fontWeight: 500 }}>
              {post.excerpt}
            </p>
          )}

          <div>
            {insertAt(post.content.map((block, i) => {
              if (block.type === 'heading') {
                const Tag = block.level === 3 ? 'h3' : 'h2'
                return (
                  <Tag key={i} style={{
                    fontSize: block.level === 3 ? 19 : 23, fontWeight: 700, color: '#222',
                    margin: '32px 0 14px', lineHeight: 1.3,
                  }}>
                    {block.text}
                  </Tag>
                )
              }
              if (block.type === 'paragraph') {
                return (
                  <p key={i} style={{ fontSize: 17, lineHeight: 1.75, color: '#333', margin: '0 0 20px' }}>
                    {renderInlineText(block.text)}
                  </p>
                )
              }
              if (block.type === 'image' && block.url) {
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={img(block.url, 1600)}
                    srcSet={heroSrcSet(block.url)}
                    sizes="(max-width: 760px) 100vw, 760px"
                    alt={block.alt}
                    style={{ width: '100%', borderRadius: 14, display: 'block', margin: '8px 0 28px' }}
                  />
                )
              }
              if (block.type === 'card') {
                const card = cardData.get(`${block.refType}:${block.slug}`)
                if (!card) return null
                const showPhoto = block.withPhoto && card.image
                return (
                  <Link key={i} href={card.href} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: showPhoto ? 10 : '14px 16px', borderRadius: 14, margin: '8px 0 28px',
                    border: '1px solid #ebebeb', background: '#fff',
                    textDecoration: 'none', gap: 14,
                  }}>
                    {showPhoto && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img(card.image!, 192)}
                        alt={card.title}
                        style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {card.icon} {card.title}
                      </div>
                      <div style={{ fontSize: 12, color: '#6a6a6a', marginTop: 3 }}>
                        {card.subtitle}
                      </div>
                    </div>
                    {card.meta && (
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#222', flexShrink: 0, paddingRight: showPhoto ? 6 : 0 }}>{card.meta}</div>
                    )}
                  </Link>
                )
              }
              if (block.type === 'hotel') {
                return <GuideHotelEntry key={i} hotel={block} n={hotelNumber.get(block)!} />
              }
              if (block.type === 'table') {
                return (
                  <figure key={i} style={{ margin: '8px 0 28px' }}>
                    <div style={{ overflowX: 'auto', borderRadius: 14, border: '1px solid #ebebeb', background: '#fff' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, color: '#333' }}>
                        {block.caption && (
                          <caption style={{ textAlign: 'left', padding: '14px 16px 4px', fontSize: 15, fontWeight: 700, color: '#222' }}>
                            {block.caption}
                          </caption>
                        )}
                        <thead>
                          <tr>
                            {block.headers.map((h, j) => (
                              <th key={j} scope="col" style={{
                                textAlign: 'left', padding: '10px 10px', fontSize: 13, fontWeight: 700,
                                color: '#6a6a6a', borderBottom: '1px solid #ebebeb', verticalAlign: 'bottom',
                              }}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row, r) => (
                            <tr key={r} style={{ borderTop: r === 0 ? 'none' : '1px solid #f2f2f2' }}>
                              {row.map((cell, c) => {
                                const Cell = c === 0 ? 'th' : 'td'
                                const icon = c === 0 ? TABLE_ICONS[block.rowIcons?.[r] ?? ''] : undefined
                                return (
                                  <Cell key={c} scope={c === 0 ? 'row' : undefined} style={{
                                    textAlign: 'left', padding: '10px 10px', lineHeight: 1.45,
                                    fontWeight: c === 0 ? 600 : 400, color: c === 0 ? '#222' : '#333',
                                  }}>
                                    {icon ? (
                                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2B6090" strokeWidth="2"
                                          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                                          {icon.map((d, k) => <path key={k} d={d} />)}
                                        </svg>
                                        <span>{renderInlineText(cell)}</span>
                                      </span>
                                    ) : renderInlineText(cell)}
                                  </Cell>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {block.note && (
                      <figcaption style={{ fontSize: 13, color: '#6a6a6a', marginTop: 8, lineHeight: 1.5 }}>
                        {renderInlineText(block.note)}
                      </figcaption>
                    )}
                  </figure>
                )
              }
              if (block.type === 'findYourBase') {
                const href = block.courseSlugs?.length ? `/?base=${block.courseSlugs.join(',')}` : '/?base=1'
                return (
                  <aside key={i} style={{ background: '#EEF4FA', border: '1px solid #CFE0F0', borderRadius: 14, padding: '16px 20px', margin: '4px 0 26px' }}>
                    {block.title && <div style={{ fontSize: 17, fontWeight: 800, color: '#1E4A72', marginBottom: 6 }}>🛏️ {block.title}</div>}
                    {block.text && <p style={{ fontSize: 15.5, lineHeight: 1.6, color: '#333', margin: '0 0 12px' }}>{renderInlineText(block.text)}</p>}
                    <Link
                      href={href}
                      data-fyb-click={block.courseSlugs?.length ? 'preset' : 'open'}
                      style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 18px', borderRadius: 10, background: '#2B6090', color: '#fff', fontSize: 15, fontWeight: 700, textDecoration: 'none' }}
                    >
                      {block.buttonLabel ?? 'Open Find Your Base'} →
                    </Link>
                  </aside>
                )
              }
              if (block.type === 'hotelMap' && mapCourse) {
                return (
                  <GuideHotelMap
                    key={i}
                    course={{ name: mapCourse.name, slug: mapCourse.slug, lat: mapCourse.lat, lng: mapCourse.lng }}
                    extraCourses={extraMapCourses.map(c => ({ name: c.name, slug: c.slug, lat: c.lat, lng: c.lng }))}
                    hotels={hotelBlocks.map((h, j) => ({
                      name: h.name, lat: h.lat, lng: h.lng, bookingUrl: hotelAffiliateUrl(h.bookingUrl, h),
                      ctaId: `hotel-cta-${j + 1}`,
                      sub: h.priceFrom != null ? `from ~€${h.priceFrom}` : (h.tier ?? ''),
                    }))}
                  />
                )
              }
              return null
            }), followAt, <FollowBox key="follow" />)}
          </div>

          <p style={{ marginTop: 36, marginBottom: 0, fontSize: 13, lineHeight: 1.6, color: '#767676' }}>
            Prices, rules and availability can change. We check our information against official sources where possible, but please
            confirm the details directly with the course, airline or provider before booking. This guide may contain affiliate
            links: if you book through them, we may earn a commission.
          </p>

          <div style={{ marginTop: 28, paddingTop: 28, borderTop: '1px solid #ebebeb' }}>
            <Link
              href="/"
              style={{
                display: 'inline-block', padding: '12px 24px', borderRadius: 12,
                background: '#2B6090', color: '#fff', fontSize: 14, fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Explore golf courses on the map →
            </Link>
          </div>

          <div style={{
            marginTop: 28, padding: '18px 22px', borderRadius: 14,
            background: '#fff', border: '1px solid #ebebeb',
          }}>
            <ShareButtons url={pageUrl} title={post.title} />
          </div>

          {relatedPosts.length > 0 && (
            <div style={{ marginTop: 44 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#222', margin: '0 0 16px' }}>Related Guides</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                {relatedPosts.map(related => (
                  <a
                    key={related.id}
                    href={`/guide/${related.slug}`}
                    style={{
                      display: 'flex', flexDirection: 'column', borderRadius: 14,
                      border: '1px solid #ebebeb', background: '#fff',
                      textDecoration: 'none', overflow: 'hidden',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img(related.hero_image_url ?? PEXELS_FALLBACK, 640)}
                      alt={related.hero_image_alt ?? related.title}
                      style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#222', lineHeight: 1.35 }}>
                        {related.title}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

// Places the "Follow us" box roughly halfway through the article, never inside a
// hotel list or right after the hotel map. Prefers a heading near the middle; posts
// built around a hotel list get it just before the list starts; otherwise it goes
// at the block boundary closest to the middle.
function followBoxIndex(content: GuideBlock[]): number | null {
  if (content.length < 2) return null
  const textLength = (b: GuideBlock) =>
    b.type === 'paragraph' || b.type === 'heading' ? b.text.length : 400
  const total = content.reduce((sum, b) => sum + textLength(b), 0)
  const firstHotel = content.findIndex(b => b.type === 'hotel')
  const lastHotel = content.findLastIndex(b => b.type === 'hotel')

  const candidates: { i: number; share: number; heading: boolean }[] = []
  let before = 0
  content.forEach((b, i) => {
    const share = before / total
    before += textLength(b)
    if (i === 0) return
    if (firstHotel !== -1 && i > firstHotel && i <= lastHotel) return
    if (content[i - 1].type === 'hotelMap') return
    candidates.push({ i, share, heading: b.type === 'heading' })
  })
  const closest = (list: typeof candidates) =>
    list.reduce<(typeof candidates)[number] | null>(
      (best, c) => (!best || Math.abs(c.share - 0.5) < Math.abs(best.share - 0.5) ? c : best), null)?.i ?? null

  const midHeading = closest(candidates.filter(c => c.heading && c.share >= 0.3 && c.share <= 0.7))
  if (midHeading != null) return midHeading
  if (firstHotel > 0) return content[firstHotel - 1].type === 'heading' ? firstHotel - 1 : firstHotel
  return closest(candidates)
}

function insertAt(nodes: React.ReactNode[], index: number | null, node: React.ReactNode) {
  return index == null ? nodes : [...nodes.slice(0, index), node, ...nodes.slice(index)]
}

function FollowBox() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14,
      margin: '12px 0 28px', padding: '18px 22px', borderRadius: 14,
      background: '#fff', border: '1px solid #ebebeb',
    }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: '#222' }}>
        Enjoying this guide? Follow us for more Algarve golf tips
      </div>
      <SocialLinks size={22} color="#6a6a6a" />
    </div>
  )
}

function GuideHotelEntry({ hotel, n }: { hotel: GuideHotelBlock; n: number }) {
  const facts: [string, string][] = []
  if (hotel.locationLabel) {
    facts.push(['Where', hotel.locationLabel])
  } else if (hotel.distanceLabel) {
    facts.push(['From the course', hotel.distanceLabel])
  } else if (hotel.distanceKm != null) {
    facts.push(['From the course', `${hotel.distanceKm.toLocaleString('en-GB', { maximumFractionDigits: 1 })} km${hotel.driveMin != null ? ` · ${hotel.driveMin === 0 ? 'walk' : `about ${hotel.driveMin} min drive`}` : ''}`])
  }
  if (hotel.priceFrom != null) facts.push(['Price', `from about €${hotel.priceFrom} a night`])
  if (hotel.rating != null) {
    facts.push(['Guest rating', `${hotel.rating.toFixed(1)}/10${hotel.ratingSource ? ` on ${hotel.ratingSource}` : ''}${hotel.reviewCount ? ` (${hotel.reviewCount.toLocaleString('en-GB')} reviews)` : ''}`])
  }
  if (hotel.breakfast) facts.push(['Breakfast', hotel.breakfast])

  return (
    <section id={`hotel-${n}`} style={{
      background: '#fff', border: '1px solid #ebebeb', borderRadius: 14,
      padding: '20px 22px', margin: '0 0 24px', scrollMarginTop: 80,
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: '#222', margin: 0, lineHeight: 1.3 }}>
          {`${n}. ${hotel.name}`}
        </h3>
        {hotel.tier && (
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12,
            background: hotel.tier.startsWith('On-site') ? '#edf7f2' : '#eef4fa',
            color: hotel.tier.startsWith('On-site') ? '#22a06b' : '#2B6090',
            textTransform: 'uppercase', letterSpacing: '.04em', whiteSpace: 'nowrap',
          }}>
            {hotel.tier}
          </span>
        )}
      </div>

      {facts.length > 0 && (
        <dl style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '10px 16px', margin: '16px 0 0', padding: '14px 0', borderTop: '1px solid #f0f0f0', borderBottom: '1px solid #f0f0f0',
        }}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt style={{ fontSize: 11, fontWeight: 700, color: '#8a8a8a', textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</dt>
              <dd style={{ fontSize: 14, color: '#222', margin: '3px 0 0', fontWeight: 600 }}>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <p style={{ fontSize: 16, lineHeight: 1.7, color: '#333', margin: '16px 0 0' }}>
        {renderInlineText(hotel.text)}
      </p>

      {hotel.perks && hotel.perks.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {hotel.perks.map(p => (
            <li key={p} style={{
              fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 12,
              background: '#f4f6f8', color: '#3a4a5a', border: '1px solid #e4e9ee',
            }}>
              {p}
            </li>
          ))}
        </ul>
      )}

      <a
        id={`hotel-cta-${n}`}
        href={hotelAffiliateUrl(hotel.bookingUrl, hotel)}
        target="_blank"
        rel="noopener noreferrer"
        data-hotel-click="guide_hotel_list"
        data-hotel-name={hotel.name}
        style={{
          display: 'inline-block', marginTop: 18, padding: '10px 18px', borderRadius: 10,
          background: '#2B6090', color: '#fff', fontSize: 14, fontWeight: 700, textDecoration: 'none',
        }}
      >
        Check prices for {hotel.name} →
      </a>
    </section>
  )
}
