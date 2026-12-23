import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import { getPrimarySurahForPage } from '../mushafCatalog'
import type { MushafTypesetVariant } from '../mushafEditions'
import {
  fetchTypesetMushafPage,
  TYPESET_EDITION_CONFIG,
  type TypesetPageData,
} from '../api/mushafEditionTextService'

interface MushafTypesetPageProps {
  pageNumber: number
  variant: MushafTypesetVariant
  editionTitle: string
}

interface LineSeparatorState {
  vbH: number
  ys: number[]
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
        d="M 32 4 L 54 14 L 60 32 L 54 50 L 32 60 L 10 50 L 4 32 L 10 14 Z"
        fill="#efe6ce"
        stroke="#1a1712"
        strokeWidth="2.1"
      />
      <path
        d="M 32 11 L 48 19 L 52 32 L 48 45 L 32 53 L 16 45 L 12 32 L 16 19 Z"
        fill="none"
        stroke="#a67e2d"
        strokeWidth="1.7"
      />
      <path
        d="M 32 19 L 44 32 L 32 45 L 20 32 Z"
        fill="#1a1712"
        fillOpacity="0.86"
      />
      <circle cx="32" cy="32" r="4.2" fill="#f7f0de" />
    </svg>
  )
}

/**
 * Traditional monochrome ink & antique-gold Surah cartouche styled after
 * printed King Fahd Complex Madinah Mushaf headers.
 */
function SurahCartouche({ arabicName }: { arabicName: string }) {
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
}: MushafTypesetPageProps) {
  const [data, setData] = useState<TypesetPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [fontTick, setFontTick] = useState(0)
  const [separators, setSeparators] = useState<LineSeparatorState>({ vbH: 0, ys: [] })

  const pageRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)

  const isOpeningPage = pageNumber <= 2

  useEffect(() => {
    let active = true
    setLoading(true)
    setFailed(false)
    setSeparators({ vbH: 0, ys: [] })

    // Load the matched Mushaf font (plus Amiri for banners/Bismillah) alongside the dataset
    const cfg = TYPESET_EDITION_CONFIG[variant]
    if (typeof document !== 'undefined' && 'fonts' in document) {
      Promise.allSettled([
        document.fonts.load(`24px "${cfg.fontFamily}"`),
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

    // Fill the framed calligraphy box naturally while keeping clean top/bottom clearance for diacritics
    const targetH = isOpeningPage ? availH * 0.88 : availH * 0.94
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
      <TypesetLineSeparators
        vbH={separators.vbH}
        ys={separators.ys}
        narrow={isOpeningPage}
      />

      <div ref={innerRef} className="mushaf-typeset-inner">
        {data.blocks.map((block) => (
          <div key={`b-${block.surahNumber}`} className="mushaf-typeset-block">
            {block.showHeader && <SurahCartouche arabicName={block.surahArabicName} />}

            {block.showBismillah &&
              (isOpeningPage ? (
                <OpeningBismillahBanner />
              ) : (
                <p className="mushaf-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
              ))}

            <p className={cn('mushaf-typeset-flow', isOpeningPage && 'is-centered-flow')}>
              {block.ayahs.map((ayah) => (
                <span key={ayah.key} className="mushaf-typeset-ayah">
                  {ayah.text}{' '}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MushafTypesetPage
