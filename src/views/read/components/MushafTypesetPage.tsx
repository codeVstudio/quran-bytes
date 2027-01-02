import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import { getPrimarySurahForPage } from '../mushafCatalog'
import type { MushafTypesetVariant } from '../mushafEditions'
import {
  fetchTypesetMushafPage,
  loadTypesetFont,
  type TypesetPageData,
} from '../api/mushafEditionTextService'
import {
  fetchSurahAlignment,
  needsRiwayahAlignment,
  type SurahAlignment,
} from '../api/riwayahAlignmentService'
import {
  isWordInHighlight,
  isWordInSelectionRange,
  tokenizeArabicWords,
  type ActiveWordHighlight,
  type WordSelectionRange,
} from '../utils/arabicWordTokens'

const AYAH_END_NUM_RE = /[\u0660-\u0669\u06F0-\u06F9\u06DD\uFD3E\uFD3F0-9]/

interface MushafTypesetPageProps {
  pageNumber: number
  variant: MushafTypesetVariant
  editionTitle: string
  bookmarkedAyahs?: readonly string[]
  activeAyahKey?: string | null
  activeWordHighlight?: ActiveWordHighlight | null
  selectedRange?: WordSelectionRange | null
  onToggleAyahBookmark?: (verseKey: string) => void
  onAyahClick?: (ayahKey: string, surahNumber: number) => void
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

function measureTypesetRangeBars(
  pageEl: HTMLDivElement,
  innerEl: HTMLDivElement,
): RangeUnderlineBar[] {
  const pageRect = pageEl.getBoundingClientRect()
  if (pageRect.width < 40 || pageRect.height < 40) return []
  const selected = Array.from(
    innerEl.querySelectorAll<HTMLElement>('.mushaf-typeset-word.is-range-selected'),
  )
  if (selected.length === 0) return []
  const fs = parseFloat(window.getComputedStyle(innerEl).fontSize) || 24
  const threshold = fs * 0.55

  const rects: Array<{ left: number; right: number; bottom: number; cy: number }> = []
  for (const el of selected) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    rects.push({
      left: r.left - pageRect.left + pageEl.scrollLeft,
      right: r.right - pageRect.left + pageEl.scrollLeft,
      bottom: r.bottom - pageRect.top + pageEl.scrollTop,
      cy: (r.top + r.bottom) / 2 - pageRect.top + pageEl.scrollTop,
    })
  }
  if (rects.length === 0) return []
  rects.sort((a, b) => a.cy - b.cy)

  const lines: Array<{ left: number; right: number; bottom: number; cySum: number; count: number }> = []
  for (const r of rects) {
    const last = lines[lines.length - 1]
    if (last && Math.abs(r.cy - last.cySum / last.count) <= threshold) {
      last.left = Math.min(last.left, r.left)
      last.right = Math.max(last.right, r.right)
      last.bottom = Math.max(last.bottom, r.bottom)
      last.cySum += r.cy
      last.count += 1
    } else {
      lines.push({ left: r.left, right: r.right, bottom: r.bottom, cySum: r.cy, count: 1 })
    }
  }

  return lines.map((line) => ({
    left: line.left,
    top: line.bottom - 2.5,
    width: Math.max(0, line.right - line.left),
  }))
}

/**
 * Matches the exact gold inter-line hairline & diamond rosette used on the
 * Madinah Uthmani – Hafs edition (MushafLineOverlay in MushafBook.tsx),
 * preserving exact 1:1 rosette proportions at every viewport aspect ratio.
 */
function TypesetLineSeparators({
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
      <path
        d="M 32 20 L 43 32 L 32 44 L 21 32 Z"
        fill="#a67e2d"
        fillOpacity="0.86"
      />
      <circle cx="32" cy="32" r="3.8" fill="#f7f0de" />
    </svg>
  )
}

/**
 * Antique-gold & emerald Surah header cartouche aligned visually with the
 * printed King Fahd Complex vector SVG editions.
 */
function SurahCartouche({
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

/**
 * Mirrors OpeningBismillahDecor from MushafBook.tsx so Al-Susi & Indo-Pak
 * opening pages (1 & 2) share the exact same illuminated frame, palmette
 * crown crest, corner rosettes, side clasps, and bottom finial as the SVGs.
 */
function TypesetOpeningFrame({ vbH }: { vbH: number }) {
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

      {/* Corner gold rosettes */}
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

      {/* Top illuminated dome crest (palmette finial) */}
      <g transform={`translate(${cx} ${frameTop})`}>
        <path
          d="M -112 0 C -84 -4 -66 -46 -32 -52 C -14 -55 -7 -72 0 -92 C 7 -72 14 -55 32 -52 C 66 -46 84 -4 112 0 Z"
          fill="#f2e4bf"
          fillOpacity="0.92"
          stroke="#a67e2d"
          strokeWidth="2.6"
        />
        <path
          d="M -78 -4 C -58 -8 -44 -34 -22 -38 C -9 -40 -4 -52 0 -66 C 4 -52 9 -40 22 -38 C 44 -34 58 -8 78 -4"
          fill="none"
          stroke="#174434"
          strokeOpacity="0.45"
          strokeWidth="1.6"
        />
        <path
          d="M 0 -44 L 11 -26 L 28 -22 L 11 -16 L 0 0 L -11 -16 L -28 -22 L -11 -26 Z"
          fill="#a67e2d"
          fillOpacity="0.9"
        />
        <circle cx="0" cy="-22" r="4.8" fill="#f7f0de" />
        <circle cx="0" cy="-106" r="5" fill="#a67e2d" />
        <circle cx="-132" cy="-2" r="3.6" fill="#a67e2d" fillOpacity="0.75" />
        <circle cx="132" cy="-2" r="3.6" fill="#a67e2d" fillOpacity="0.75" />
      </g>

      {/* Side mid-height diamond clasps */}
      {[frameX0 + 18, frameX1 - 18].map((sx) => {
        const sy = Math.round((frameTop + frameBot) / 2)
        return (
          <g key={`side-${sx}`} transform={`translate(${sx} ${sy})`}>
            <path d="M 0 -16 L 9 0 L 0 16 L -9 0 Z" fill="#f7f0de" stroke="#a67e2d" strokeWidth="2" />
            <circle cx="0" cy="0" r="3" fill="#a67e2d" />
          </g>
        )
      })}

      {/* Bottom finial */}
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

function BismillahRosette() {
  return (
    <svg className="mushaf-bismillah-rosette" viewBox="0 0 36 36" aria-hidden="true">
      <path
        d="M 18 2 L 23 13 L 34 18 L 23 23 L 18 34 L 13 23 L 2 18 L 13 13 Z"
        fill="#f5e9cb"
        stroke="#a67e2d"
        strokeWidth="1.9"
      />
      <path d="M 18 10 L 26 18 L 18 26 L 10 18 Z" fill="#174434" fillOpacity="0.78" />
      <circle cx="18" cy="18" r="2.6" fill="#f7f0de" />
    </svg>
  )
}

function OpeningBismillahBanner() {
  return (
    <div className="mushaf-bismillah-orn">
      <span className="mushaf-bismillah-rule" aria-hidden="true" />
      <BismillahRosette />
      <p className="mushaf-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      <BismillahRosette />
      <span className="mushaf-bismillah-rule" aria-hidden="true" />
    </div>
  )
}

function measureLineSeparators(
  pageEl: HTMLDivElement,
  innerEl: HTMLDivElement,
  fontSize: number,
): LineSeparatorState {
  const pageRect = pageEl.getBoundingClientRect()
  const pageH = pageEl.clientHeight
  const pageW = pageEl.clientWidth
  if (pageH < 60 || pageW < 60 || pageRect.height < 60) {
    return { vbH: 0, ys: [] }
  }

  const vbH = Math.round((pageH / pageW) * 1260)
  const scaleY = pageH / pageRect.height
  const rawYs: number[] = []
  const minLineGap = fontSize * 0.9
  const maxLineGap = fontSize * 3.6
  const clusterThreshold = fontSize * 0.65

  const flowNodes = innerEl.querySelectorAll<HTMLElement>('.mushaf-typeset-flow')
  flowNodes.forEach((flowEl) => {
    const range = document.createRange()
    range.selectNodeContents(flowEl)
    const rects = Array.from(range.getClientRects()).filter(
      (r) => r.width > 1.5 && r.height > 4,
    )
    if (rects.length === 0) return

    const sorted = rects
      .map((r) => ({
        top: (r.top - pageRect.top) * scaleY,
        bottom: (r.bottom - pageRect.top) * scaleY,
        cy: ((r.top + r.bottom) / 2 - pageRect.top) * scaleY,
      }))
      .sort((a, b) => a.cy - b.cy)

    const lines: Array<{ top: number; bottom: number; cy: number }> = []
    let sumCy = sorted[0].cy
    let count = 1
    let anchor = sorted[0].cy
    let minTop = sorted[0].top
    let maxBot = sorted[0].bottom

    for (let i = 1; i < sorted.length; i++) {
      const item = sorted[i]
      if (Math.abs(item.cy - anchor) <= clusterThreshold) {
        sumCy += item.cy
        count += 1
        anchor = sumCy / count
        if (item.top < minTop) minTop = item.top
        if (item.bottom > maxBot) maxBot = item.bottom
      } else {
        lines.push({ top: minTop, bottom: maxBot, cy: sumCy / count })
        sumCy = item.cy
        count = 1
        anchor = item.cy
        minTop = item.top
        maxBot = item.bottom
      }
    }
    lines.push({ top: minTop, bottom: maxBot, cy: sumCy / count })

    // Place a separator cleanly in the gap between Bismillah and line 1
    const prevEl = flowEl.previousElementSibling as HTMLElement | null
    if (
      prevEl &&
      (prevEl.classList.contains('mushaf-bismillah') ||
        prevEl.classList.contains('mushaf-bismillah-orn')) &&
      lines.length > 0
    ) {
      const bRect = prevEl.getBoundingClientRect()
      const bBottom = (bRect.bottom - pageRect.top) * scaleY
      const bCy = ((bRect.top + bRect.bottom) / 2 - pageRect.top) * scaleY
      const bGap = lines[0].cy - bCy
      if (bGap >= minLineGap * 0.85 && bGap <= maxLineGap && lines[0].cy > bBottom + fontSize * 0.45) {
        rawYs.push(Math.max(bBottom + 2, (bBottom + lines[0].top) / 2))
      }
    }

    for (let i = 0; i + 1 < lines.length; i++) {
      const centerGap = lines[i + 1].cy - lines[i].cy
      if (centerGap >= minLineGap && centerGap <= maxLineGap) {
        // Place rule in the exact midpoint between line i's box bottom and line i+1's box top
        rawYs.push((lines[i].bottom + lines[i + 1].top) / 2)
      }
    }
  })

  // Convert pixel Y positions to the distortion-free 1260×vbH coordinate space
  const mapped = rawYs
    .map((yPx) => Math.round((yPx / pageH) * vbH))
    .filter((ySvg) => ySvg > 44 && ySvg < vbH - 44)
    .sort((a, b) => a - b)

  const deduped: number[] = []
  for (const y of mapped) {
    if (deduped.length === 0 || y - deduped[deduped.length - 1] > 28) {
      deduped.push(y)
    }
  }
  return { vbH, ys: deduped }
}

export function MushafTypesetPage({
  pageNumber,
  variant,
  editionTitle,
  bookmarkedAyahs,
  activeAyahKey,
  activeWordHighlight,
  selectedRange,
  onToggleAyahBookmark,
  onAyahClick,
  shouldIgnoreAyahClick,
}: MushafTypesetPageProps) {
  const [data, setData] = useState<TypesetPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [fontTick, setFontTick] = useState(0)
  const [separators, setSeparators] = useState<LineSeparatorState>({ vbH: 0, ys: [] })
  const [rangeBars, setRangeBars] = useState<RangeUnderlineBar[]>([])
  const [alignments, setAlignments] = useState<Record<number, SurahAlignment>>({})

  const pageRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  const isOpeningPage = pageNumber <= 2
  const usesAlignment = needsRiwayahAlignment(variant)

  useEffect(() => {
    let active = true
    setLoading(true)
    setFailed(false)
    setSeparators({ vbH: 0, ys: [] })

    // Load the matched Mushaf font (from VITE_MEDIA_BASE_URL with CDN fallback) plus Amiri
    if (typeof document !== 'undefined' && 'fonts' in document) {
      Promise.allSettled([
        loadTypesetFont(variant),
        document.fonts.load('24px "Amiri"'),
      ]).then(() => {
        if (active) setFontTick((t) => t + 1)
      })
    }

    fetchTypesetMushafPage(variant, pageNumber)
      .then((res) => {
        if (!active) return
        setData(res)
        setLoading(false)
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
  }, [pageNumber, variant])

  // Load exact word-level Hafs -> Riwayah alignment for Warsh (3), Qalun (4), Al-Duri (5), Al-Susi (7)
  useEffect(() => {
    if (!usesAlignment || !data || data.blocks.length === 0) return
    let active = true
    const surahNums = [...new Set(data.blocks.map((b) => b.surahNumber))]
    Promise.all(
      surahNums.map((sNum) =>
        fetchSurahAlignment(variant, sNum)
          .then((al) => [sNum, al] as const)
          .catch(() => null),
      ),
    ).then((entries) => {
      if (!active) return
      setAlignments((prev) => {
        const next = { ...prev }
        let changed = false
        for (const entry of entries) {
          if (entry && next[entry[0]] !== entry[1]) {
            next[entry[0]] = entry[1]
            changed = true
          }
        }
        return changed ? next : prev
      })
    })
    return () => {
      active = false
    }
  }, [data, usesAlignment, variant])

  // Reset alignments when switching Mushaf edition
  useEffect(() => {
    setAlignments({})
  }, [variant])

  const mappedActiveKeys = useMemo<Set<string> | null>(() => {
    if (!usesAlignment || !activeAyahKey) return null
    const sNum = Number(activeAyahKey.split(':')[0])
    const al = alignments[sNum]
    if (!al) return null
    return al.hVerseToRVerses.get(activeAyahKey) ?? new Set<string>()
  }, [activeAyahKey, alignments, usesAlignment])

  const mappedActiveWords = useMemo<Set<string> | null>(() => {
    if (!usesAlignment || !activeWordHighlight) return null
    const sNum = Number(activeWordHighlight.verseKey.split(':')[0])
    const al = alignments[sNum]
    if (!al) return null
    const set = new Set<string>()
    for (let w = activeWordHighlight.startIdx; w < activeWordHighlight.endIdx; w += 1) {
      const ref = al.hToR.get(`${activeWordHighlight.verseKey}:${w}`)
      if (ref) set.add(`${ref.key}:${ref.wIdx}`)
    }
    return set
  }, [activeWordHighlight, alignments, usesAlignment])

  const fitTextToPage = useCallback(() => {
    const pageEl = pageRef.current
    const innerEl = innerRef.current
    if (!pageEl || !innerEl) return

    const style = window.getComputedStyle(pageEl)
    const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    const availH = pageEl.clientHeight - padY
    const availW = pageEl.clientWidth - padX
    if (availH < 40 || availW < 40) return

    // Fill the framed calligraphy box tightly while keeping subtle clearance for diacritics
    const targetH = isOpeningPage ? availH * 0.92 : availH * 0.98
    const minFs = 12
    const maxFs = isOpeningPage
      ? Math.max(24, Math.min(66, availW * 0.11))
      : Math.max(22, Math.min(60, availW * 0.095))

    let lo = minFs
    let hi = maxFs
    let best = minFs

    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2
      innerEl.style.fontSize = `${mid}px`
      const fitsH = innerEl.scrollHeight <= targetH
      const fitsW = innerEl.scrollWidth <= innerEl.clientWidth + 1
      if (fitsH && fitsW) {
        best = mid
        lo = mid
      } else {
        hi = mid
      }
      if (hi - lo < 0.3) break
    }

    const finalFs = Math.floor(best * 2) / 2
    innerEl.style.fontSize = `${finalFs}px`

    const nextSep = measureLineSeparators(pageEl, innerEl, finalFs)
    setSeparators((prev) =>
      prev.vbH === nextSep.vbH &&
      prev.ys.length === nextSep.ys.length &&
      prev.ys.every((v, idx) => v === nextSep.ys[idx])
        ? prev
        : nextSep,
    )
  }, [isOpeningPage])

  useLayoutEffect(() => {
    if (loading || failed || !data || data.blocks.length === 0) return
    fitTextToPage()
  }, [data, failed, fitTextToPage, fontTick, loading, variant])

  useLayoutEffect(() => {
    const pageEl = pageRef.current
    const innerEl = innerRef.current
    if (!selectedRange || loading || failed || !pageEl || !innerEl) {
      setRangeBars((prev) => (prev.length === 0 ? prev : []))
      return
    }
    setRangeBars(measureTypesetRangeBars(pageEl, innerEl))
  }, [alignments, data, failed, fontTick, loading, selectedRange, variant])

  useEffect(() => {
    if (loading || failed || !data || data.blocks.length === 0) return
    const pageEl = pageRef.current
    if (!pageEl || typeof ResizeObserver === 'undefined') return

    let rafId = 0
    const observer = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        fitTextToPage()
        if (innerRef.current) {
          setRangeBars(measureTypesetRangeBars(pageEl, innerRef.current))
        }
      })
    })
    observer.observe(pageEl)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [data, failed, fitTextToPage, loading])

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

  if (failed || !data || data.blocks.length === 0) {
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

  return (
    <div
      ref={pageRef}
      className={cn(
        'mushaf-typeset-page',
        `is-variant-${variant}`,
        isOpeningPage && 'is-opening-page',
      )}
      dir="rtl"
      lang="ar"
    >
      {isOpeningPage && <TypesetOpeningFrame vbH={separators.vbH} />}

      <TypesetLineSeparators
        vbH={separators.vbH}
        ys={separators.ys}
        narrow={isOpeningPage}
      />

      {rangeBars.map((bar, idx) => (
        <span
          key={`trb-${idx}`}
          className="mushaf-range-underline"
          aria-hidden="true"
          style={{ left: bar.left, top: bar.top, width: bar.width }}
        />
      ))}

      <div ref={innerRef} className="mushaf-typeset-inner">
        {data.blocks.map((block) => (
          <div key={`b-${block.surahNumber}`} className="mushaf-typeset-block">
            {block.showHeader && (
              <SurahCartouche
                arabicName={block.surahArabicName}
                isOpening={isOpeningPage}
              />
            )}

            {block.showBismillah &&
              (isOpeningPage ? (
                <OpeningBismillahBanner />
              ) : (
                <p className="mushaf-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
              ))}

            <p className={cn('mushaf-typeset-flow', isOpeningPage && 'is-centered-flow')}>
              {block.ayahs.map((ayah) => {
                const isActiveAyah = usesAlignment
                  ? Boolean(mappedActiveKeys?.has(ayah.key))
                  : activeAyahKey === ayah.key
                const hasAlignedWordHighlight =
                  usesAlignment && isActiveAyah && Boolean(mappedActiveWords && mappedActiveWords.size > 0)
                const ayahTokens = tokenizeArabicWords(ayah.text)
                const ayahWordCount = ayahTokens.reduce((n, t) => (t.wordIdx !== null ? n + 1 : n), 0)
                const canBoldWords =
                  hasAlignedWordHighlight ||
                  (!usesAlignment &&
                    isActiveAyah &&
                    activeWordHighlight?.verseKey === ayah.key &&
                    (!activeWordHighlight?.totalWords ||
                      ayahWordCount === activeWordHighlight.totalWords))
                const surahAl = usesAlignment ? alignments[ayah.surahNumber] : undefined
                return (
                  <span
                    key={ayah.key}
                    data-verse-key={ayah.key}
                    data-mushaf-tip={onAyahClick ? `Play ayah ${ayah.key}` : undefined}
                    className={cn(
                      'mushaf-typeset-ayah',
                      onAyahClick && 'is-clickable',
                      isActiveAyah && 'is-active-ayah',
                    )}
                    onClick={
                      onAyahClick
                        ? (e) => {
                            if (shouldIgnoreAyahClick?.()) return
                            e.stopPropagation()
                            const targetKey = usesAlignment
                              ? surahAl?.rVerseToHVerse.get(ayah.key) ?? ayah.key
                              : ayah.key
                            onAyahClick(targetKey, ayah.surahNumber)
                          }
                        : undefined
                    }
                  >
                    {ayahTokens.map((tok, i) => {
                      const isAyahEndToken = tok.wordIdx === null && AYAH_END_NUM_RE.test(tok.text)
                      const bookmarkKey = usesAlignment
                        ? surahAl?.rVerseToHVerse.get(ayah.key) ?? ayah.key
                        : ayah.key
                      const isBookmarkedAyah =
                        isAyahEndToken && Boolean(bookmarkedAyahs?.includes(bookmarkKey))
                      const isActiveWord =
                        canBoldWords &&
                        (hasAlignedWordHighlight
                          ? tok.wordIdx !== null && Boolean(mappedActiveWords?.has(`${ayah.key}:${tok.wordIdx}`))
                          : isWordInHighlight(tok.wordIdx, activeWordHighlight, ayah.key))
                      const hafsRef =
                        tok.wordIdx !== null
                          ? usesAlignment
                            ? surahAl?.rToH.get(`${ayah.key}:${tok.wordIdx}`) ?? null
                            : { key: ayah.key, wIdx: tok.wordIdx }
                          : null
                      const isSelectedWord =
                        hafsRef !== null &&
                        isWordInSelectionRange(hafsRef.key, hafsRef.wIdx, selectedRange)
                      return (
                        <Fragment key={`${ayah.key}-w-${i}`}>
                          <span
                            data-verse-key={hafsRef ? hafsRef.key : undefined}
                            data-word-idx={hafsRef ? hafsRef.wIdx : undefined}
                            data-mushaf-tip={
                              isAyahEndToken && onToggleAyahBookmark
                                ? isBookmarkedAyah
                                  ? `Remove bookmark · Ayah ${bookmarkKey}`
                                  : `Bookmark ayah ${bookmarkKey}`
                                : undefined
                            }
                            className={cn(
                              'mushaf-typeset-word',
                              isAyahEndToken && 'mushaf-typeset-ayah-end',
                              isAyahEndToken && onToggleAyahBookmark && 'is-clickable',
                              isBookmarkedAyah && 'is-bookmarked-ayah-end',
                              isActiveWord && 'is-active-word',
                              isSelectedWord && 'is-range-selected',
                            )}
                            onClick={
                              isAyahEndToken && onToggleAyahBookmark
                                ? (e) => {
                                    if (shouldIgnoreAyahClick?.()) return
                                    e.stopPropagation()
                                    onToggleAyahBookmark(bookmarkKey)
                                  }
                                : undefined
                            }
                          >
                            {tok.text}
                          </span>{' '}
                        </Fragment>
                      )
                    })}
                  </span>
                )
              })}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MushafTypesetPage
