// Golf data for a hotel page: attributes and course relations copied from GolferStays
// (hotel_attributes / hotel_courses). Only confirmed "yes" values are shown on the site;
// a missing row means "not shown", never "no".

import { supabase } from '@/lib/supabase'

export type GolfCategory = 'golfer_ready' | 'golf_basic' | 'golf_friendly' | 'full_golf'

// Category rules are set (and points counted) upstream; these lines only explain them.
export const GOLF_CATEGORY: Record<GolfCategory, { label: string; rank: number; blurb: string }> = {
  full_golf: {
    label: 'Full Golf',
    rank: 4,
    blurb: 'Golf is at the centre of the stay: everything in Golf Friendly, plus its own course or golf transfers, and club hire.',
  },
  golf_friendly: {
    label: 'Golf Friendly',
    rank: 3,
    blurb: 'Used to golfers: everything in Golf Basic, plus an early or packed breakfast and either tee-time booking or deals with local courses.',
  },
  golf_basic: {
    label: 'Golf Basic',
    rank: 2,
    blurb: 'A course within 20 minutes, parking or a transfer to the courses, and some golf services, such as an early breakfast or safe club storage.',
  },
  golfer_ready: {
    label: 'Golfer Ready',
    rank: 1,
    blurb: 'A good base without golf services of its own: a course within 15 minutes and at least two of parking or a transfer, an early or packed breakfast, and luggage storage that takes a golf bag.',
  },
}

export interface HotelAttribute {
  key: string
  value_bool: boolean | null
  value_number: number | null
  value_time: string | null
  value_text: string | null
  is_paid: boolean | null
  detail: string | null
  verified_at: string | null
  synced_at: string | null
}

export interface HotelCourseLink {
  course_id: string
  relation: 'in_resort' | 'adjacent' | null
}

export interface HotelDetails {
  attrs: Map<string, HotelAttribute>
  links: HotelCourseLink[]
  checkedAt: string | null
}

export async function getHotelDetails(hotelId: string): Promise<HotelDetails> {
  const [{ data: attrs }, { data: links }] = await Promise.all([
    supabase
      .from('hotel_attributes')
      .select('key, value_bool, value_number, value_time, value_text, is_paid, detail, verified_at, synced_at')
      .eq('hotel_id', hotelId),
    supabase.from('hotel_courses').select('course_id, relation').eq('hotel_id', hotelId),
  ])
  const list = (attrs ?? []) as HotelAttribute[]
  const checkedAt = list.map(a => a.verified_at ?? a.synced_at).filter((d): d is string => !!d).sort().pop() ?? null
  return {
    attrs: new Map(list.map(a => [a.key, a])),
    links: (links ?? []) as HotelCourseLink[],
    checkedAt,
  }
}

export function has(d: HotelDetails, key: string): boolean {
  return d.attrs.get(key)?.value_bool === true
}

/** "07:30:00" → "7:30" */
export function formatTime(t: string | null | undefined): string | null {
  if (!t) return null
  const m = /^(\d{1,2}):(\d{2})/.exec(t)
  if (!m) return null
  return `${Number(m[1])}:${m[2]}`
}

export function breakfastFrom(d: HotelDetails): string | null {
  return formatTime(d.attrs.get('early_breakfast_time')?.value_time)
}

export interface Closure {
  /** Closed now and for a long stretch with an end date ("Until May 2027"). */
  kind: 'until' | 'seasonal'
  text: string
}

export function closure(d: HotelDetails): Closure | null {
  const t = d.attrs.get('closed_months')?.value_text?.trim()
  if (!t) return null
  const until = /^until\s+(.+)$/i.exec(t)
  if (until) return { kind: 'until', text: until[1] }
  return { kind: 'seasonal', text: t.replace(/-/g, '–') }
}

export interface GolfService {
  key: string
  label: string
  icon: string
}

// Order = what matters most to a golfer first. Icon names are lucide-react components.
export function golfServices(d: HotelDetails): GolfService[] {
  const out: GolfService[] = []
  const add = (key: string, label: string, icon: string) => out.push({ key, label, icon })
  if (has(d, 'tee_time_booking')) add('tee_time_booking', 'Tee times booked for you', 'CalendarCheck')
  if (has(d, 'golf_desk')) add('golf_desk', 'Golf desk or golf staff', 'Flag')
  if (has(d, 'golf_transfer_included')) add('golf_transfer_included', 'Golf transfers included', 'Bus')
  else if (has(d, 'golf_transfer_on_request')) add('golf_transfer_on_request', 'Golf transfers on request', 'Bus')
  if (has(d, 'course_agreements')) add('course_agreements', 'Deals with local courses', 'BadgePercent')
  if (has(d, 'secure_bag_storage')) add('secure_bag_storage', 'Secure club storage', 'Lock')
  if (has(d, 'golf_bag_room')) add('golf_bag_room', 'Golf bag room', 'Briefcase')
  if (has(d, 'club_rental')) add('club_rental', 'Club hire', 'Goal')
  if (has(d, 'drying_room')) add('drying_room', 'Drying room', 'Wind')
  const bf = breakfastFrom(d)
  if (bf) add('early_breakfast_time', `Breakfast from ${bf}`, 'Coffee')
  if (has(d, 'breakfast_to_go')) add('breakfast_to_go', 'Packed breakfast', 'Sandwich')
  if (has(d, 'late_dining')) add('late_dining', 'Late dinner', 'UtensilsCrossed')
  if (has(d, 'practice_facilities')) add('practice_facilities', 'Practice facilities', 'Target')
  if (has(d, 'pro_academy')) add('pro_academy', 'Lessons or academy', 'GraduationCap')
  if (has(d, 'society_terms')) add('society_terms', 'Golf society terms', 'Users')
  if (has(d, 'twin_rooms')) add('twin_rooms', 'Twin rooms', 'BedDouble')
  if (has(d, 'event_space')) add('event_space', 'Space for prize-givings', 'PartyPopper')
  const group = d.attrs.get('group_capacity')?.value_number
  if (group) add('group_capacity', `Groups of up to ${group} golfers`, 'Users')
  if (has(d, 'luggage_storage')) add('luggage_storage', 'Luggage storage', 'Briefcase')
  return out
}

// Hotel facilities, shown as a compact list. Labels are ours, kept short.
const FACILITIES: [string, string][] = [
  ['amenity_pool', 'Swimming pool'],
  ['amenity_heated_pool', 'Heated or indoor pool'],
  ['amenity_spa', 'Spa'],
  ['amenity_sauna', 'Sauna or steam room'],
  ['amenity_massage', 'Massages'],
  ['amenity_gym', 'Gym'],
  ['amenity_tennis_padel', 'Tennis or padel'],
  ['amenity_restaurant', 'Restaurant'],
  ['amenity_bar', 'Bar'],
  ['amenity_room_service', 'Room service'],
  ['amenity_buffet_breakfast', 'Buffet breakfast'],
  ['amenity_special_diets', 'Vegan or gluten-free options'],
  ['amenity_beach_access', 'Beach access'],
  ['amenity_sea_view', 'Sea view rooms'],
  ['amenity_villas', 'Villas'],
  ['amenity_suites', 'Suites'],
  ['amenity_family_rooms', 'Family rooms'],
  ['amenity_kitchen', 'Kitchen or kitchenette'],
  ['amenity_washing_machine', 'Washing machine'],
  ['amenity_balcony', 'Balcony or terrace'],
  ['amenity_garden', 'Garden'],
  ['amenity_bbq', 'Barbecue'],
  ['amenity_kids_club', "Kids' club"],
  ['amenity_kids_pool', "Children's pool"],
  ['non_golfer_options', 'Things to do for non-golfers'],
  ['amenity_airport_transfer', 'Airport transfer'],
  ['amenity_car_rental', 'Car hire'],
  ['amenity_bike_rental', 'Bike hire'],
  ['parking', 'Parking'],
  ['amenity_ev_charging', 'EV charging'],
  ['amenity_air_conditioning', 'Air conditioning'],
  ['amenity_heating', 'Heating'],
  ['amenity_wifi', 'Free Wi-Fi'],
  ['amenity_24h_reception', '24-hour reception'],
  ['amenity_lift', 'Lift'],
  ['amenity_laundry', 'Laundry service'],
  ['amenity_accessible', 'Accessible rooms'],
  ['amenity_non_smoking', 'Non-smoking rooms'],
  ['amenity_pets', 'Pets allowed'],
]

export function facilities(d: HotelDetails): string[] {
  return FACILITIES.filter(([k]) => has(d, k)).map(([k, label]) => (d.attrs.get(k)?.is_paid ? `${label} (extra cost)` : label))
}

export const TYPE_LABEL: Record<string, string> = {
  hotel: 'Hotel',
  resort: 'Resort',
  apartment: 'Apartments',
  villa: 'Villas',
}

export function joinNames(names: string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? ''
}
