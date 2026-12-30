import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import {
  clampYassarnalPage,
  getLessonForYassarnalPage,
  getYassarnalImageUrl,
  getYassarnalSpreadPages,
  toArabicDigits,
  TOTAL_YASSARNAL_PAGES,
} from '../yassarnalCatalog'

export interface YassarnalBookProps {
  currentPage: number
  isSpread: boolean
  bookmarkedPages: number[]
  onPageChange: (page: number) => void
  onTogglePageBookmark: (page: number) => void
}

interface SpreadFlipState {
  dir: 'next' | 'prev'
  fromRight: number
  fromLeft: number
  toRight: number
  toLeft: number
}

interface SingleFlipState {
  dir: 'next' | 'prev'
  fromPage: number
  toPage: number
}

const FLIP_DURATION_MS = 560

interface PageFaceProps {
  pageNumber: number
  side: 'right' | 'left' | 'single'
  isBookmarked: boolean
  interactive?: boolean
  onToggleBookmark?: (page: number) => void
  onCornerTurn?: () => void
  turnHint?: string
}

function YassarnalPageSheet({
  pageNumber,
  side,
  isBookmarked,
  interactive = true,
  onToggleBookmark,
  onCornerTurn,
  turnHint,
}: PageFaceProps) {
  const [imgSrc, setImgSrc] = useState(() => getYassarnalImageUrl(pageNumber))
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgSrc(getYassarnalImageUrl(pageNumber))
    setImgLoaded(false)
    setImgFailed(false)
  }, [pageNumber])

  const lesson = getLessonForYassarnalPage(pageNumber)

  return (
    <article
      className={cn(
        'mushaf-sheet',
        `mushaf-sheet-${side}`,
        isBookmarked && 'is-bookmarked',
      )}
      data-page={pageNumber}
      aria-label={`Yassarnal Qur'an Page ${pageNumber}, ${lesson.title}`}
    >
      <div className="mushaf-paper-grain" aria-hidden="true" />
      <div className="mushaf-spine-lighting" aria-hidden="true" />

      {interactive && onToggleBookmark && (
        <button
          type="button"
          className={cn('mushaf-ribbon-btn', isBookmarked && 'is-saved')}
          onClick={(e) => {
            e.stopPropagation()
            onToggleBookmark(pageNumber)
          }}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Remove bookmark from page ${pageNumber}` : `Bookmark page ${pageNumber}`}
          data-tooltip={isBookmarked ? `Page ${pageNumber} bookmarked` : `Bookmark page ${pageNumber}`}
        >
          <span className="mushaf-ribbon-tail" aria-hidden="true" />
        </button>
      )}

      <div className="mushaf-frame-outer">
        <span className="mushaf-corner-ornament is-tl" aria-hidden="true" />
        <span className="mushaf-corner-ornament is-tr" aria-hidden="true" />
        <span className="mushaf-corner-ornament is-bl" aria-hidden="true" />
        <span className="mushaf-corner-ornament is-br" aria-hidden="true" />
        <div className="mushaf-frame-inner">
          <header className="mushaf-running-header" aria-hidden="true">
            <span className="mushaf-header-juz" dir="rtl" lang="ar">
              {lesson.arabicTitle}
            </span>
            <span className="mushaf-header-meta">
              {lesson.title}
            </span>
            <span className="mushaf-header-surah" dir="rtl" lang="ar">
              يسّرنا القرآن
            </span>
          </header>

          <div className="mushaf-calligraphy-wrap">
            {!imgLoaded && !imgFailed && (
              <div className="mushaf-page-skeleton" aria-hidden="true">
                <span className="mushaf-skeleton-ring" />
                <span className="mushaf-skeleton-label">Page {pageNumber}</span>
              </div>
            )}

            {imgFailed ? (
              <div className="mushaf-page-fallback">
                <p>Yassarnal Qur’an Page {pageNumber}</p>
                <span>{lesson.title}</span>
              </div>
            ) : (
              <img
                src={imgSrc}
                alt={`Yassarnal Qur'an Page ${pageNumber} — ${lesson.title}`}
                className={cn('mushaf-page-img', imgLoaded && 'is-loaded')}
                loading="eager"
                decoding="async"
                draggable={false}
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgFailed(true)}
              />
            )}
          </div>

          <footer className="mushaf-running-footer">
            <span className="mushaf-page-medallion" data-mushaf-tip={`Page ${pageNumber} of ${TOTAL_YASSARNAL_PAGES}`}>
              <span className="mushaf-medallion-ar" dir="rtl" lang="ar">
                {toArabicDigits(pageNumber)}
              </span>
            </span>
            <span className="mushaf-page-num-latin">Page {pageNumber}</span>
          </footer>
        </div>
      </div>

      {interactive && onCornerTurn && (
        <button
          type="button"
          className={cn('mushaf-corner-turn', `mushaf-corner-${side}`)}
          onClick={onCornerTurn}
          aria-label={turnHint || 'Turn page'}
          data-mushaf-tip={turnHint || undefined}
        >
          <span className="mushaf-corner-peel" aria-hidden="true" />
        </button>
      )}
    </article>
  )
}

export function YassarnalBook({
  currentPage,
  isSpread,
  bookmarkedPages,
  onPageChange,
  onTogglePageBookmark,
}: YassarnalBookProps) {
  const [spreadFlip, setSpreadFlip] = useState<SpreadFlipState | null>(null)
  const [singleFlip, setSingleFlip] = useState<SingleFlipState | null>(null)
  const [dragTiltDeg, setDragTiltDeg] = useState(0)

  const flipTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; id: number } | null>(null)

  useEffect(() => {
    const offsets = [-3, -2, -1, 1, 2, 3, 4]
    offsets.forEach((offset) => {
      const target = currentPage + offset
      if (target >= 1 && target <= TOTAL_YASSARNAL_PAGES) {
        const img = new Image()
        img.src = getYassarnalImageUrl(target)
      }
    })
  }, [currentPage])

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current)
    }
  }, [])

  // Arabic reading order: Page 1 on the RIGHT, Page 2 on the LEFT
  const { rightPage, leftPage } = getYassarnalSpreadPages(currentPage)

  const canGoNext = isSpread
    ? leftPage < TOTAL_YASSARNAL_PAGES
    : currentPage < TOTAL_YASSARNAL_PAGES
  const canGoPrev = isSpread ? rightPage > 1 : currentPage > 1

  const triggerStep = useCallback(
    (dir: 'next' | 'prev') => {
      if (spreadFlip || singleFlip) return
      if (dir === 'next' && !canGoNext) return
      if (dir === 'prev' && !canGoPrev) return

      if (isSpread) {
        const nextAnchor = clampYassarnalPage(
          dir === 'next' ? rightPage + 2 : rightPage - 2,
        )
        const targetSpread = getYassarnalSpreadPages(nextAnchor)
        setSpreadFlip({
          dir,
          fromRight: rightPage,
          fromLeft: leftPage,
          toRight: targetSpread.rightPage,
          toLeft: targetSpread.leftPage,
        })
        flipTimerRef.current = window.setTimeout(() => {
          onPageChange(targetSpread.rightPage)
          setSpreadFlip(null)
        }, FLIP_DURATION_MS)
      } else {
        const nextSingle = clampYassarnalPage(
          dir === 'next' ? currentPage + 1 : currentPage - 1,
        )
        setSingleFlip({
          dir,
          fromPage: currentPage,
          toPage: nextSingle,
        })
        flipTimerRef.current = window.setTimeout(() => {
          onPageChange(nextSingle)
          setSingleFlip(null)
        }, FLIP_DURATION_MS)
      }
    },
    [
      canGoNext,
      canGoPrev,
      currentPage,
      isSpread,
      leftPage,
      onPageChange,
      rightPage,
      singleFlip,
      spreadFlip,
    ],
  )

  const handleTurnNext = useCallback(() => triggerStep('next'), [triggerStep])
  const handleTurnPrev = useCallback(() => triggerStep('prev'), [triggerStep])

  // RTL Arabic keyboard navigation: ArrowLeft = forward (next), ArrowRight = back (prev)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handleTurnNext()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleTurnPrev()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleTurnNext, handleTurnPrev])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, select')) return
    dragStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      setDragTiltDeg(Math.max(-12, Math.min(12, dx / 10)))
    }
  }

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    dragStartRef.current = null
    setDragTiltDeg(0)

    // RTL swipe: swipe right (dx > 0) turns forward, swipe left (dx < 0) turns back
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx > 0) {
        handleTurnNext()
      } else {
        handleTurnPrev()
      }
    }
  }

  const shownLeftPage = spreadFlip
    ? spreadFlip.dir === 'next'
      ? spreadFlip.toLeft
      : spreadFlip.fromLeft
    : leftPage

  const shownRightPage = spreadFlip
    ? spreadFlip.dir === 'prev'
      ? spreadFlip.toRight
      : spreadFlip.fromRight
    : rightPage

  const [hoverTip, setHoverTip] = useState<{ text: string; x: number; y: number } | null>(null)

  const handleDeskPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      setHoverTip((prev) => (prev ? null : prev))
      return
    }
    const target = e.target as Element | null
    const tipEl = target?.closest('[data-mushaf-tip]')
    const text = tipEl?.getAttribute('data-mushaf-tip')
    if (!text) {
      setHoverTip((prev) => (prev ? null : prev))
      return
    }
    const clampedX = Math.max(76, Math.min(window.innerWidth - 76, e.clientX))
    setHoverTip({ text, x: clampedX, y: e.clientY })
  }, [])

  const clearHoverTip = useCallback(() => {
    setHoverTip((prev) => (prev ? null : prev))
  }, [])

  return (
    <div
      className={cn(
        'mushaf-desk',
        isSpread ? 'is-spread-mode' : 'is-single-mode',
      )}
      onPointerMove={handleDeskPointerMove}
      onPointerLeave={clearHoverTip}
      onPointerDown={clearHoverTip}
    >
      <div
        className="mushaf-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={() => {
          dragStartRef.current = null
          setDragTiltDeg(0)
        }}
      >
        {isSpread && (
          <button
            type="button"
            className="mushaf-side-arrow mushaf-side-arrow-left"
            disabled={!canGoNext || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnNext}
            aria-label="Turn to next spread"
            data-mushaf-tip="Next Spread (Arrow Left)"
          >
            ←
          </button>
        )}

        <div className="mushaf-cover">
          <div className="mushaf-cover-lining" aria-hidden="true" />

          {isSpread ? (
            <div className="mushaf-spread-body">
              <div className="mushaf-edge-stack mushaf-edge-stack-left" aria-hidden="true" />
              <div className="mushaf-edge-stack mushaf-edge-stack-right" aria-hidden="true" />

              <div className="mushaf-page-slot mushaf-slot-left">
                <YassarnalPageSheet
                  pageNumber={shownLeftPage}
                  side="left"
                  isBookmarked={bookmarkedPages.includes(shownLeftPage)}
                  onToggleBookmark={onTogglePageBookmark}
                  onCornerTurn={canGoNext ? handleTurnNext : undefined}
                  turnHint={canGoNext ? `Turn to Pages ${rightPage + 2}–${Math.min(TOTAL_YASSARNAL_PAGES, rightPage + 3)}` : undefined}
                />
              </div>

              <div className="mushaf-center-spine" aria-hidden="true">
                <span className="mushaf-spine-cap-top" />
                <span className="mushaf-spine-seam" />
                <span className="mushaf-spine-cap-bottom" />
              </div>

              <div className="mushaf-page-slot mushaf-slot-right">
                <YassarnalPageSheet
                  pageNumber={shownRightPage}
                  side="right"
                  isBookmarked={bookmarkedPages.includes(shownRightPage)}
                  onToggleBookmark={onTogglePageBookmark}
                  onCornerTurn={canGoPrev ? handleTurnPrev : undefined}
                  turnHint={canGoPrev ? `Return to Pages ${Math.max(1, rightPage - 2)}–${Math.max(2, rightPage - 1)}` : undefined}
                />
              </div>

              {spreadFlip && (
                <div
                  className={cn(
                    'mushaf-flip-sheet',
                    spreadFlip.dir === 'next' ? 'is-turning-next' : 'is-turning-prev',
                  )}
                  aria-hidden="true"
                >
                  <div className="mushaf-flip-face mushaf-flip-face-front">
                    <YassarnalPageSheet
                      pageNumber={spreadFlip.dir === 'next' ? spreadFlip.fromLeft : spreadFlip.fromRight}
                      side={spreadFlip.dir === 'next' ? 'left' : 'right'}
                      isBookmarked={bookmarkedPages.includes(
                        spreadFlip.dir === 'next' ? spreadFlip.fromLeft : spreadFlip.fromRight,
                      )}
                      interactive={false}
                    />
                    <div className="mushaf-curl-shade" />
                  </div>
                  <div className="mushaf-flip-face mushaf-flip-face-back">
                    <YassarnalPageSheet
                      pageNumber={spreadFlip.dir === 'next' ? spreadFlip.toRight : spreadFlip.toLeft}
                      side={spreadFlip.dir === 'next' ? 'right' : 'left'}
                      isBookmarked={bookmarkedPages.includes(
                        spreadFlip.dir === 'next' ? spreadFlip.toRight : spreadFlip.toLeft,
                      )}
                      interactive={false}
                    />
                    <div className="mushaf-curl-shade" />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mushaf-single-body">
              <div className="mushaf-edge-stack mushaf-edge-stack-single" aria-hidden="true" />
              <div className="mushaf-single-spine-hint" aria-hidden="true" />

              {canGoNext && (
                <button
                  type="button"
                  className="yassarnal-tap-zone yassarnal-tap-zone-left"
                  onClick={handleTurnNext}
                  aria-label="Next page"
                />
              )}
              {canGoPrev && (
                <button
                  type="button"
                  className="yassarnal-tap-zone yassarnal-tap-zone-right"
                  onClick={handleTurnPrev}
                  aria-label="Previous page"
                />
              )}

              <div
                className="mushaf-single-slot"
                style={
                  dragTiltDeg !== 0
                    ? {
                        transform: `rotateY(${dragTiltDeg}deg)`,
                      }
                    : undefined
                }
              >
                <YassarnalPageSheet
                  pageNumber={singleFlip ? singleFlip.toPage : currentPage}
                  side="single"
                  isBookmarked={bookmarkedPages.includes(singleFlip ? singleFlip.toPage : currentPage)}
                  onToggleBookmark={onTogglePageBookmark}
                  onCornerTurn={canGoNext ? handleTurnNext : undefined}
                  turnHint={canGoNext ? `Turn to Page ${currentPage + 1}` : undefined}
                />

                {singleFlip && (
                  <div
                    className={cn(
                      'mushaf-single-flip-leaf',
                      singleFlip.dir === 'next' ? 'is-single-next' : 'is-single-prev',
                    )}
                    aria-hidden="true"
                  >
                    <YassarnalPageSheet
                      pageNumber={singleFlip.fromPage}
                      side="single"
                      isBookmarked={bookmarkedPages.includes(singleFlip.fromPage)}
                      interactive={false}
                    />
                    <div className="mushaf-curl-shade" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {isSpread && (
          <button
            type="button"
            className="mushaf-side-arrow mushaf-side-arrow-right"
            disabled={!canGoPrev || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnPrev}
            aria-label="Return to previous spread"
            data-mushaf-tip="Prev Spread (Arrow Right)"
          >
            →
          </button>
        )}
      </div>

      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs>
          {/* Surgical tone curve: leaves black Arabic ink (0–0.12) & white paper (0.88–1.0) untouched
              while darkening only the muted sage-grey English explanatory notes (0.35–0.68). */}
          <filter id="yassarnal-english-boost" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0 0.10 0.14 0.18 0.22 0.34 0.62 0.88 1" />
              <feFuncG type="table" tableValues="0 0.10 0.14 0.18 0.22 0.34 0.62 0.88 1" />
              <feFuncB type="table" tableValues="0 0.10 0.14 0.18 0.22 0.34 0.62 0.88 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {hoverTip && (
        <div
          className={cn('mushaf-hover-tooltip', hoverTip.y < 48 && 'is-below')}
          role="tooltip"
          style={{ left: hoverTip.x, top: hoverTip.y }}
        >
          {hoverTip.text}
        </div>
      )}
    </div>
  )
}

export default YassarnalBook
