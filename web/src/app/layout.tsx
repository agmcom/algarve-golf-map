import type { Metadata } from 'next'
import { Figtree } from 'next/font/google'
import Script from 'next/script'
import { SiteFooter } from '@/components/SiteFooter'
import { CookieBanner } from '@/components/CookieBanner'
import { SiteTracker } from '@/components/SiteTracker'
import './globals.css'

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  display: 'swap',
})

const SITE_URL = 'https://www.algarvegolfmap.com'
const SITE_NAME = 'Algarve Golf Map'
const DEFAULT_DESCRIPTION =
  'Explore and compare every golf course in the Algarve on an interactive map. Filter by price, difficulty, ocean views, and facilities. Plan your perfect golf holiday in Portugal.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Algarve Golf Map — Find & Compare Golf Courses in Portugal',
    template: '%s | Algarve Golf Map',
  },
  description: DEFAULT_DESCRIPTION,
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/logo.svg',
  },
  keywords: [
    'Algarve golf courses',
    'golf Portugal',
    'golf Algarve',
    'golf holidays Portugal',
    'best golf courses Algarve',
    'Algarve golf map',
    'golf Vilamoura',
    'golf Quinta do Lago',
    'golf Vale do Lobo',
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  verification: {
    other: { 'msvalidate.01': 'E48F87A8CAA873FD3D1286775E6B3C6C' },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_GB',
    url: '/',
    title: 'Algarve Golf Map — Find & Compare Golf Courses in Portugal',
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: '/og-default.jpg',
        width: 1200,
        height: 630,
        alt: 'Algarve Golf Map — interactive golf course finder for Portugal',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Algarve Golf Map — Find & Compare Golf Courses in Portugal',
    description: DEFAULT_DESCRIPTION,
    images: ['/og-default.jpg'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" className={`${figtree.variable}`}>
      <head>
        {/* Google AdSense. A plain tag in <head> (not next/script) so Google can see it
            in the HTML when it checks the site. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3647401423490367"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">
        {children}
        <SiteFooter />
        <CookieBanner />
        <SiteTracker />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-95WX0L3Z7W"
          strategy="afterInteractive"
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}

              // Consent Mode v2: everything is denied until the visitor chooses in the
              // cookie banner (src/components/CookieBanner.tsx, same storage key). A stored
              // choice older than 365 days counts as no choice, so the banner asks again.
              var agmConsent = null;
              try {
                agmConsent = JSON.parse(localStorage.getItem('agm_consent_v1') || 'null');
                if (agmConsent && (typeof agmConsent.ts !== 'number' || Date.now() - agmConsent.ts > 365 * 86400000)) agmConsent = null;
              } catch (e) { agmConsent = null; }
              var agmAds = agmConsent && agmConsent.marketing ? 'granted' : 'denied';
              gtag('consent', 'default', {
                analytics_storage: agmConsent && agmConsent.analytics ? 'granted' : 'denied',
                ad_storage: agmAds,
                ad_user_data: agmAds,
                ad_personalization: agmAds
              });
              gtag('set', 'ads_data_redaction', true);

              gtag('js', new Date());
              gtag('config', 'G-95WX0L3Z7W');

              // Affiliate hotel links carry data-hotel-click="<where on the site>".
              // Capture phase so it fires before Stay22 rewrites/opens the link.
              function trackHotelClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-hotel-click]');
                if (!a) return;
                gtag('event', 'hotel_click', {
                  click_source: a.getAttribute('data-hotel-click'),
                  hotel_name: a.getAttribute('data-hotel-name') || '(search)',
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackHotelClick, true);
              document.addEventListener('auxclick', function (e) { if (e.button === 1) trackHotelClick(e); }, true);

              // Direct Stay22 hotel links (src/lib/affiliate.ts): add the current page to the campaign,
              // so the Stay22 panel shows which page earned the click. Stores nothing. Links already
              // rewritten by the Stay22 script (lmaID) carry their own page. Bubble phase on window:
              // runs after the guide map pins copy their link's href, before the browser follows it.
              function tagHotelLink(e) {
                var a = e.target && e.target.closest && e.target.closest('a[href*="www.stay22.com/allez/"]');
                if (!a) return;
                try {
                  var u = new URL(a.href);
                  if (u.searchParams.has('lmaID')) return;
                  var page = location.pathname.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'home';
                  u.searchParams.set('campaign', 'algarvegolfmap-' + page);
                  a.href = u.toString();
                } catch (err) {}
              }
              window.addEventListener('click', tagHotelLink);
              window.addEventListener('auxclick', tagHotelLink);

              // Tee-time affiliate links (Golfscape) carry data-tee-time-click="<where on the site>".
              function trackTeeTimeClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-tee-time-click]');
                if (!a) return;
                gtag('event', 'tee_time_click', {
                  click_source: a.getAttribute('data-tee-time-click'),
                  course_name: a.getAttribute('data-course-name') || '',
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackTeeTimeClick, true);
              document.addEventListener('auxclick', function (e) { if (e.button === 1) trackTeeTimeClick(e); }, true);

              // Golf package affiliate links carry data-package-click="<where on the site>".
              function trackPackageClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-package-click]');
                if (!a) return;
                gtag('event', 'package_click', {
                  click_source: a.getAttribute('data-package-click'),
                  package_name: a.getAttribute('data-package-name') || '',
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackPackageClick, true);
              document.addEventListener('auxclick', function (e) { if (e.button === 1) trackPackageClick(e); }, true);

              // Transport affiliate links (car hire, transfers) carry data-transport-click="<partner>".
              function trackTransportClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-transport-click]');
                if (!a) return;
                gtag('event', 'transport_click', {
                  partner: a.getAttribute('data-transport-click'),
                  course_name: a.getAttribute('data-course-name') || '',
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackTransportClick, true);
              document.addEventListener('auxclick', function (e) { if (e.button === 1) trackTransportClick(e); }, true);

              // Download links (e.g. the printable map PDF) carry data-download-click="<file>".
              function trackDownloadClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-download-click]');
                if (!a) return;
                gtag('event', 'map_pdf_download', {
                  file_name: a.getAttribute('data-download-click'),
                  click_source: a.getAttribute('data-download-source') || '',
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackDownloadClick, true);
              document.addEventListener('auxclick', function (e) { if (e.button === 1) trackDownloadClick(e); }, true);

              // "Open Find Your Base" buttons in guide posts carry data-fyb-click="open|preset".
              function trackFybClick(e) {
                var a = e.target && e.target.closest && e.target.closest('a[data-fyb-click]');
                if (!a) return;
                gtag('event', 'find_your_base_click', {
                  click_type: a.getAttribute('data-fyb-click'),
                  page_path: location.pathname,
                  transport_type: 'beacon'
                });
              }
              document.addEventListener('click', trackFybClick, true);
            `,
          }}
        />
        <Script
          id="stay22"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              // Stay22 (affiliate hotel links) stores visitor IDs, so it only loads with
              // "marketing" consent. The cookie banner calls agmLoadStay22() on accept.
              window.agmLoadStay22 = function () {
                if (window.__agmStay22Loaded) return;
                window.__agmStay22Loaded = true;
                (function (s, t, a, y, twenty, two) {
                  s.Stay22 = s.Stay22 || {};
                  s.Stay22.params = { lmaID: '6a2dc17dc9f8953830746ec2' };
                  twenty = t.createElement(a);
                  two = t.getElementsByTagName(a)[0];
                  twenty.async = 1;
                  twenty.src = y;
                  two.parentNode.insertBefore(twenty, two);
                })(window, document, 'script', 'https://scripts.stay22.com/letmeallez.js');
              };
              try {
                var c = JSON.parse(localStorage.getItem('agm_consent_v1') || 'null');
                if (c && c.marketing && typeof c.ts === 'number' && Date.now() - c.ts <= 365 * 86400000) window.agmLoadStay22();
              } catch (e) {}
            `,
          }}
        />
      </body>
    </html>
  )
}
