import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import { getPrimarySurahForPage } from '../mushafCatalog'
import {
  fetchQcfPageData,
  loadQcfPageFont,
  type QcfPageData,
} from '../api/mushafQcfService'
import {
  isWordInHighlight,
  isWordInSelectionRange,
  type ActiveWordHighlight,
  type WordSelectionRange,
} from '../utils/arabicWordTokens'

export interface MushafQcfPageProps {
  pageNumber: number
  editionTitle: string
  bookmarkedAyahs?: readonly string[]
  activeAyahKey?: string | null
  activeWordHighlight?: ActiveWordHighlight | null
  selectedRange?: WordSelectionRange | null
  interactive?: boolean
  onToggleAyahBookmark?: (verseKey: string) => void
  onAyahClick?: (ayahKey: string, surahNumber: number, pageNumber: number) => void
  shouldIgnoreAyahClick?: () => boolean
}

interface LineSeparatorState {
  vbH: number
  ys: number[]
}

interface RangeUnderlineBar {
  left: number
  top: number
  width: number
}

interface HighlightBand {
  left: number
  top: number
  width: number
  height: number
}

function measureQcfActiveAyahBars(
  pageEl: HTMLDivElement,
  innerEl: HTMLDivElement,
): HighlightBand[] {
  const pageRect = pageEl.getBoundingClientRect()
  if (pageRect.width < 40 || pageRect.height < 40) return []
  const bars: HighlightBand[] = []
  const rowEls = Array.from(innerEl.querySelectorAll<HTMLElement>('.mushaf-qcf-row'))
  for (const row of rowEls) {
    const activeWords = Array.from(row.querySelectorAll<HTMLElement>('.mushaf-qcf-word.is-active-ayah'))
    if (activeWords.length === 0) continue
    let minLeft = Infinity
    let maxRight = -Infinity
    let minTop = Infinity
    let maxBottom = -Infinity
    for (const el of activeWords) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.left < minLeft) minLeft = r.left
      if (r.right > maxRight) maxRight = r.right
      if (r.top < minTop) minTop = r.top
      if (r.bottom > maxBottom) maxBottom = r.bottom
    }
    if (Number.isFinite(minLeft) && maxRight > minLeft) {
      bars.push({
        left: minLeft - pageRect.left - 3,
        top: minTop - pageRect.top,
        width: maxRight - minLeft + 6,
        height: Math.max(0, maxBottom - minTop),
      })
    }
  }
  return bars
}

function measureQcfRangeBars(
  pageEl: HTMLDivElement,
  innerEl: HTMLDivElement,
): RangeUnderlineBar[] {
  const pageRect = pageEl.getBoundingClientRect()
  if (pageRect.width < 40 || pageRect.height < 40) return []
  const bars: RangeUnderlineBar[] = []
  const rowEls = Array.from(innerEl.querySelectorAll<HTMLElement>('.mushaf-qcf-row'))
  for (const row of rowEls) {
    const selected = Array.from(row.querySelectorAll<HTMLElement>('.mushaf-qcf-word.is-range-selected'))
    if (selected.length === 0) continue
    let minLeft = Infinity
    let maxRight = -Infinity
    let maxBottom = -Infinity
    for (const el of selected) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.left < minLeft) minLeft = r.left
      if (r.right > maxRight) maxRight = r.right
      if (r.bottom > maxBottom) maxBottom = r.bottom
    }
    if (Number.isFinite(minLeft) && maxRight > minLeft) {
      bars.push({
        left: minLeft - pageRect.left,
        top: maxBottom - pageRect.top - 2.5,
        width: maxRight - minLeft,
      })
    }
  }
  return bars
}

function QcfLineSeparators({
  vbH,
  ys,
  narrow,
}: {
  vbH: number
  ys: readonly number[]
  narrow: boolean
}) {
  const gradId = useId()
  const xStart = narrow ? 150 : 18
  const xEnd = narrow ? 1110 : 1242
  const cx = 630

  if (ys.length === 0 || vbH <= 0) return null

  return (
    <svg
      className="mushaf-line-separators mushaf-typeset-separators is-visible"
      viewBox={`0 0 1260 ${vbH}`}
      preserveAspectRatio="xMidYMid slice"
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

function QcfOpeningFrame({ vbH }: { vbH: number }) {
  const safeVbH = vbH > 200 ? vbH : 2009
  const frameX0 = 64
  const frameX1 = 1196
  const frameW = frameX1 - frameX0
  const frameTop = 148
  const frameBot = safeVbH - 96
  const cx = 630

  return (
    <svg
      className="mushaf-opening-decor is-visible mushaf-typeset-opening-frame"
      viewBox={`0 0 1260 ${safeVbH}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <rect
        x={frameX0}
        y={frameTop}
        width={frameW}
        height={frameBot - frameTop}
        rx="18"
        fill="#f7efda"
        fillOpacity="0.22"
        stroke="#a67e2d"
        strokeOpacity="0.55"
        strokeWidth="3.2"
        vectorEffect="non-scaling-stroke"
      />
      <rect
        x={frameX0 + 18}
        y={frameTop + 18}
        width={frameW - 36}
        height={frameBot - frameTop - 36}
        rx="11"
        fill="none"
        stroke="#174434"
        strokeOpacity="0.34"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
      />
      {[
        [frameX0 + 18, frameTop + 18],
        [frameX1 - 18, frameTop + 18],
        [frameX0 + 18, frameBot - 18],
        [frameX1 - 18, frameBot - 18],
      ].map(([rx, ry]) => (
        <g key={`${rx}-${ry}`} transform={`translate(${rx} ${ry})`}>
          <path
            d="M 0 -17 L 5 -5 L 17 0 L 5 5 L 0 17 L -5 5 L -17 0 L -5 -5 Z"
            fill="#f7f0de"
            stroke="#a67e2d"
            strokeWidth="2.1"
          />
          <circle cx="0" cy="0" r="4.5" fill="#174434" fillOpacity="0.78" />
          <circle cx="0" cy="0" r="1.8" fill="#f7f0de" />
        </g>
      ))}
      <g transform={`translate(${cx} ${frameTop})`}>
        <path
          d="M -112 0 C -84 -4 -66 -46 -32 -52 C -14 -55 -7 -72 0 -92 C 7 -72 14 -55 32 -52 C 66 -46 84 -4 112 0 Z"
          fill="#f2e4bf"
          fillOpacity="0.92"
          stroke="#a67e2d"
          strokeWidth="2.6"
        />
        <path
          d="M 0 -44 L 11 -26 L 28 -22 L 11 -16 L 0 0 L -11 -16 L -28 -22 L -11 -26 Z"
          fill="#a67e2d"
          fillOpacity="0.9"
        />
        <circle cx="0" cy="-22" r="4.8" fill="#f7f0de" />
        <circle cx="0" cy="-106" r="5" fill="#a67e2d" />
      </g>
      <g transform={`translate(${cx} ${frameBot})`}>
        <path
          d="M -68 0 C -44 4 -30 28 0 36 C 30 28 44 4 68 0 Z"
          fill="#f2e4bf"
          fillOpacity="0.9"
          stroke="#a67e2d"
          strokeWidth="2.2"
        />
        <circle cx="0" cy="14" r="4.2" fill="#174434" fillOpacity="0.75" />
        <circle cx="0" cy="48" r="3.8" fill="#a67e2d" />
      </g>
    </svg>
  )
}

function CartoucheFlank({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={cn('mushaf-cartouche-flank', `is-${side}`)}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <path
        d="M 32 5 L 53 15 L 59 32 L 53 49 L 32 59 L 11 49 L 5 32 L 11 15 Z"
        fill="#f5ebd1"
        stroke="#a67e2d"
        strokeWidth="2.1"
      />
      <path
        d="M 32 12 L 47 19 L 51 32 L 47 45 L 32 52 L 17 45 L 13 32 L 17 19 Z"
        fill="none"
        stroke="#174434"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path d="M 32 20 L 43 32 L 32 44 L 21 32 Z" fill="#a67e2d" fillOpacity="0.86" />
      <circle cx="32" cy="32" r="3.8" fill="#f7f0de" />
    </svg>
  )
}

function QcfSurahHeader({
  arabicName,
  isOpening,
}: {
  arabicName: string
  isOpening: boolean
}) {
  if (isOpening) {
    return (
      <div className="mushaf-opening-surah-head">
        <span className="mushaf-opening-surah-title">سُورَةُ {arabicName}</span>
        <span className="mushaf-opening-crest-rule" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className="mushaf-surah-cartouche">
      <div className="mushaf-cartouche-inner">
        <CartoucheFlank side="right" />
        <span className="mushaf-surah-cartouche-title">سُورَةُ {arabicName}</span>
        <CartoucheFlank side="left" />
      </div>
    </div>
  )
}

function QcfBismillah({ isOpening }: { isOpening: boolean }) {
  if (isOpening) {
    return (
      <div className="mushaf-bismillah-orn">
        <span className="mushaf-bismillah-rule" aria-hidden="true" />
        <p className="mushaf-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <span className="mushaf-bismillah-rule" aria-hidden="true" />
      </div>
    )
  }
  return <p className="mushaf-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
}

function measureQcfSeparators(pageEl: HTMLDivElement, innerEl: HTMLDivElement): LineSeparatorState {
  const pageRect = pageEl.getBoundingClientRect()
  const pageH = pageEl.clientHeight
  const pageW = pageEl.clientWidth
  if (pageH < 60 || pageW < 60 || pageRect.height < 60) {
    return { vbH: 0, ys: [] }
  }
  const vbH = Math.round((pageH / pageW) * 1260)
  const scaleY = pageH / pageRect.height
  const rawYs: number[] = []
  const rowEls = Array.from(innerEl.querySelectorAll<HTMLElement>('.mushaf-qcf-row'))

  for (let i = 0; i + 1 < rowEls.length; i++) {
    const curr = rowEls[i]
    const next = rowEls[i + 1]
    const currIsText = curr.classList.contains('is-words-row')
    const nextIsText = next.classList.contains('is-words-row')
    const currIsBism = curr.classList.contains('is-bism-row')
    if ((!currIsText && !currIsBism) || !nextIsText) continue
    const r1 = curr.getBoundingClientRect()
    const r2 = next.getBoundingClientRect()
    const midPx = ((r1.bottom + r2.top) / 2 - pageRect.top) * scaleY
    rawYs.push(midPx)
  }

  const ys = rawYs
    .map((yPx) => Math.round((yPx / pageH) * vbH))
    .filter((ySvg) => ySvg > 44 && ySvg < vbH - 44)
  return { vbH, ys }
}

export function MushafQcfPage({
  pageNumber,
  editionTitle,
  bookmarkedAyahs,
  activeAyahKey,
  activeWordHighlight,
  selectedRange,
  interactive = true,
  onToggleAyahBookmark,
  onAyahClick,
  shouldIgnoreAyahClick,
}: MushafQcfPageProps) {
  const [data, setData] = useState<QcfPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [separators, setSeparators] = useState<LineSeparatorState>({ vbH: 0, ys: [] })
  const [rangeBars, setRangeBars] = useState<RangeUnderlineBar[]>([])
  const [activeAyahBars, setActiveAyahBars] = useState<HighlightBand[]>([])

  const pageRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  const isOpeningPage = pageNumber <= 2
  const [fontTick, setFontTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setFailed(false)
    setSeparators({ vbH: 0, ys: [] })

    Promise.all([fetchQcfPageData(pageNumber), loadQcfPageFont(pageNumber)])
      .then(([pageData]) => {
        if (!active) return
        setData(pageData)
        setLoading(false)
        // Re-fit once Chromium finishes activating the QCF v2 font face metrics
        if (typeof document !== 'undefined' && 'fonts' in document) {
          void document.fonts.ready.then(() => {
            if (active) setFontTick((t) => t + 1)
          })
        }
      })
      .catch(() => {
        if (!active) return
        setData(null)
        setFailed(true)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [pageNumber])

  const fitLinesToBox = useCallback(() => {
    const pageEl = pageRef.current
    const innerEl = innerRef.current
    if (!pageEl || !innerEl) return

    const style = window.getComputedStyle(pageEl)
    const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    const availH = pageEl.clientHeight - padY
    const availW = pageEl.clientWidth - padX
    if (availH < 40 || availW < 40) return

    const targetH = isOpeningPage ? availH * 0.9 : availH * 0.97
    const innerStyle = window.getComputedStyle(innerEl)
    const innerPadX = parseFloat(innerStyle.paddingLeft) + parseFloat(innerStyle.paddingRight)
    const maxW = Math.max(40, innerEl.clientWidth - innerPadX)
    let lo = 10
    let hi = isOpeningPage ? Math.min(68, maxW * 0.14) : Math.min(54, maxW * 0.1)
    let best = lo

    const rowEls = Array.from(innerEl.querySelectorAll<HTMLElement>('.mushaf-qcf-row'))

    // Temporarily collapse min-height: 100% so scrollHeight reflects true content height during binary search
    const prevMinHeight = innerEl.style.minHeight
    const prevJustify = innerEl.style.justifyContent
    innerEl.style.minHeight = '0'
    innerEl.style.justifyContent = 'flex-start'

    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2
      innerEl.style.fontSize = `${mid}px`
      const fitsH = innerEl.scrollHeight <= targetH
      // Measure true natural content width of each row (not flex-stretched container width)
      const maxRowW = rowEls.reduce((acc, el) => Math.max(acc, el.scrollWidth), 0)
      const fitsW = maxRowW <= maxW + 1
      if (fitsH && fitsW) {
        best = mid
        lo = mid
      } else {
        hi = mid
      }
      if (hi - lo < 0.25) break
    }

    const finalFs = Math.floor(best * 2) / 2
    innerEl.style.fontSize = `${finalFs}px`
    innerEl.style.minHeight = prevMinHeight
    innerEl.style.justifyContent = prevJustify

    const nextSep = measureQcfSeparators(pageEl, innerEl)
    setSeparators((prev) =>
      prev.vbH === nextSep.vbH &&
      prev.ys.length === nextSep.ys.length &&
      prev.ys.every((v, idx) => v === nextSep.ys[idx])
        ? prev
        : nextSep,
    )
  }, [isOpeningPage])

  useLayoutEffect(() => {
    if (loading || failed || !data || data.rows.length === 0) return
    fitLinesToBox()
  }, [data, failed, fitLinesToBox, fontTick, loading])

  useLayoutEffect(() => {
    const pageEl = pageRef.current
    const innerEl = innerRef.current
    if (!selectedRange || loading || failed || !pageEl || !innerEl) {
      setRangeBars((prev) => (prev.length === 0 ? prev : []))
      return
    }
    setRangeBars(measureQcfRangeBars(pageEl, innerEl))
  }, [data, failed, fontTick, loading, selectedRange])

  useLayoutEffect(() => {
    const pageEl = pageRef.current
    const innerEl = innerRef.current
    if (!activeAyahKey || loading || failed || !pageEl || !innerEl) {
      setActiveAyahBars((prev) => (prev.length === 0 ? prev : []))
      return
    }
    setActiveAyahBars(measureQcfActiveAyahBars(pageEl, innerEl))
  }, [activeAyahKey, data, failed, fontTick, loading])

  useEffect(() => {
    if (loading || failed || !data || data.rows.length === 0) return
    const pageEl = pageRef.current
    if (!pageEl || typeof ResizeObserver === 'undefined') return

    let rafId = 0
    const observer = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        fitLinesToBox()
        if (innerRef.current) {
          setRangeBars(measureQcfRangeBars(pageEl, innerRef.current))
          setActiveAyahBars(measureQcfActiveAyahBars(pageEl, innerRef.current))
        }
      })
    })
    observer.observe(pageEl)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [data, failed, fitLinesToBox, loading])

  const surah = getPrimarySurahForPage(pageNumber)

  if (loading) {
    return (
      <div className="mushaf-page-skeleton" aria-hidden="true">
        <span className="mushaf-skeleton-ring" />
        <span className="mushaf-skeleton-label">
          {editionTitle} · Page {pageNumber}
        </span>
      </div>
    )
  }

  if (failed || !data || data.rows.length === 0) {
    return (
      <div className="mushaf-page-fallback">
        <p>
          {editionTitle} · Page {pageNumber}
        </p>
        <span>
          Surah {surah.englishName} ({surah.arabicName}) — unable to load this page right now.
        </span>
      </div>
    )
  }

  const isFullBodyPage = !isOpeningPage && pageNumber !== 604 && data.rows.length >= 12

  return (
    <div
      ref={pageRef}
      className={cn(
        'mushaf-typeset-page mushaf-qcf-page',
        isOpeningPage && 'is-opening-page',
      )}
      dir="rtl"
      lang="ar"
    >
      {isOpeningPage && <QcfOpeningFrame vbH={separators.vbH} />}

      <QcfLineSeparators
        vbH={separators.vbH}
        ys={separators.ys}
        narrow={isOpeningPage}
      />

      {activeAyahBars.map((bar, idx) => (
        <span
          key={`ab-${idx}`}
          className="mushaf-active-ayah-bar"
          aria-hidden="true"
          style={{ left: bar.left, top: bar.top, width: bar.width, height: bar.height }}
        />
      ))}

      {rangeBars.map((bar, idx) => (
        <span
          key={`rb-${idx}`}
          className="mushaf-range-underline"
          aria-hidden="true"
          style={{ left: bar.left, top: bar.top, width: bar.width }}
        />
      ))}

      <div
        ref={innerRef}
        className={cn('mushaf-qcf-inner', isFullBodyPage && 'is-full-page')}
      >
        {data.rows.map((row, rowIdx) => {
          if (row.kind === 'header') {
            return (
              <div key={row.key} className="mushaf-qcf-row is-header-row">
                <QcfSurahHeader
                  arabicName={row.surahArabicName}
                  isOpening={isOpeningPage}
                />
              </div>
            )
          }
          if (row.kind === 'bismillah') {
            return (
              <div key={row.key} className="mushaf-qcf-row is-bism-row">
                <QcfBismillah isOpening={isOpeningPage} />
              </div>
            )
          }
          const nextRow = data.rows[rowIdx + 1]
          const isCentered =
            isOpeningPage ||
            pageNumber === 604 ||
            (nextRow?.kind === 'header' && row.words.length <= 5) ||
            (rowIdx === data.rows.length - 1 && row.words.length <= 4)
          return (
            <div
              key={row.key}
              className={cn(
                'mushaf-qcf-row is-words-row',
                isCentered && 'is-centered-row',
              )}
              style={{ fontFamily: `"${data.fontFamily}", "Amiri", serif` }}
            >
              {row.words.map((word) => {
                const isAyahEnd = word.charType === 'end'
                const isBookmarkedAyah = isAyahEnd && Boolean(bookmarkedAyahs?.includes(word.verseKey))
                const isActiveAyah = activeAyahKey === word.verseKey
                const isActiveWord =
                  isActiveAyah &&
                  isWordInHighlight(word.wordIdx, activeWordHighlight, word.verseKey)
                const isSelectedWord =
                  !isAyahEnd &&
                  isWordInSelectionRange(word.verseKey, word.wordIdx, selectedRange)
                const tip =
                  isAyahEnd && interactive && onToggleAyahBookmark
                    ? isBookmarkedAyah
                      ? `Remove bookmark · Ayah ${word.verseKey}`
                      : `Bookmark ayah ${word.verseKey}`
                    : interactive && onAyahClick
                      ? `Play ayah ${word.verseKey}`
                      : undefined
                return (
                  <span
                    key={word.id}
                    data-verse-key={word.verseKey}
                    data-word-idx={
                      !isAyahEnd && word.wordIdx !== null ? word.wordIdx : undefined
                    }
                    data-mushaf-tip={tip}
                    className={cn(
                      'mushaf-qcf-word',
                      isAyahEnd && 'is-ayah-end',
                      isBookmarkedAyah && 'is-bookmarked-ayah-end',
                      interactive && (isAyahEnd ? onToggleAyahBookmark || onAyahClick : onAyahClick) && 'is-clickable',
                      isActiveAyah && 'is-active-ayah',
                      isActiveWord && 'is-active-word',
                      isSelectedWord && 'is-range-selected',
                    )}
                    onClick={
                      interactive && isAyahEnd && onToggleAyahBookmark
                        ? (e) => {
                            if (shouldIgnoreAyahClick?.()) return
                            e.stopPropagation()
                            onToggleAyahBookmark(word.verseKey)
                          }
                        : interactive && onAyahClick
                          ? (e) => {
                              if (shouldIgnoreAyahClick?.()) return
                              e.stopPropagation()
                              onAyahClick(word.verseKey, word.surahNumber, pageNumber)
                            }
                          : undefined
                    }
                  >
                    {word.codeV2}
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MushafQcfPage
