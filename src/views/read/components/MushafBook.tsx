import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import {
  clampMushafPage,
  getJuzForPage,
  getMushafFallbackImageUrl,
  getMushafImageUrl,
  getPrimarySurahForPage,
  getSpreadPages,
  toArabicDigits,
  TOTAL_MUSHAF_PAGES,
} from '../mushafCatalog'
import { MUSHAF_LINE_SEPARATORS } from '../mushafLineSeparators'

export interface MushafBookProps {
  currentPage: number
  isSpread: boolean
  bookmarkedPages: number[]
  onPageChange: (page: number) => void
  onTogglePageBookmark: (page: number) => void
  onViewModeReport?: (mode: 'spread' | 'single') => void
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
const loadedMushafUrls = new Set<string>()

function warmMushafPages(pages: number[]) {
  pages.forEach((page) => {
    if (page < 1 || page > TOTAL_MUSHAF_PAGES) return
    const url = getMushafImageUrl(page)
    if (loadedMushafUrls.has(url)) return
    const preload = new Image()
    preload.onload = () => loadedMushafUrls.add(url)
    preload.src = url
  })
}

function MushafLineOverlay({
  ys,
  narrow,
  visible,
}: {
  ys: readonly number[]
  narrow: boolean
  visible: boolean
}) {
  const gradId = useId()
  const xStart = narrow ? 180 : 18
  const xEnd = narrow ? 1080 : 1242
  const cx = 630

  if (ys.length === 0) return null

  return (
    <svg
      className={cn('mushaf-line-separators', visible && 'is-visible')}
      viewBox="0 0 1260 2038"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          x1={xStart}
          y1={0}
          x2={xEnd}
          y2={0}
        >
          <stop offset="0%" stopColor="#ad8636" stopOpacity="0.08" />
          <stop offset="6%" stopColor="#ad8636" stopOpacity="0.58" />
          <stop offset="46.5%" stopColor="#ad8636" stopOpacity="0.58" />
          <stop offset="48.5%" stopColor="#ad8636" stopOpacity="0.12" />
          <stop offset="51.5%" stopColor="#ad8636" stopOpacity="0.12" />
          <stop offset="53.5%" stopColor="#ad8636" stopOpacity="0.58" />
          <stop offset="94%" stopColor="#ad8636" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#ad8636" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      {ys.map((y) => (
        <g key={y}>
          <line
            x1={xStart}
            y1={y}
            x2={xEnd}
            y2={y}
            stroke={`url(#${gradId})`}
            strokeWidth="1.05"
            vectorEffect="non-scaling-stroke"
          />
          <g fill="#a67e2d" fillOpacity="0.88">
            <circle cx={cx - 21} cy={y} r="1.7" />
            <circle cx={cx + 21} cy={y} r="1.7" />
            <path
              d={`M ${cx - 15} ${y} L ${cx - 4.4} ${y - 2.3} L ${cx} ${y - 8.5} L ${cx + 4.4} ${y - 2.3} L ${cx + 15} ${y} L ${cx + 4.4} ${y + 2.3} L ${cx} ${y + 8.5} L ${cx - 4.4} ${y + 2.3} Z`}
            />
            <circle cx={cx} cy={y} r="1.9" fill="#f7f0de" fillOpacity="0.96" />
          </g>
        </g>
      ))}
    </svg>
  )
}

interface PageFaceProps {
  pageNumber: number
  side: 'right' | 'left' | 'single'
  isBookmarked: boolean
  interactive?: boolean
  onToggleBookmark?: (page: number) => void
  onCornerTurn?: () => void
  turnHint?: string
}

function MushafPageSheet({
  pageNumber,
  side,
  isBookmarked,
  interactive = true,
  onToggleBookmark,
  onCornerTurn,
  turnHint,
}: PageFaceProps) {
  const primaryUrl = getMushafImageUrl(pageNumber)
  const imgRef = useRef<HTMLImageElement>(null)
  const [imgSrc, setImgSrc] = useState(() => primaryUrl)
  const [imgLoaded, setImgLoaded] = useState(() => loadedMushafUrls.has(primaryUrl))
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    const nextUrl = getMushafImageUrl(pageNumber)
    setImgSrc(nextUrl)
    setImgFailed(false)
    if (
      loadedMushafUrls.has(nextUrl) ||
      (imgRef.current?.complete && imgRef.current.naturalWidth > 0 && imgRef.current.src === nextUrl)
    ) {
      loadedMushafUrls.add(nextUrl)
      setImgLoaded(true)
    } else {
      setImgLoaded(false)
    }
  }, [pageNumber])

  const surah = getPrimarySurahForPage(pageNumber)
  const juz = getJuzForPage(pageNumber)

  const handleImgError = () => {
    const fallback = getMushafFallbackImageUrl(pageNumber)
    if (imgSrc === primaryUrl) {
      setImgSrc(fallback)
    } else {
      setImgFailed(true)
    }
  }

  return (
    <article
      className={cn(
        'mushaf-sheet',
        `mushaf-sheet-${side}`,
        isBookmarked && 'is-bookmarked',
      )}
      data-page={pageNumber}
      aria-label={`Madinah Mushaf Page ${pageNumber}, Surah ${surah.englishName}, Juz ${juz.number}`}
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
          title={isBookmarked ? `Page ${pageNumber} bookmarked` : `Bookmark page ${pageNumber}`}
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
              {juz.arabicName}
            </span>
            <span className="mushaf-header-meta">
              {surah.englishName} · Juz {juz.number}
            </span>
            <span className="mushaf-header-surah" dir="rtl" lang="ar">
              سورة {surah.arabicName}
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
                <p>Madinah Mushaf Page {pageNumber}</p>
                <span>
                  Surah {surah.englishName} ({surah.arabicName}) · Juz {juz.number}
                </span>
              </div>
            ) : (
              <div className="mushaf-calligraphy-stage">
                <MushafLineOverlay
                  ys={MUSHAF_LINE_SEPARATORS[pageNumber - 1] ?? []}
                  narrow={pageNumber <= 2}
                  visible={imgLoaded}
                />
                <img
                  ref={imgRef}
                  src={imgSrc}
                  alt={`Authentic Madinah Mushaf Page ${pageNumber} — Surah ${surah.englishName}`}
                  className={cn('mushaf-page-img', imgLoaded && 'is-loaded')}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onLoad={() => {
                    loadedMushafUrls.add(imgSrc)
                    setImgLoaded(true)
                  }}
                  onError={handleImgError}
                />
              </div>
            )}
          </div>

          <footer className="mushaf-running-footer">
            <span className="mushaf-page-medallion" title={`Page ${pageNumber} of ${TOTAL_MUSHAF_PAGES}`}>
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
          title={turnHint}
        >
          <span className="mushaf-corner-peel" aria-hidden="true" />
        </button>
      )}
    </article>
  )
}

export function MushafBook({
  currentPage,
  isSpread,
  bookmarkedPages,
  onPageChange,
  onTogglePageBookmark,
  onViewModeReport,
}: MushafBookProps) {
  const [spreadFlip, setSpreadFlip] = useState<SpreadFlipState | null>(null)
  const [singleFlip, setSingleFlip] = useState<SingleFlipState | null>(null)
  const [dragTiltDeg, setDragTiltDeg] = useState(0)

  const deskRef = useRef<HTMLDivElement>(null)
  const flipTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; id: number } | null>(null)

  useEffect(() => {
    onViewModeReport?.(isSpread ? 'spread' : 'single')
  }, [isSpread, onViewModeReport])

  // Preload immediate adjacent pages after a brief yield so active pages never compete for sockets
  useEffect(() => {
    const offsets = isSpread ? [2, 3, -1, -2] : [1, -1, 2]
    const timer = window.setTimeout(() => {
      warmMushafPages(offsets.map((delta) => currentPage + delta))
    }, 350)
    return () => window.clearTimeout(timer)
  }, [currentPage, isSpread])

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current)
      }
    }
  }, [])

  const { rightPage, leftPage } = getSpreadPages(currentPage)

  const finishSpreadFlip = useCallback(
    (targetPage: number, nextState: SpreadFlipState | null) => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current)
      }
      if (!nextState || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setSpreadFlip(null)
        onPageChange(targetPage)
        return
      }
      setSpreadFlip(nextState)
      flipTimerRef.current = window.setTimeout(() => {
        setSpreadFlip(null)
        onPageChange(targetPage)
        flipTimerRef.current = null
      }, FLIP_DURATION_MS)
    },
    [onPageChange],
  )

  const alignMobileDeskAfterTurn = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = deskRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.top < -8 || rect.top > window.innerHeight * 0.48) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({
          top: Math.max(0, window.scrollY + rect.top - 10),
          behavior: reduced ? 'auto' : 'smooth',
        })
      }
    })
  }, [])

  const finishSingleFlip = useCallback(
    (targetPage: number, nextState: SingleFlipState | null) => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current)
      }
      if (!nextState || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setSingleFlip(null)
        onPageChange(targetPage)
        alignMobileDeskAfterTurn()
        return
      }
      setSingleFlip(nextState)
      flipTimerRef.current = window.setTimeout(() => {
        setSingleFlip(null)
        onPageChange(targetPage)
        alignMobileDeskAfterTurn()
        flipTimerRef.current = null
      }, FLIP_DURATION_MS - 60)
    },
    [alignMobileDeskAfterTurn, onPageChange],
  )

  const handleTurnNext = useCallback(() => {
    if (spreadFlip || singleFlip) return
    if (isSpread) {
      if (rightPage + 2 > TOTAL_MUSHAF_PAGES) return
      const nextRight = clampMushafPage(rightPage + 2)
      const nextSpread = getSpreadPages(nextRight)
      warmMushafPages([nextSpread.rightPage + 2, nextSpread.leftPage + 2])
      finishSpreadFlip(nextSpread.rightPage, {
        dir: 'next',
        fromRight: rightPage,
        fromLeft: leftPage,
        toRight: nextSpread.rightPage,
        toLeft: nextSpread.leftPage,
      })
    } else {
      if (currentPage >= TOTAL_MUSHAF_PAGES) return
      const nextSingle = clampMushafPage(currentPage + 1)
      warmMushafPages([nextSingle, nextSingle + 1])
      finishSingleFlip(nextSingle, {
        dir: 'next',
        fromPage: currentPage,
        toPage: nextSingle,
      })
    }
  }, [currentPage, finishSingleFlip, finishSpreadFlip, isSpread, leftPage, rightPage, singleFlip, spreadFlip])

  const handleTurnPrev = useCallback(() => {
    if (spreadFlip || singleFlip) return
    if (isSpread) {
      if (rightPage <= 1) return
      const prevRight = clampMushafPage(rightPage - 2)
      const prevSpread = getSpreadPages(prevRight)
      warmMushafPages([prevSpread.rightPage - 2, prevSpread.leftPage - 2])
      finishSpreadFlip(prevSpread.rightPage, {
        dir: 'prev',
        fromRight: rightPage,
        fromLeft: leftPage,
        toRight: prevSpread.rightPage,
        toLeft: prevSpread.leftPage,
      })
    } else {
      if (currentPage <= 1) return
      const prevSingle = clampMushafPage(currentPage - 1)
      warmMushafPages([prevSingle, prevSingle - 1])
      finishSingleFlip(prevSingle, {
        dir: 'prev',
        fromPage: currentPage,
        toPage: prevSingle,
      })
    }
  }, [currentPage, finishSingleFlip, finishSpreadFlip, isSpread, leftPage, rightPage, singleFlip, spreadFlip])

  // Swipe / drag gesture handler for single-page mode (and quick drag turn on touch)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (spreadFlip || singleFlip) return
    if ((e.target as HTMLElement).closest('button')) return
    dragStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      // Clamp live curl tilt preview so single page bends subtly under finger without leaving bounds
      const tilt = Math.max(-24, Math.min(24, (dx / 180) * 24))
      setDragTiltDeg(tilt)
    }
  }

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    dragStartRef.current = null
    setDragTiltDeg(0)

    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)) return
    // In authentic RTL Madinah Mushaf flow: swipe right -> Next page, swipe left -> Previous page
    if (dx > 0) {
      handleTurnNext()
    } else {
      handleTurnPrev()
    }
  }

  const canGoPrev = isSpread ? rightPage > 1 : currentPage > 1
  const canGoNext = isSpread ? rightPage + 2 <= TOTAL_MUSHAF_PAGES : currentPage < TOTAL_MUSHAF_PAGES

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

  return (
    <div
      ref={deskRef}
      className={cn(
        'mushaf-desk',
        isSpread ? 'is-spread-mode' : 'is-single-mode',
        (spreadFlip || singleFlip) && 'is-flipping',
      )}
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
            id="mushaf-next-btn"
            className="mushaf-side-arrow mushaf-side-arrow-left"
            disabled={!canGoNext || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnNext}
            aria-label="Turn to next spread"
            title="Next Spread (Arrow Left)"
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
                <MushafPageSheet
                  pageNumber={shownLeftPage}
                  side="left"
                  isBookmarked={bookmarkedPages.includes(shownLeftPage)}
                  onToggleBookmark={onTogglePageBookmark}
                  onCornerTurn={canGoNext ? handleTurnNext : undefined}
                  turnHint={canGoNext ? `Turn to Pages ${rightPage + 2}–${Math.min(TOTAL_MUSHAF_PAGES, rightPage + 3)}` : undefined}
                />
              </div>

              <div className="mushaf-center-spine" aria-hidden="true">
                <span className="mushaf-spine-cap-top" />
                <span className="mushaf-spine-seam" />
                <span className="mushaf-spine-cap-bottom" />
              </div>

              <div className="mushaf-page-slot mushaf-slot-right">
                <MushafPageSheet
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
                    <MushafPageSheet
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
                    <MushafPageSheet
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
                <MushafPageSheet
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
                    <MushafPageSheet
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
            id="mushaf-prev-btn"
            className="mushaf-side-arrow mushaf-side-arrow-right"
            disabled={!canGoPrev || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnPrev}
            aria-label="Return to previous spread"
            title="Prev Spread (Arrow Right)"
          >
            →
          </button>
        )}
      </div>

      {!isSpread && (
        <div className="mushaf-turn-bar mushaf-turn-bar-bottom" aria-label="Bottom page navigation">
          <button
            type="button"
            className="mushaf-turn-btn"
            disabled={!canGoPrev || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnPrev}
          >
            <span aria-hidden="true">←</span>
            <span>Prev Page</span>
          </button>

          <span className="mushaf-turn-pages">
            {currentPage} / {TOTAL_MUSHAF_PAGES}
          </span>

          <button
            type="button"
            className="mushaf-turn-btn mushaf-turn-btn-primary"
            disabled={!canGoNext || Boolean(spreadFlip || singleFlip)}
            onClick={handleTurnNext}
          >
            <span>Next Page</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default MushafBook
