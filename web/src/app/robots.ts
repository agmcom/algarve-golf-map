import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
      // SEO-tool and scraper crawlers: they bring no visitors but crawl every page,
      // and each page they fetch counts against Vercel's ISR-reads quota.
      {
        userAgent: ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'PetalBot', 'DataForSeoBot', 'Bytespider', 'serpstatbot', 'barkrowler'],
        disallow: '/',
      },
    ],
    sitemap: 'https://www.algarvegolfmap.com/sitemap.xml',
    host: 'https://www.algarvegolfmap.com',
  }
}
