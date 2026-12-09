'use client'

import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { BedDouble } from 'lucide-react'
import { trackFilter } from '@/lib/analytics'
import { faroDistance } from '@/lib/distance'
import { MapView, type MapViewHandle } from '@/components/MapView'
import { TopBar } from '@/components/TopBar'
import { BottomCarousel, type BottomCarouselHandle } from '@/components/BottomCarousel'
import { PlannerPanel } from '@/components/PlannerPanel'
import { CoursePanel } from '@/components/CoursePanel'
import { CompareModal } from '@/components/CompareModal'
import { CompareButton, ComparePopup } from '@/components/CompareBar'
import { ContactModal } from '@/components/ContactModal'
import { SiteMenu } from '@/components/SiteMenu'
import type { Course, Hotel, Shop, Airport } from '@/types/database'
import type { PlannerResult } from '@/lib/planner'

interface HomeClientProps {
  courses: Course[]
  hotels: Hotel[]
  shops: Shop[]
  airports: Airport[]
}

const OCEAN_TAGS = new Set(['Ocean view', 'Sea view', 'Clifftop', 'Coastal'])
const SIGNATURE_TAGS = new Set(['Signature', 'Championship', 'European Tour', 'Heritage'])
const HOLE_FILTERS = new Set(['holes_18', 'holes_9', 'holes_27'])
const DIFF_FILTERS = new Set(['easy', 'moderate', 'challenging'])
const FARO_FILTERS  = new Set(['faro_30', 'faro_60', 'faro_90'])

function matchFilter(course: Course, key: string): boolean {
  switch (key) {
    case 'clubs_rental':  return course.offers_rental
    case 'onsite_hotel':  return course.onsite_hotel_id != null
    case 'under_100':    return course.price_from != null && course.price_from < 100
    case 'under_150':    return course.price_from != null && course.price_from < 150
    case 'ocean_view':   return course.tags.some(t => OCEAN_TAGS.has(t))
    case 'holes_18':     return course.holes === 18
    case 'holes_9':      return course.holes === 9
    case 'holes_27':     return course.holes === 27
    case 'signature':    return course.tags.some(t => SIGNATURE_TAGS.has(t))
    case 'driving_range':return course.driving_range
    case 'putting_green':return course.putting_green
    case 'golf_academy': return course.golf_academy
    case 'pro_shop':     return course.pro_shop
    case 'restaurant':   return course.restaurant
    case 'caddie':       return course.caddie_service
    case 'easy':         return course.difficulty === 'easy'
    case 'moderate':     return course.difficulty === 'moderate'
    case 'challenging':  return course.difficulty === 'challenging'
    case 'faro_30':      return faroDistance(course.lat, course.lng).mins <= 30
    case 'faro_60':      return faroDistance(course.lat, course.lng).mins <= 60
    case 'faro_90':      return faroDistance(course.lat, course.lng).mins <= 90
    default:             return true
  }
}


function applyFilters(
  courses: Course[],
  active: Set<string>,
  hcpMen: number | null,
  hcpLadies: number | null,
): Course[] {
  if (active.size === 0 && hcpMen == null && hcpLadies == null) return courses

  const top10Ids: Set<string> | null = active.has('top_rated')
    ? new Set(
        [...courses]
          .filter(c => c.rating != null)
          .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
          .slice(0, 10)
          .map(c => c.id)
      )
    : null

  const activeHoles   = [...active].filter(k => HOLE_FILTERS.has(k))
  const activeDiff    = [...active].filter(k => DIFF_FILTERS.has(k))
  const activeFaro    = [...active].filter(k => FARO_FILTERS.has(k))
  const activeSingles = [...active].filter(k =>
    k !== 'top_rated' && !HOLE_FILTERS.has(k) && !DIFF_FILTERS.has(k) && !FARO_FILTERS.has(k)
  )

  return courses.filter(c => {
    if (top10Ids && !top10Ids.has(c.id)) return false
    for (const k of activeSingles) {
      if (!matchFilter(c, k)) return false
    }
    if (activeHoles.length > 0 && !activeHoles.some(k => matchFilter(c, k))) return false
    if (activeDiff.length  > 0 && !activeDiff.some(k  => matchFilter(c, k))) return false
    if (activeFaro.length  > 0 && !activeFaro.some(k  => matchFilter(c, k))) return false
    // handicap_required_men = max HCP allowed. I qualify if my HCP <= that limit.
    if (hcpMen != null && c.handicap_required_men != null && c.handicap_required_men < hcpMen) return false
    if (hcpLadies != null && c.handicap_required_ladies != null && c.handicap_required_ladies < hcpLadies) return false
    return true
  })
}


function readFiltersFromUrl(): { filters: Set<string>; hcpMen: number | null; hcpLadies: number | null } {
  const params = new URLSearchParams(window.location.search)
  const filtersParam = params.get('filters')
  const filters = new Set(filtersParam ? filtersParam.split(',').filter(Boolean) : [])
  const hcpMenParam = params.get('hcp_m')
  const hcpLadiesParam = params.get('hcp_l')
  const hcpMen = hcpMenParam ? Number(hcpMenParam) : null
  const hcpLadies = hcpLadiesParam ? Number(hcpLadiesParam) : null
  return {
    filters,
    hcpMen: hcpMen != null && Number.isFinite(hcpMen) ? hcpMen : null,
    hcpLadies: hcpLadies != null && Number.isFinite(hcpLadies) ? hcpLadies : null,
  }
}

// Lets external pages (e.g. Guide "X vs Y" posts) deep-link straight into the
// comparator, e.g. /?compare=quinta-do-lago-south,monte-rei. Slugs (not DB
// ids) so the links are readable and stable to write by hand.
function readCompareFromUrl(courses: Course[]): string[] {
  const params = new URLSearchParams(window.location.search)
  const compareParam = params.get('compare')
  if (!compareParam) return []
  const slugs = compareParam.split(',').filter(Boolean)
  const ids = slugs
    .map(slug => courses.find(c => c.slug === slug)?.id)
    .filter((id): id is string => id != null)
  return ids.slice(0, 4)
}

export function HomeClient({ courses, hotels, shops, airports }: HomeClientProps) {
  const skipUrlWrite = useRef(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panelId, setPanelId] = useState<string | null>(null)
  const [plannerOpen, setPlannerOpen] = useState(false)
  const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set())
  const [hcpMen, setHcpMen] = useState<number | null>(null)
  const [hcpLadies, setHcpLadies] = useState<number | null>(null)
  const [plannedIds, setPlannedIds] = useState<Set<string>>(new Set())
  const [plannerHotels, setPlannerHotels] = useState<(Hotel & { distance_km: number })[]>([])
  const [focusedHotelId, setFocusedHotelId] = useState<string | null>(null)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const [comparePopupOpen, setComparePopupOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [compareAnchorRect, setCompareAnchorRect] = useState<DOMRect | null>(null)
  const compareButtonRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapViewHandle | null>(null)
  const carouselRef = useRef<BottomCarouselHandle | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 640)
    fn()
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  useEffect(() => {
    // Hydrate filter state from the URL on mount only. This has to run in an
    // effect (not a lazy useState initializer) because readFiltersFromUrl()
    // touches window.location — unavailable during SSR — and starting from an
    // empty set keeps the first client render matching the server markup.
    /* eslint-disable react-hooks/set-state-in-effect */
    const { filters, hcpMen: urlHcpMen, hcpLadies: urlHcpLadies } = readFiltersFromUrl()
    if (filters.size > 0) setActiveFilters(filters)
    if (urlHcpMen != null) setHcpMen(urlHcpMen)
    if (urlHcpLadies != null) setHcpLadies(urlHcpLadies)

    const compareFromUrl = readCompareFromUrl(courses)
    if (compareFromUrl.length >= 2) {
      setCompareIds(compareFromUrl)
      setCompareOpen(true)
    }

    // Deep link into Find Your Base: ?base=1 opens it, ?base=slug1,slug2 also preselects courses.
    const baseParam = new URLSearchParams(window.location.search).get('base')
    if (baseParam != null) {
      const ids = baseParam.split(',')
        .map(slug => courses.find(c => c.slug === slug)?.id)
        .filter((id): id is string => id != null)
      if (ids.length) setPlannedIds(new Set(ids))
      setSelectedId(null)
      setPlannerOpen(true)
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (skipUrlWrite.current) {
      skipUrlWrite.current = false
      return
    }

    const params = new URLSearchParams(window.location.search)

    if (activeFilters.size > 0) params.set('filters', [...activeFilters].join(','))
    else params.delete('filters')

    if (hcpMen != null) params.set('hcp_m', String(hcpMen))
    else params.delete('hcp_m')

    if (hcpLadies != null) params.set('hcp_l', String(hcpLadies))
    else params.delete('hcp_l')

    const query = params.toString()
    const url = query ? `${window.location.pathname}?${query}` : window.location.pathname
    window.history.replaceState(window.history.state, '', url)
  }, [activeFilters, hcpMen, hcpLadies])

  const showTop10 = courses.filter(c => (c.review_count ?? 0) >= 3).length > 10

  const filteredCourses = useMemo(
    () => applyFilters(courses, activeFilters, hcpMen, hcpLadies),
    [courses, activeFilters, hcpMen, hcpLadies]
  )

  const handleToggleFilter = useCallback((key: string) => {
    if (!activeFilters.has(key)) trackFilter(key)
    setActiveFilters(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [activeFilters])

  const handleClearFilters = useCallback(() => {
    setActiveFilters(new Set())
    setHcpMen(null)
    setHcpLadies(null)
  }, [])

  const handleSelectFromMap = useCallback((id: string | null) => {
    setSelectedId(id)
    setPanelId(null)
    if (id) carouselRef.current?.scrollToId(id)
  }, [])

  const handleSelectFromCarousel = useCallback((id: string) => {
    setSelectedId(id)
    setPanelId(id)
  }, [])

  const handlePlannerResult = useCallback((result: PlannerResult | null) => {
    if (result) {
      mapRef.current?.drawZone(result.zone, result.type, result.center)
    } else {
      mapRef.current?.clearZone()
    }
  }, [])

  const handleTogglePlan = useCallback((id: string) => {
    setPlannedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const handleClearPlan = useCallback(() => {
    setPlannedIds(new Set())
  }, [])

  const handleToggleCompare = useCallback((id: string) => {
    setCompareIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id)
      if (prev.length >= 4) return prev
      return [...prev, id]
    })
  }, [])

  const handleClearCompare = useCallback(() => {
    setCompareIds([])
    setCompareOpen(false)
    setComparePopupOpen(false)
  }, [])

  const handleOpenCompare = useCallback(() => {
    setCompareOpen(true)
    setComparePopupOpen(false)
  }, [])
  const handleCloseCompare = useCallback(() => setCompareOpen(false), [])

  const handleOpenPlanner = useCallback(() => {
    setSelectedId(null)
    setPlannerOpen(true)
  }, [])

  const handleClosePlanner = useCallback(() => {
    setPlannerOpen(false)
    setPlannerHotels([])
    setFocusedHotelId(null)
    mapRef.current?.clearZone()
  }, [])

  const handleClosePanel = useCallback(() => {
    setPanelId(null)
  }, [])

  const panelCourse = courses.find(c => c.id === panelId) ?? null
  const compareCourses = compareIds.map(id => courses.find(c => c.id === id)).filter(Boolean) as typeof courses

  return (
    <main className="relative w-full h-full overflow-hidden">
      <MapView
        ref={mapRef}
        courses={filteredCourses}
        allCourses={courses}
        hotels={hotels}
        shops={shops}
        airports={airports}
        selectedId={selectedId}
        plannedIds={plannedIds}
        plannerHotels={plannerHotels}
        focusedHotelId={focusedHotelId}
        onSelect={handleSelectFromMap}
        onPlannerHotelClick={setFocusedHotelId}
      />

      {!plannerOpen && (
        <TopBar
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          onClearFilters={handleClearFilters}
          hcpMen={hcpMen}
          hcpLadies={hcpLadies}
          onSetHcpMen={v => { if (v != null && hcpMen == null) trackFilter('hcp_men'); setHcpMen(v) }}
          onSetHcpLadies={v => { if (v != null && hcpLadies == null) trackFilter('hcp_ladies'); setHcpLadies(v) }}
          showTop10={showTop10}
          rightSlot={
            <>
              {compareIds.length > 0 && (
                <>
                  {comparePopupOpen && (
                    <ComparePopup
                      courses={compareCourses}
                      onRemove={handleToggleCompare}
                      onCompare={handleOpenCompare}
                      onClose={() => setComparePopupOpen(false)}
                      anchorRect={compareAnchorRect}
                    />
                  )}
                  <div ref={compareButtonRef} style={{ display: 'inline-flex' }}>
                    <CompareButton
                      count={compareIds.length}
                      onClick={() => {
                        setCompareAnchorRect(compareButtonRef.current?.getBoundingClientRect() ?? null)
                        setComparePopupOpen(p => !p)
                      }}
                    />
                  </div>
                </>
              )}
              <button
                onClick={handleOpenPlanner}
                style={{
                  height: isMobile ? 40 : 44,
                  padding: isMobile ? '0 14px' : '0 18px',
                  background: '#2B6090',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 22,
                  fontSize: isMobile ? 13 : 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(43,96,144,.35)',
                  fontFamily: 'var(--font-body)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                <BedDouble size={isMobile ? 14 : 16} strokeWidth={2.2} />
                {isMobile ? 'Base' : 'Find Your Base'}
              </button>
              <SiteMenu onContact={() => setContactOpen(true)} size={isMobile ? 40 : 44} floating />
            </>
          }
        />
      )}


      {!plannerOpen && (
        <div className="absolute z-20" style={{ bottom: isMobile ? 286 : 296, right: 20 }}>
          <div style={{
            display: 'flex', flexDirection: 'column',
            background: '#ffffff', border: '1px solid #ebebeb',
            borderRadius: 12, overflow: 'hidden',
            boxShadow: '0 2px 10px rgba(0,0,0,.12)',
          }}>
            <ZoomButton icon="+" onClick={() => mapRef.current?.zoomIn()} border />
            <ZoomButton icon="−" onClick={() => mapRef.current?.zoomOut()} />
          </div>
        </div>
      )}

      {!plannerOpen && (
        <BottomCarousel
          ref={carouselRef}
          courses={filteredCourses}
          allCourses={courses}
          selectedId={selectedId}
          onSelect={handleSelectFromCarousel}
          plannedIds={plannedIds}
          onTogglePlan={handleTogglePlan}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
        />
      )}

      {panelCourse && !plannerOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 200, width: isMobile ? '100%' : 380, pointerEvents: 'none' }}>
          <div style={{ position: 'relative', height: '100%', pointerEvents: 'auto' }}>
            <CoursePanel course={panelCourse} allCourses={courses} onClose={handleClosePanel} />
          </div>
        </div>
      )}

      {compareOpen && compareCourses.length >= 2 && (
        <CompareModal
          courses={compareCourses}
          onClose={handleCloseCompare}
          onRemove={handleToggleCompare}
        />
      )}

      {plannerOpen && (
        <PlannerPanel
          courses={filteredCourses}
          allCourses={courses}
          hasActiveFilters={activeFilters.size > 0 || hcpMen != null || hcpLadies != null}
          selectedIds={plannedIds}
          onToggle={handleTogglePlan}
          onClear={handleClearPlan}
          onResult={handlePlannerResult}
          onHotels={setPlannerHotels}
          focusedHotelId={focusedHotelId}
          onFocusHotel={setFocusedHotelId}
          onClose={handleClosePlanner}
        />
      )}

      {contactOpen && <ContactModal onClose={() => setContactOpen(false)} />}
    </main>
  )
}

function ZoomButton({ icon, onClick, border }: { icon: string; onClick: () => void; border?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 42, height: 40,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'transparent', border: 'none',
        borderBottom: border ? '1px solid #ebebeb' : 'none',
        cursor: 'pointer', fontSize: 20, fontWeight: 300,
        color: '#222', lineHeight: 1,
      }}
    >
      {icon}
    </button>
  )
}
