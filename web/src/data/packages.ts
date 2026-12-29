// Golf packages sold by other companies, listed on /golf-packages and on the pages of the
// hotels and courses they include.
//
// To add a package: append it here with our hotel slug and our course slugs. The hotel and
// course names, links and drive times come from the database. To add a seller: add it to
// SELLERS with the function that puts our affiliate code on its links.
//
// Facts and "from" prices are read from the seller's own page on `checked`. Golfscape loads
// its prices with JavaScript, so they have to be read in a browser.

export type SellerId = 'golfscape'

type Seller = { name: string; affiliateUrl: (url: string) => string }

const GOLFSCAPE_AID = '86l0z1nbxwhs6'

export const SELLERS: Record<SellerId, Seller> = {
  golfscape: {
    name: 'Golfscape',
    affiliateUrl: url => {
      const u = new URL(url)
      u.searchParams.set('a_aid', GOLFSCAPE_AID)
      return u.toString()
    },
  },
}

export type PackageOption = {
  title: string
  /** Lowest per-person price shown by the seller, in euros. null = seller's price looks wrong. */
  priceFrom: number | null
  /** How the rounds are split, when there is more than one course. */
  rounds?: string
  url: string
}

export type GolfPackage = {
  /** Anchor on /golf-packages. */
  id: string
  seller: SellerId
  /** Slug in our hotels table. */
  hotelSlug: string
  /** Used if the hotel cannot be loaded. */
  hotelName: string
  room: string
  includes: string[]
  /** Slugs in our courses table. */
  courseSlugs: string[]
  /** Course whose photo heads the card, if not the first one. */
  photoCourse?: string
  options: PackageOption[]
  /** What the "from" price is based on, or a warning about it. */
  priceNote: string
  payment: string
  /** ISO date the seller's page was last checked. */
  checked: string
}

const GS = 'https://golfscape.com/algarve-golf-packages'
const EAST_COURSES = ['quinta-do-vale', 'quinta-da-ria', 'quinta-de-cima']
const EAST_3 = 'One round each at Quinta da Ria, Quinta do Vale and Quinta de Cima'
const EAST_5 = 'Two rounds at Quinta da Ria, two at Quinta do Vale, one at Quinta de Cima'
const EAST_OWN = 'Starts with one round at Quinta do Vale; you can change the course and add rounds and nights'
const TWO_SHARING = 'Per person, based on two golfers sharing.'

const payment = (deposit: number, days: number) =>
  `${deposit}% deposit when you book, and the rest ${days} days before check-in. If you cancel before then, the deposit is not refunded but can be moved to another Golfscape package.`

export const GOLF_PACKAGES: GolfPackage[] = [
  {
    id: 'octant-praia-verde',
    seller: 'golfscape',
    hotelSlug: 'octant-praia-verde',
    hotelName: 'Octant Praia Verde',
    room: 'Suite',
    includes: ['Breakfast', 'Green fees', 'Pool, gym and beach facilities', 'Wi-Fi', 'Tea and coffee in the room'],
    courseSlugs: EAST_COURSES,
    options: [
      { title: '5 nights, 3 rounds', priceFrom: 615, rounds: EAST_3, url: `${GS}/octant-hotels-praia-verde/5-nights-3-rounds-breakfast` },
      { title: '7 nights, 5 rounds', priceFrom: 914, rounds: EAST_5, url: `${GS}/octant-hotels-praia-verde/7-nights-5-rounds-breakfast` },
      { title: 'Build your own, from 2 nights and 1 round', priceFrom: 240, rounds: EAST_OWN, url: `${GS}/octant-hotels-praia-verde/build-your-own-golf-package` },
    ],
    priceNote: TWO_SHARING,
    payment: payment(25, 30),
    checked: '2026-12-29',
  },
  {
    id: 'octant-vila-monte',
    seller: 'golfscape',
    hotelSlug: 'octant-vila-monte-iguXOs',
    hotelName: 'Octant Vila Monte',
    room: 'Superior room',
    includes: ['Breakfast', 'Green fees', 'Pool, gym and beach facilities', 'Wi-Fi', 'Tea and coffee in the room'],
    courseSlugs: EAST_COURSES,
    photoCourse: 'quinta-da-ria',
    options: [
      { title: '5 nights, 3 rounds', priceFrom: 643, rounds: EAST_3, url: `${GS}/octant-hotels-villa-monte/5-nights-3-rounds-breakfast` },
      { title: '7 nights, 5 rounds', priceFrom: 953, rounds: EAST_5, url: `${GS}/octant-hotels-villa-monte/7-nights-5-rounds-breakfast` },
      { title: 'Build your own, from 2 nights and 1 round', priceFrom: 252, rounds: EAST_OWN, url: `${GS}/octant-hotels-villa-monte/build-your-own-golf-package` },
    ],
    priceNote: TWO_SHARING,
    payment: payment(25, 30),
    checked: '2026-12-29',
  },
  {
    id: 'algarve-marriott-salgados',
    seller: 'golfscape',
    hotelSlug: 'algarve-marriott-salgados-golf-resort-spa',
    hotelName: 'Algarve Marriott Salgados Golf Resort & Spa',
    room: 'Deluxe resort view room',
    includes: ['Breakfast', 'Green fees', 'Pool and health club', 'Wi-Fi', 'Tea and coffee in the room'],
    courseSlugs: ['salgados'],
    options: [
      { title: '3 nights, 2 rounds', priceFrom: 473, url: `${GS}/algarve-marriott-salgados-golf-resort-spa/3-nights-2-rounds-breakfast` },
      { title: '5 nights, 3 rounds', priceFrom: 720, url: `${GS}/algarve-marriott-salgados-golf-resort-spa/5-nights-3-rounds-breakfast` },
    ],
    priceNote: TWO_SHARING,
    payment: payment(20, 90),
    checked: '2026-12-29',
  },
  {
    id: 'marriott-residences-salgados',
    seller: 'golfscape',
    hotelSlug: 'marriott-residences-salgados-resort-algarve',
    hotelName: 'Marriott Residences Salgados Resort',
    room: 'One-bedroom suite',
    includes: ['Breakfast', 'Green fees', 'Pool and health club', 'Wi-Fi', 'Tea and coffee in the room'],
    courseSlugs: ['salgados'],
    options: [
      { title: '3 nights, 2 rounds', priceFrom: 438, url: `${GS}/marriott-residences-salgados-resort-algarve/3-nights-2-rounds-breakfast` },
      // Golfscape shows €438 here too, the same as 3 nights: almost certainly a mistake on its side.
      { title: '5 nights, 3 rounds', priceFrom: null, url: `${GS}/marriott-residences-salgados-resort-algarve/5-nights-3-rounds-breakfast` },
    ],
    priceNote: TWO_SHARING,
    payment: payment(20, 90),
    checked: '2026-12-29',
  },
  {
    id: 'monte-rei',
    seller: 'golfscape',
    hotelSlug: 'monte-rei-hotel',
    hotelName: 'Monte Rei Golf & Country Club',
    room: 'Two-bedroom linked villa (up to 4 guests)',
    includes: ['Breakfast', 'Green fees', 'Pool and health club', 'Wi-Fi', 'Tea and coffee in the villa'],
    courseSlugs: ['monte-rei'],
    options: [
      { title: '3 nights, 2 rounds', priceFrom: 532, url: `${GS}/monte-rei-golf-country-club/3-nights-2-rounds-breakfast` },
      { title: '5 nights, 3 rounds', priceFrom: 718, url: `${GS}/monte-rei-golf-country-club/5-nights-3-rounds-breakfast` },
      { title: 'Build your own, from 1 night and 1 round', priceFrom: 346, rounds: 'You can add rounds and nights', url: `${GS}/monte-rei-golf-country-club/build-your-own-golf-package` },
    ],
    priceNote:
      'Two golfers can pay much more than the 3 and 5-night “from” prices. When we checked 3 nights from 5 January 2027, the total for two was €1,833, about €917 each. Look at the total price before you book.',
    payment: payment(20, 30),
    checked: '2026-12-29',
  },
]

export const packageUrl = (p: GolfPackage, o: PackageOption) => SELLERS[p.seller].affiliateUrl(o.url)

export const packagesForHotel = (hotelSlug: string) => GOLF_PACKAGES.filter(p => p.hotelSlug === hotelSlug)
export const packagesForCourse = (courseSlug: string) => GOLF_PACKAGES.filter(p => p.courseSlugs.includes(courseSlug))

export const PACKAGES_LAST_CHECKED = GOLF_PACKAGES.map(p => p.checked).sort().at(-1)!

export const formatChecked = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
