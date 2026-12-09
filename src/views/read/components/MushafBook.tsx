import { useCallback, useEffect, useRef, useState } from 'react'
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
  const [imgSrc, setImgSrc] = useState(() => getMushafImageUrl(pageNumber))
  const [imgLoaded, setImgLoaded] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgSrc(getMushafImageUrl(pageNumber))
    setImgLoaded(false)
    setImgFailed(false)
  }, [pageNumber])

  const surah = getPrimarySurahForPage(pageNumber)
  const juz = getJuzForPage(pageNumber)

  const handleImgError = () => {
    const primary = getMushafImageUrl(pageNumber)
    const fallback = getMushafFallbackImageUrl(pageNumber)
    if (imgSrc === primary) {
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
              <img
                src={imgSrc}
                alt={`Authentic Madinah Mushaf Page ${pageNumber} — Surah ${surah.englishName}`}
                className={cn('mushaf-page-img', imgLoaded && 'is-loaded')}
                loading="eager"
                decoding="async"
                draggable={false}
                onLoad={() => setImgLoaded(true)}
                onError={handleImgError}
              />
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

  const flipTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; id: number } | null>(null)

  useEffect(() => {
    onViewModeReport?.(isSpread ? 'spread' : 'single')
  }, [isSpread, onViewModeReport])

  // Preload adjacent pages so turning pages feels instantaneous
  useEffect(() => {
    const offsets = [-3, -2, -1, 1, 2, 3, 4]
    offsets.forEach((delta) => {
      const target = currentPage + delta
      if (target >= 1 && target <= TOTAL_MUSHAF_PAGES) {
        const preload = new Image()
        preload.src = getMushafImageUrl(target)
      }
    })
  }, [currentPage])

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

  const finishSingleFlip = useCallback(
    (targetPage: number, nextState: SingleFlipState | null) => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current)
      }
      if (!nextState || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setSingleFlip(null)
        onPageChange(targetPage)
        return
      }
      setSingleFlip(nextState)
      flipTimerRef.current = window.setTimeout(() => {
        setSingleFlip(null)
        onPageChange(targetPage)
        flipTimerRef.current = null
      }, FLIP_DURATION_MS - 60)
    },
    [onPageChange],
  )

  const handleTurnNext = useCallback(() => {
    if (spreadFlip || singleFlip) return
    if (isSpread) {
      if (rightPage + 2 > TOTAL_MUSHAF_PAGES) return
      const nextRight = clampMushafPage(rightPage + 2)
      const nextSpread = getSpreadPages(nextRight)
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
      className={cn(
        'mushaf-desk',
        isSpread ? 'is-spread-mode' : 'is-single-mode',
        (spreadFlip || singleFlip) && 'is-flipping',
      )}
    >
      <div className="mushaf-turn-bar">
        <button
          type="button"
          className="mushaf-turn-btn"
          id="mushaf-prev-btn"
          disabled={!canGoPrev || Boolean(spreadFlip || singleFlip)}
          onClick={handleTurnPrev}
        >
          <span aria-hidden="true">←</span>
          <span>{isSpread ? 'Prev Spread' : 'Prev Page'}</span>
        </button>

        <div className="mushaf-turn-status">
          <span className="mushaf-turn-pages">
            {isSpread
              ? `Pages ${rightPage}–${leftPage} of ${TOTAL_MUSHAF_PAGES}`
              : `Page ${currentPage} of ${TOTAL_MUSHAF_PAGES}`}
          </span>
          <span className="mushaf-turn-hint">
            {isSpread
              ? 'Read Right to Left · Click corners, side arrows, or Arrow keys'
              : 'Swipe right for next page · Swipe left for previous'}
          </span>
        </div>

        <button
          type="button"
          className="mushaf-turn-btn mushaf-turn-btn-primary"
          id="mushaf-next-btn"
          disabled={!canGoNext || Boolean(spreadFlip || singleFlip)}
          onClick={handleTurnNext}
        >
          <span>{isSpread ? 'Next Spread' : 'Next Page'}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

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
    </div>
  )
}

export default MushafBook
