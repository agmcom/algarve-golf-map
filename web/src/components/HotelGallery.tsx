'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { photoSrc, type PlacePhoto } from '@/lib/photo-src'

// Airbnb-style photo block for hotel pages: one large photo and four small ones on desktop,
// a swipeable strip on mobile, and a full-screen viewer with every photo. Photos are the
// hotel's own Google photos; each one keeps its author credit, as Google requires.

export function HotelGallery({ photos, name }: { photos: PlacePhoto[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const [mobileIndex, setMobileIndex] = useState(0)
  const strip = useRef<HTMLDivElement>(null)

  const onStripScroll = () => {
    const el = strip.current
    if (el) setMobileIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  const grid = photos.slice(0, 5)
  const alt = (i: number) => (i === 0 ? `${name}` : `${name}, photo ${i + 1}`)

  return (
    <>
      {/* Desktop grid */}
      <div className={`hotel-gallery-grid hotel-gallery-grid--${grid.length}`}>
        {grid.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setOpen(i)} className="hotel-gallery-cell" aria-label={`Open photo ${i + 1} of ${photos.length}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoSrc(p, i === 0 ? 1600 : 800)}
              alt={alt(i)}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : undefined}
            />
          </button>
        ))}
        {photos.length > 1 && (
          <button type="button" className="hotel-gallery-all" onClick={() => setOpen(0)}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 1h4v4H1zM6 1h4v4H6zM11 1h4v4h-4zM1 6h4v4H1zM6 6h4v4H6zM11 6h4v4h-4zM1 11h4v4H1zM6 11h4v4H6zM11 11h4v4h-4z" /></svg>
            Show all {photos.length} photos
          </button>
        )}
      </div>

      {/* Mobile strip */}
      <div className="hotel-gallery-strip-wrap">
        <div className="hotel-gallery-strip" ref={strip} onScroll={onStripScroll}>
          {photos.map((p, i) => (
            <button key={p.name} type="button" onClick={() => setOpen(i)} className="hotel-gallery-slide" aria-label={`Open photo ${i + 1} of ${photos.length}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoSrc(p, 800)} alt={alt(i)} loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))}
        </div>
        <span className="hotel-gallery-count">{mobileIndex + 1} / {photos.length}</span>
      </div>

      <p className="hotel-gallery-credit">
        Photos: <Credit photo={photos[0]} /> · Google
      </p>

      {open != null && <Viewer photos={photos} start={open} name={name} onClose={() => setOpen(null)} />}
    </>
  )
}

function Credit({ photo }: { photo: PlacePhoto }) {
  return photo.authorUri
    ? <a href={photo.authorUri} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'inherit' }}>{photo.author}</a>
    : <>{photo.author}</>
}

function Viewer({ photos, start, name, onClose }: { photos: PlacePhoto[]; start: number; name: string; onClose: () => void }) {
  const [i, setI] = useState(start)
  const touchX = useRef<number | null>(null)
  const prev = useCallback(() => setI(n => (n - 1 + photos.length) % photos.length), [photos.length])
  const next = useCallback(() => setI(n => (n + 1) % photos.length), [photos.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose, prev, next])

  // Preload the neighbours so arrows feel instant.
  useEffect(() => {
    for (const k of [i + 1, i - 1]) {
      const p = photos[(k + photos.length) % photos.length]
      if (p) new Image().src = photoSrc(p, 1600)
    }
  }, [i, photos])

  const p = photos[i]
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} photos`}
      className="hotel-viewer"
      onTouchStart={e => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={e => {
        if (touchX.current == null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        if (Math.abs(dx) > 40) (dx > 0 ? prev : next)()
        touchX.current = null
      }}
    >
      <div className="hotel-viewer-top">
        <button type="button" onClick={onClose} className="hotel-viewer-close" aria-label="Close photos">✕ Close</button>
        <span>{i + 1} / {photos.length}</span>
        <span style={{ width: 80 }} />
      </div>
      <div className="hotel-viewer-stage">
        {photos.length > 1 && <button type="button" className="hotel-viewer-arrow hotel-viewer-arrow--prev" onClick={prev} aria-label="Previous photo">‹</button>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={p.name} src={photoSrc(p, 1600)} alt={`${name}, photo ${i + 1}`} />
        {photos.length > 1 && <button type="button" className="hotel-viewer-arrow hotel-viewer-arrow--next" onClick={next} aria-label="Next photo">›</button>}
      </div>
      <div className="hotel-viewer-credit">Photo: <Credit photo={p} /> · Google</div>
    </div>
  )
}
