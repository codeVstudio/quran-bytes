import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import {
  clampMushafPage,
  getJuzForPage,
  getPrimarySurahForPage,
  getSpreadPages,
  toArabicDigits,
  TOTAL_MUSHAF_PAGES,
} from '../mushafCatalog'
import {
  MUSHAF_EDITIONS,
  type MushafEdition,
  type MushafOpeningPageMeta,
  type MushafSvgLineMeta,
} from '../mushafEditions'
import { warmTypesetEdition } from '../api/mushafEditionTextService'
import { warmQcfPage } from '../api/mushafQcfService'
import {
  normalizeWordRange,
  type ActiveWordHighlight,
  type WordRef,
  type WordSelectionRange,
} from '../utils/arabicWordTokens'
import MushafQcfPage from './MushafQcfPage'
import MushafTypesetPage from './MushafTypesetPage'

export interface MushafBookProps {
  currentPage: number
  isSpread: boolean
  edition?: MushafEdition
  bookmarkedPages: number[]
  bookmarkedAyahs?: readonly string[]
  activeAyahKey?: string | null
  activeWordHighlight?: ActiveWordHighlight | null
  selectionClearNonce?: number
  onPageChange: (page: number) => void
  onTogglePageBookmark: (page: number) => void
  onToggleAyahBookmark?: (verseKey: string) => void
  onAyahClick?: (ayahKey: string, surahNumber: number, pageNumber: number) => void
  onWordRangeSelect?: (range: WordSelectionRange | null) => void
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

const FLIP_DURATION_MS = 640
const loadedMushafUrls = new Set<string>()

const SVG_OVERLAY_VBH = Math.round((550 / 345) * 1260) // 2009 — exact match to 345x550 SVG viewBox

interface MushafAyahPolygon {
  verseKey: string
  surahNumber: number
  ayahNumber: number
  pathD: string
}

interface SvgPageMetaResult {
  seps: readonly number[]
  ayahPolygons: readonly MushafAyahPolygon[]
}

const svgPageMetaCache = new Map<string, Promise<SvgPageMetaResult>>()

interface QuranWsPolygonRow {
  surahNumber?: number
  ayahNumber?: number
  x?: number
  y?: number
  polygon?: string
}

function polygonToSvgPath(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (trimmed.includes('M') || trimmed.includes('m')) return trimmed
  const nums = trimmed.match(/-?\d+(?:\.\d+)?/g)
  if (!nums || nums.length < 6) return ''
  const cmds: string[] = []
  for (let i = 0; i + 1 < nums.length; i += 2) {
    cmds.push(`${i === 0 ? 'M' : 'L'} ${nums[i]} ${nums[i + 1]}`)
  }
  cmds.push('Z')
  return cmds.join(' ')
}

function extractAyahPolygons(rows: QuranWsPolygonRow[]): MushafAyahPolygon[] {
  const out: MushafAyahPolygon[] = []
  for (const row of rows) {
    if (!row.polygon || typeof row.surahNumber !== 'number' || typeof row.ayahNumber !== 'number') {
      continue
    }
    const pathD = polygonToSvgPath(row.polygon)
    if (!pathD) continue
    out.push({
      verseKey: `${row.surahNumber}:${row.ayahNumber}`,
      surahNumber: row.surahNumber,
      ayahNumber: row.ayahNumber,
      pathD,
    })
  }
  return out
}

type PolyPoint = readonly [number, number]

function parsePolygonParts(poly: string): PolyPoint[][] {
  if (!poly) return []
  const parts = poly.includes('M') || poly.includes('m') ? poly.split(/(?=[Mm])/) : [poly]
  const out: PolyPoint[][] = []
  for (const part of parts) {
    const nums = part.match(/-?\d+(?:\.\d+)?/g)
    if (!nums || nums.length < 6) continue
    const pts: PolyPoint[] = []
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = Number(nums[i])
      const y = Number(nums[i + 1])
      if (Number.isFinite(x) && Number.isFinite(y)) {
        pts.push([x, y])
      }
    }
    if (pts.length >= 3) out.push(pts)
  }
  return out
}

function pointInPolygon(x: number, y: number, pts: readonly PolyPoint[]): boolean {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    const denom = yj - yi
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (denom === 0 ? 1e-9 : denom) + xi) {
      inside = !inside
    }
  }
  return inside
}

function clusterSorted(values: number[], threshold: number): number[] {
  if (values.length === 0) return []
  const sorted = [...values].sort((a, b) => a - b)
  const out: number[] = []
  let sum = sorted[0]
  let count = 1
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] <= threshold) {
      sum += sorted[i]
      count += 1
    } else {
      out.push(sum / count)
      sum = sorted[i]
      count = 1
    }
  }
  out.push(sum / count)
  return out
}

/**
 * Fits the rigid 15-line Madinah baseline grid from ayah markers (sub-unit
 * accuracy), then checks point-in-polygon row coverage so multi-line polygons
 * are never dropped and Surah header/Bismillah gaps are always skipped.
 */
function computeSvgSeparatorYs(
  rows: QuranWsPolygonRow[],
  defaultStep: number,
  defaultBaseY: number,
  lineYOffset: number,
): number[] {
  const allPolys: PolyPoint[][] = []
  for (const row of rows) {
    if (row.polygon) {
      allPolys.push(...parsePolygonParts(row.polygon))
    }
  }
  if (allPolys.length === 0) return []

  const rawAyahYs = rows
    .map((r) => r.y)
    .filter((y): y is number => typeof y === 'number' && Number.isFinite(y) && y >= -5 && y <= 555)
  const ayahYs = clusterSorted(rawAyahYs, 12)

  let step = defaultStep
  let baseY = defaultBaseY

  if (ayahYs.length >= 2) {
    const diffs: number[] = []
    for (let i = 0; i < ayahYs.length; i++) {
      for (let j = i + 1; j < ayahYs.length; j++) {
        const d = ayahYs[j] - ayahYs[i]
        if (d >= 31 && d <= 41) diffs.push(d)
      }
    }
    if (diffs.length > 0) {
      diffs.sort((a, b) => a - b)
      step = diffs[Math.floor(diffs.length / 2)]
    }

    let bestErr = Number.POSITIVE_INFINITY
    for (let cand = 0; cand < step; cand += 0.25) {
      let err = 0
      for (const y of ayahYs) {
        const rem = (((y - cand) % step) + step) % step
        const d = Math.min(rem, step - rem)
        err += d * d
      }
      if (err < bestErr) {
        bestErr = err
        baseY = cand
      }
    }

    let sx = 0
    let sy = 0
    let sxx = 0
    let sxy = 0
    for (const y of ayahYs) {
      const k = Math.round((y - baseY) / step)
      sx += k
      sy += y
      sxx += k * k
      sxy += k * y
    }
    const n = ayahYs.length
    const denom = n * sxx - sx * sx
    if (denom > 0) {
      const slope = (n * sxy - sx * sy) / denom
      const intercept = (sy - slope * sx) / n
      if (slope >= 32 && slope <= 39) {
        step = slope
        baseY = intercept
      }
    }
  } else if (ayahYs.length === 1) {
    baseY = (((ayahYs[0] % step) + step) % step)
  }

  while (baseY >= step) baseY -= step
  while (baseY < 0) baseY += step

  const sampleXs = [30, 80, 130, 170, 210, 260, 310]
  const occupied: Array<{ slot: number; cy: number }> = []
  for (let k = 0; baseY + k * step <= 548; k++) {
    const cy = baseY + k * step
    if (allPolys.some((pts) => sampleXs.some((x) => pointInPolygon(x, cy, pts)))) {
      occupied.push({ slot: k, cy })
    }
  }

  const seps: number[] = []
  for (let i = 0; i + 1 < occupied.length; i++) {
    if (occupied[i + 1].slot === occupied[i].slot + 1) {
      const midSvgY = (occupied[i].cy + occupied[i + 1].cy) / 2
      const ovY = Math.round((midSvgY / 550) * SVG_OVERLAY_VBH + lineYOffset)
      if (ovY > 36 && ovY < SVG_OVERLAY_VBH - 36) {
        seps.push(ovY)
      }
    }
  }
  return seps
}

function loadSvgPageMeta(
  meta: MushafSvgLineMeta,
  page: number,
): Promise<SvgPageMetaResult> {
  const jsonUrl = meta.getJsonUrl(page)
  const existing = svgPageMetaCache.get(jsonUrl)
  if (existing) return existing

  const promise = fetch(jsonUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json() as Promise<QuranWsPolygonRow[]>
    })
    .then((rows) => ({
      seps:
        page === 1 || page === 2
          ? meta.openingPages[page].seps
          : computeSvgSeparatorYs(rows, meta.defaultStep, meta.defaultBaseY, meta.lineYOffset),
      ayahPolygons: extractAyahPolygons(rows),
    }))
    .catch(() => {
      svgPageMetaCache.delete(jsonUrl)
      return {
        seps: page === 1 || page === 2 ? meta.openingPages[page].seps : [],
        ayahPolygons: [],
      }
    })

  svgPageMetaCache.set(jsonUrl, promise)
  return promise
}

function warmMushafPages(pages: number[], edition: MushafEdition) {
  if (edition.renderKind === 'qcf') {
    pages.forEach((page) => {
      if (page >= 1 && page <= TOTAL_MUSHAF_PAGES) {
        warmQcfPage(page)
      }
    })
    return
  }
  if (edition.renderKind !== 'image') {
    warmTypesetEdition(edition.renderKind)
    return
  }
  pages.forEach((page) => {
    if (page < 1 || page > TOTAL_MUSHAF_PAGES) return
    const url = edition.getAssetUrls?.(page)[0]
    if (url && !loadedMushafUrls.has(url)) {
      const preload = new Image()
      preload.onload = () => loadedMushafUrls.add(url)
      preload.src = url
    }
    if (edition.svgLineMeta) {
      void loadSvgPageMeta(edition.svgLineMeta, page)
    }
  })
}

function MushafAyahOverlay({
  polygons,
  viewBox,
  pageNumber,
  activeAyahKey,
  visible,
  interactive,
  onAyahClick,
  shouldIgnoreAyahClick,
}: {
  polygons: readonly MushafAyahPolygon[]
  viewBox: string
  pageNumber: number
  activeAyahKey?: string | null
  visible: boolean
  interactive: boolean
  onAyahClick?: (ayahKey: string, surahNumber: number, pageNumber: number) => void
  shouldIgnoreAyahClick?: () => boolean
}) {
  if (!visible || polygons.length === 0) return null

  return (
    <svg
      className={cn('mushaf-ayah-overlay', interactive && onAyahClick && 'is-interactive')}
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden={!interactive || !onAyahClick}
    >
      {polygons.map((poly) => {
        const isActive = activeAyahKey === poly.verseKey
        return (
          <path
            key={poly.verseKey}
            d={poly.pathD}
            data-verse-key={poly.verseKey}
            data-mushaf-tip={interactive && onAyahClick ? `Play ayah ${poly.verseKey}` : undefined}
            className={cn(
              'mushaf-ayah-poly',
              isActive && 'is-active-ayah',
            )}
            onClick={(e) => {
              if (!interactive || !onAyahClick) return
              if (shouldIgnoreAyahClick?.()) return
              e.stopPropagation()
              onAyahClick(poly.verseKey, poly.surahNumber, pageNumber)
            }}
          />
        )
      })}
    </svg>
  )
}

function MushafLineOverlay({
  ys,
  narrow,
  visible,
  vbH = 2038,
}: {
  ys: readonly number[]
  narrow: boolean
  visible: boolean
  vbH?: number
}) {
  const gradId = useId()
  const xStart = narrow ? 180 : 18
  const xEnd = narrow ? 1080 : 1242
  const cx = 630

  if (ys.length === 0) return null

  return (
    <svg
      className={cn('mushaf-line-separators', visible && 'is-visible')}
      viewBox={`0 0 1260 ${vbH}`}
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

/**
 * Refined antique-gold illuminated framing & Bismillah ornament for pages 1 & 2
 * (Al-Fatihah & opening of Al-Baqarah). Sits strictly behind the SVG calligraphy
 * and stays clear of both the built-in Surah title and Arabic text glyphs.
 */
function OpeningBismillahDecor({
  meta,
  visible,
}: {
  meta: MushafOpeningPageMeta
  visible: boolean
}) {
  const bandGradId = useId()
  const ruleGradId = useId()
  const frameX0 = 96
  const frameX1 = 1164
  const frameW = frameX1 - frameX0
  const frameTop = 276
  const frameBot = Math.min(SVG_OVERLAY_VBH - 120, meta.bottomY + 62)
  const cx = 630

  const bTop = meta.bismillahBand?.topY ?? meta.topY
  const bBot = meta.bismillahBand?.bottomY
  const bMid = bBot !== undefined ? (bTop + bBot) / 2 : undefined

  return (
    <svg
      className={cn('mushaf-opening-decor', visible && 'is-visible')}
      viewBox={`0 0 1260 ${SVG_OVERLAY_VBH}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bandGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c49a3a" stopOpacity="0" />
          <stop offset="16%" stopColor="#c49a3a" stopOpacity="0.11" />
          <stop offset="50%" stopColor="#d4b15b" stopOpacity="0.16" />
          <stop offset="84%" stopColor="#c49a3a" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#c49a3a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ruleGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ad8636" stopOpacity="0.06" />
          <stop offset="12%" stopColor="#ad8636" stopOpacity="0.72" />
          <stop offset="50%" stopColor="#a67e2d" stopOpacity="0.92" />
          <stop offset="88%" stopColor="#ad8636" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ad8636" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Outer illuminated double-ruled frame */}
      <rect
        x={frameX0}
        y={frameTop}
        width={frameW}
        height={frameBot - frameTop}
        rx="18"
        fill="#f7efda"
        fillOpacity="0.22"
        stroke="#a67e2d"
        strokeOpacity="0.52"
        strokeWidth="3.2"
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

      {/* Top illuminated dome crest (palmette finial in empty margin above Surah title) */}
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

      {/* Side mid-height subtle diamond clasps inside outer frame */}
      {[frameX0 + 18, frameX1 - 18].map((sx) => {
        const sy = Math.round((frameTop + frameBot) / 2)
        return (
          <g key={`side-${sx}`} transform={`translate(${sx} ${sy})`}>
            <path d="M 0 -16 L 9 0 L 0 16 L -9 0 Z" fill="#f7f0de" stroke="#a67e2d" strokeWidth="2" />
            <circle cx="0" cy="0" r="3" fill="#a67e2d" />
          </g>
        )
      })}

      {/* Illuminated crest rule separating Surah title from Bismillah / opening verse */}
      <g>
        <line
          x1={frameX0 + 54}
          y1={bTop - 4}
          x2={frameX1 - 54}
          y2={bTop - 4}
          stroke={`url(#${ruleGradId})`}
          strokeWidth="1.9"
        />
        <line
          x1={frameX0 + 88}
          y1={bTop + 3}
          x2={frameX1 - 88}
          y2={bTop + 3}
          stroke={`url(#${ruleGradId})`}
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        <g transform={`translate(${cx} ${bTop - 4})`}>
          <path
            d="M -26 0 L -7 -4 L 0 -14 L 7 -4 L 26 0 L 7 4 L 0 14 L -7 4 Z"
            fill="#f7f0de"
            stroke="#a67e2d"
            strokeWidth="1.9"
          />
          <circle cx="0" cy="0" r="3.1" fill="#a67e2d" />
        </g>
      </g>

      {/* Soft gold parchment halo + flanking margin rosettes around the Bismillah row */}
      {bBot !== undefined && bMid !== undefined && (
        <g>
          <rect
            x={frameX0 + 36}
            y={bTop + 6}
            width={frameW - 72}
            height={Math.max(54, bBot - bTop - 12)}
            rx="14"
            fill={`url(#${bandGradId})`}
          />
          {[frameX0 + 74, frameX1 - 74].map((mx) => (
            <g key={`bism-${mx}`} transform={`translate(${mx} ${bMid})`}>
              <line
                x1={mx < cx ? -24 : 24}
                y1={0}
                x2={mx < cx ? 38 : -38}
                y2={0}
                stroke="#a67e2d"
                strokeOpacity="0.58"
                strokeWidth="1.5"
              />
              <path
                d="M 0 -20 L 6 -6 L 20 0 L 6 6 L 0 20 L -6 6 L -20 0 L -6 -6 Z"
                fill="#f5e9cb"
                stroke="#a67e2d"
                strokeWidth="2"
              />
              <path
                d="M 0 -9 L 9 0 L 0 9 L -9 0 Z"
                fill="#174434"
                fillOpacity="0.72"
              />
              <circle cx="0" cy="0" r="2.6" fill="#f7f0de" />
            </g>
          ))}
        </g>
      )}

      {/* Bottom closing gold finial rule */}
      <g transform={`translate(${cx} ${frameBot})`}>
        <path
          d="M -68 0 C -46 4 -34 26 -16 30 C -6 32 -3 42 0 54 C 3 42 6 32 16 30 C 34 26 46 4 68 0 Z"
          fill="#f2e4bf"
          fillOpacity="0.92"
          stroke="#a67e2d"
          strokeWidth="2.2"
        />
        <circle cx="0" cy="18" r="4.2" fill="#a67e2d" />
        <circle cx="0" cy="18" r="1.8" fill="#f7f0de" />
      </g>
    </svg>
  )
}

interface PageFaceProps {
  pageNumber: number
  side: 'right' | 'left' | 'single'
  edition: MushafEdition
  isBookmarked: boolean
  bookmarkedAyahs?: readonly string[]
  activeAyahKey?: string | null
  activeWordHighlight?: ActiveWordHighlight | null
  selectedRange?: WordSelectionRange | null
  interactive?: boolean
  onToggleBookmark?: (page: number) => void
  onToggleAyahBookmark?: (verseKey: string) => void
  onAyahClick?: (ayahKey: string, surahNumber: number, pageNumber: number) => void
  shouldIgnoreAyahClick?: () => boolean
  onCornerTurn?: () => void
  turnHint?: string
}

function MushafPageSheet({
  pageNumber,
  side,
  edition,
  isBookmarked,
  bookmarkedAyahs,
  activeAyahKey,
  activeWordHighlight,
  selectedRange,
  interactive = true,
  onToggleBookmark,
  onToggleAyahBookmark,
  onAyahClick,
  shouldIgnoreAyahClick,
  onCornerTurn,
  turnHint,
}: PageFaceProps) {
  const assetUrls = edition.getAssetUrls?.(pageNumber) ?? []
  const primaryUrl = assetUrls[0] ?? ''
  const imgRef = useRef<HTMLImageElement>(null)
  const [urlIndex, setUrlIndex] = useState(0)
  const imgSrc = assetUrls[urlIndex] ?? ''
  const [imgLoaded, setImgLoaded] = useState(() =>
    Boolean(primaryUrl && loadedMushafUrls.has(primaryUrl)),
  )
  const [imgFailed, setImgFailed] = useState(false)
  const [svgSepYs, setSvgSepYs] = useState<readonly number[]>([])
  const [svgAyahPolys, setSvgAyahPolys] = useState<readonly MushafAyahPolygon[]>([])

  useEffect(() => {
    const urls = edition.getAssetUrls?.(pageNumber) ?? []
    const nextUrl = urls[0] ?? ''
    setUrlIndex(0)
    setImgFailed(false)
    if (!nextUrl) {
      setImgLoaded(false)
      return
    }
    if (
      loadedMushafUrls.has(nextUrl) ||
      (imgRef.current?.complete && imgRef.current.naturalWidth > 0 && imgRef.current.src === nextUrl)
    ) {
      loadedMushafUrls.add(nextUrl)
      setImgLoaded(true)
    } else {
      setImgLoaded(false)
    }
  }, [edition, pageNumber])

  useEffect(() => {
    let active = true
    if (edition.renderKind !== 'image' || !edition.svgLineMeta) {
      setSvgSepYs([])
      setSvgAyahPolys([])
      return
    }
    if (pageNumber === 1 || pageNumber === 2) {
      setSvgSepYs(edition.svgLineMeta.openingPages[pageNumber].seps)
    }
    loadSvgPageMeta(edition.svgLineMeta, pageNumber).then((meta) => {
      if (!active) return
      if (edition.hasLineSeparators) {
        setSvgSepYs(meta.seps)
      }
      setSvgAyahPolys(meta.ayahPolygons)
    })
    return () => {
      active = false
    }
  }, [edition, pageNumber])

  const isSvgAsset = imgSrc.endsWith('.svg')
  const openingMeta =
    isSvgAsset && (pageNumber === 1 || pageNumber === 2)
      ? edition.svgLineMeta?.openingPages[pageNumber]
      : undefined
  const overlayYs = isSvgAsset ? svgSepYs : []
  const overlayVbH = isSvgAsset ? SVG_OVERLAY_VBH : 2038
  const ayahViewBox = edition.svgLineMeta
    ? pageNumber <= 2
      ? edition.svgLineMeta.openingViewBox
      : edition.svgLineMeta.bodyViewBox
    : '0 0 345 550'

  const surah = getPrimarySurahForPage(pageNumber)
  const juz = getJuzForPage(pageNumber)

  const handleImgError = () => {
    if (urlIndex + 1 < assetUrls.length) {
      setUrlIndex(urlIndex + 1)
      setImgLoaded(false)
    } else {
      setImgFailed(true)
    }
  }

  return (
    <article
      className={cn(
        'mushaf-sheet',
        `mushaf-sheet-${side}`,
        `mushaf-edition-${edition.id}`,
        isBookmarked && 'is-bookmarked',
      )}
      data-page={pageNumber}
      aria-label={`${edition.title} Page ${pageNumber}, Surah ${surah.englishName}, Juz ${juz.number}`}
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
            {edition.renderKind === 'qcf' ? (
              <MushafQcfPage
                key={`qcf:${pageNumber}`}
                pageNumber={pageNumber}
                editionTitle={edition.title}
                bookmarkedAyahs={bookmarkedAyahs}
                activeAyahKey={activeAyahKey}
                activeWordHighlight={activeWordHighlight}
                selectedRange={selectedRange}
                interactive={interactive}
                onToggleAyahBookmark={onToggleAyahBookmark}
                onAyahClick={onAyahClick}
                shouldIgnoreAyahClick={shouldIgnoreAyahClick}
              />
            ) : edition.renderKind !== 'image' ? (
              <MushafTypesetPage
                key={`${edition.renderKind}:${pageNumber}`}
                pageNumber={pageNumber}
                variant={edition.renderKind}
                editionTitle={edition.title}
                bookmarkedAyahs={bookmarkedAyahs}
                activeAyahKey={activeAyahKey}
                activeWordHighlight={activeWordHighlight}
                selectedRange={selectedRange}
                onToggleAyahBookmark={interactive ? onToggleAyahBookmark : undefined}
                onAyahClick={
                  interactive && onAyahClick
                    ? (ayahKey, surahNumber) => onAyahClick(ayahKey, surahNumber, pageNumber)
                    : undefined
                }
                shouldIgnoreAyahClick={shouldIgnoreAyahClick}
              />
            ) : (
              <>
                {!imgLoaded && !imgFailed && (
                  <div className="mushaf-page-skeleton" aria-hidden="true">
                    <span className="mushaf-skeleton-ring" />
                    <span className="mushaf-skeleton-label">
                      {edition.shortLabel} · Page {pageNumber}
                    </span>
                  </div>
                )}

                {imgFailed ? (
                  <div className="mushaf-page-fallback">
                    <p>
                      {edition.title} · Page {pageNumber}
                    </p>
                    <span>
                      Surah {surah.englishName} ({surah.arabicName}) · Juz {juz.number}
                    </span>
                  </div>
                ) : (
                  <div className="mushaf-calligraphy-stage">
                    {openingMeta && (
                      <OpeningBismillahDecor meta={openingMeta} visible={imgLoaded} />
                    )}
                    {edition.hasLineSeparators && (
                      <MushafLineOverlay
                        ys={overlayYs}
                        vbH={overlayVbH}
                        narrow={pageNumber <= 2}
                        visible={imgLoaded && overlayYs.length > 0}
                      />
                    )}
                    <img
                      key={`${edition.id}:${pageNumber}:${urlIndex}`}
                      ref={imgRef}
                      src={imgSrc}
                      alt={`${edition.title} Page ${pageNumber} — Surah ${surah.englishName}`}
                      className={cn(
                        'mushaf-page-img',
                        imgSrc.endsWith('.svg') && 'mushaf-page-svg',
                        imgLoaded && 'is-loaded',
                      )}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      onLoad={() => {
                        if (imgSrc) loadedMushafUrls.add(imgSrc)
                        setImgLoaded(true)
                      }}
                      onError={handleImgError}
                    />
                    {isSvgAsset && (
                      <MushafAyahOverlay
                        polygons={svgAyahPolys}
                        viewBox={ayahViewBox}
                        pageNumber={pageNumber}
                        activeAyahKey={activeAyahKey}
                        visible={imgLoaded && svgAyahPolys.length > 0}
                        interactive={interactive}
                        onAyahClick={onAyahClick}
                        shouldIgnoreAyahClick={shouldIgnoreAyahClick}
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <footer className="mushaf-running-footer">
            <span
              className="mushaf-page-medallion"
              data-mushaf-tip={`Page ${pageNumber} of ${TOTAL_MUSHAF_PAGES}`}
            >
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

function readWordRefFromElement(el: Element | null): WordRef | null {
  const wordEl = el?.closest('[data-word-idx]')
  if (!wordEl) return null
  const verseKey = wordEl.getAttribute('data-verse-key')
  const rawIdx = wordEl.getAttribute('data-word-idx')
  if (!verseKey || rawIdx === null) return null
  const wordIdx = Number(rawIdx)
  const [sStr, aStr] = verseKey.split(':')
  const surahNumber = Number(sStr)
  const ayahNumber = Number(aStr)
  if (!Number.isInteger(wordIdx) || wordIdx < 0 || !surahNumber || !ayahNumber) return null
  return { surahNumber, ayahNumber, wordIdx, verseKey }
}

export function MushafBook({
  currentPage,
  isSpread,
  edition = MUSHAF_EDITIONS[0],
  bookmarkedPages,
  bookmarkedAyahs,
  activeAyahKey,
  activeWordHighlight,
  selectionClearNonce,
  onPageChange,
  onTogglePageBookmark,
  onToggleAyahBookmark,
  onAyahClick,
  onWordRangeSelect,
  onViewModeReport,
}: MushafBookProps) {
  const [spreadFlip, setSpreadFlip] = useState<SpreadFlipState | null>(null)
  const [singleFlip, setSingleFlip] = useState<SingleFlipState | null>(null)
  const [dragTiltDeg, setDragTiltDeg] = useState(0)
  const [selectedRange, setSelectedRange] = useState<WordSelectionRange | null>(null)
  const [rangeDragging, setRangeDragging] = useState(false)

  const deskRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const flipTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{ x: number; y: number; id: number } | null>(null)
  const dragMovedRef = useRef(false)
  const rangeAnchorRef = useRef<WordRef | null>(null)
  const rangeStartPosRef = useRef<{ x: number; y: number; id: number } | null>(null)
  const rangeMovedRef = useRef(false)
  const isRangeDraggingRef = useRef(false)
  const touchHoldTimerRef = useRef<number | null>(null)
  const touchHoldStartRef = useRef<{ x: number; y: number; id: number; word: WordRef } | null>(null)
  const selectedRangeRef = useRef<WordSelectionRange | null>(null)
  selectedRangeRef.current = selectedRange
  const shouldIgnoreAyahClick = useCallback(() => dragMovedRef.current, [])

  const clearTouchHold = useCallback(() => {
    if (touchHoldTimerRef.current !== null) {
      window.clearTimeout(touchHoldTimerRef.current)
      touchHoldTimerRef.current = null
    }
    touchHoldStartRef.current = null
  }, [])

  useEffect(() => {
    if (!selectionClearNonce) return
    selectedRangeRef.current = null
    setSelectedRange(null)
  }, [selectionClearNonce])

  useEffect(() => {
    return () => {
      if (touchHoldTimerRef.current !== null) {
        window.clearTimeout(touchHoldTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    onViewModeReport?.(isSpread ? 'spread' : 'single')
  }, [isSpread, onViewModeReport])

  // Preload immediate adjacent pages after a brief yield so active pages never compete for sockets
  useEffect(() => {
    const offsets = isSpread ? [2, 3, -1, -2] : [1, -1, 2]
    const timer = window.setTimeout(() => {
      warmMushafPages(
        offsets.map((delta) => currentPage + delta),
        edition,
      )
    }, 350)
    return () => window.clearTimeout(timer)
  }, [currentPage, edition, isSpread])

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
      warmMushafPages([nextSpread.rightPage + 2, nextSpread.leftPage + 2], edition)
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
      warmMushafPages([nextSingle, nextSingle + 1], edition)
      finishSingleFlip(nextSingle, {
        dir: 'next',
        fromPage: currentPage,
        toPage: nextSingle,
      })
    }
  }, [currentPage, edition, finishSingleFlip, finishSpreadFlip, isSpread, leftPage, rightPage, singleFlip, spreadFlip])

  const handleTurnPrev = useCallback(() => {
    if (spreadFlip || singleFlip) return
    if (isSpread) {
      if (rightPage <= 1) return
      const prevRight = clampMushafPage(rightPage - 2)
      const prevSpread = getSpreadPages(prevRight)
      warmMushafPages([prevSpread.rightPage - 2, prevSpread.leftPage - 2], edition)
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
      warmMushafPages([prevSingle, prevSingle - 1], edition)
      finishSingleFlip(prevSingle, {
        dir: 'prev',
        fromPage: currentPage,
        toPage: prevSingle,
      })
    }
  }, [currentPage, edition, finishSingleFlip, finishSpreadFlip, isSpread, leftPage, rightPage, singleFlip, spreadFlip])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedRange) {
        setSelectedRange(null)
        onWordRangeSelect?.(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onWordRangeSelect, selectedRange])

  useEffect(() => {
    const onWindowPointerUp = () => {
      clearTouchHold()
      if (!isRangeDraggingRef.current) return
      isRangeDraggingRef.current = false
      rangeAnchorRef.current = null
      rangeStartPosRef.current = null
      setRangeDragging(false)
      if (rangeMovedRef.current) {
        dragMovedRef.current = true
        onWordRangeSelect?.(selectedRangeRef.current)
      }
    }
    window.addEventListener('pointerup', onWindowPointerUp)
    window.addEventListener('touchend', onWindowPointerUp)
    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp)
      window.removeEventListener('touchend', onWindowPointerUp)
    }
  }, [clearTouchHold, onWordRangeSelect])

  // Non-passive touchmove listener keeps mobile browsers from hijacking long-press word drags as page scroll
  useEffect(() => {
    const stageEl = stageRef.current
    if (!stageEl) return
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (!touch) return
      if (touchHoldStartRef.current && !isRangeDraggingRef.current) {
        const dx = touch.clientX - touchHoldStartRef.current.x
        const dy = touch.clientY - touchHoldStartRef.current.y
        if (dx * dx + dy * dy > 100) {
          clearTouchHold()
        }
        return
      }
      if (!isRangeDraggingRef.current || !rangeAnchorRef.current) return
      e.preventDefault()
      window.getSelection()?.removeAllRanges()
      const hitEl = document.elementFromPoint(touch.clientX, touch.clientY)
      const hitWord = readWordRefFromElement(hitEl)
      if (hitWord) {
        const nextRange = normalizeWordRange(rangeAnchorRef.current, hitWord)
        selectedRangeRef.current = nextRange
        setSelectedRange(nextRange)
      }
    }
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => stageEl.removeEventListener('touchmove', onTouchMove)
  }, [clearTouchHold])

  // Swipe / drag gesture handler for single-page mode + drag-to-select (desktop & mobile long-press)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (spreadFlip || singleFlip) return
    if ((e.target as HTMLElement).closest('button')) return
    dragMovedRef.current = false
    clearTouchHold()

    const startWord = onWordRangeSelect ? readWordRefFromElement(e.target as Element | null) : null

    // Mouse / pen drag starting on a Qur'an word selects an exact word-to-word playback range immediately
    if (e.pointerType !== 'touch' && e.button === 0 && startWord) {
      // Prevent native browser text-drag from swallowing pointermove events while selecting words
      e.preventDefault()
      rangeAnchorRef.current = startWord
      rangeStartPosRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
      rangeMovedRef.current = false
      isRangeDraggingRef.current = true
      return
    }

    // Touch: long-press (280ms) on a word starts word range selection; quick swipe still turns pages
    if (e.pointerType === 'touch' && startWord) {
      touchHoldStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId, word: startWord }
      touchHoldTimerRef.current = window.setTimeout(() => {
        const hold = touchHoldStartRef.current
        if (!hold) return
        touchHoldTimerRef.current = null
        touchHoldStartRef.current = null
        dragStartRef.current = null
        setDragTiltDeg(0)
        rangeAnchorRef.current = hold.word
        rangeStartPosRef.current = { x: hold.x, y: hold.y, id: hold.id }
        rangeMovedRef.current = true
        dragMovedRef.current = true
        isRangeDraggingRef.current = true
        setRangeDragging(true)
        setHoverTip(null)
        window.getSelection()?.removeAllRanges()
        const initialRange = normalizeWordRange(hold.word, hold.word)
        selectedRangeRef.current = initialRange
        setSelectedRange(initialRange)
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(14)
        }
      }, 280)
    }

    dragStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touchHoldStartRef.current && touchHoldStartRef.current.id === e.pointerId) {
      const dx = e.clientX - touchHoldStartRef.current.x
      const dy = e.clientY - touchHoldStartRef.current.y
      if (dx * dx + dy * dy > 100) {
        clearTouchHold()
      }
    }

    if (
      isRangeDraggingRef.current &&
      rangeAnchorRef.current &&
      rangeStartPosRef.current &&
      rangeStartPosRef.current.id === e.pointerId
    ) {
      const dx = e.clientX - rangeStartPosRef.current.x
      const dy = e.clientY - rangeStartPosRef.current.y
      const hitEl = document.elementFromPoint(e.clientX, e.clientY)
      const hitWord = readWordRefFromElement(hitEl)
      const movedToOtherWord =
        hitWord !== null &&
        (hitWord.verseKey !== rangeAnchorRef.current.verseKey ||
          hitWord.wordIdx !== rangeAnchorRef.current.wordIdx)

      if (!rangeMovedRef.current && (movedToOtherWord || dx * dx + dy * dy > 25)) {
        rangeMovedRef.current = true
        dragMovedRef.current = true
        setRangeDragging(true)
        setHoverTip(null)
        window.getSelection()?.removeAllRanges()
        const initialEnd = hitWord ?? rangeAnchorRef.current
        const nextRange = normalizeWordRange(rangeAnchorRef.current, initialEnd)
        selectedRangeRef.current = nextRange
        setSelectedRange(nextRange)
      } else if (rangeMovedRef.current && hitWord) {
        window.getSelection()?.removeAllRanges()
        const nextRange = normalizeWordRange(rangeAnchorRef.current, hitWord)
        selectedRangeRef.current = nextRange
        setSelectedRange(nextRange)
      }
      return
    }

    if (!dragStartRef.current || dragStartRef.current.id !== e.pointerId) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      dragMovedRef.current = true
    }
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      // Clamp live curl tilt preview so single page bends subtly under finger without leaving bounds
      const tilt = Math.max(-24, Math.min(24, (dx / 180) * 24))
      setDragTiltDeg(tilt)
    }
  }

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    clearTouchHold()
    if (
      isRangeDraggingRef.current &&
      rangeStartPosRef.current &&
      rangeStartPosRef.current.id === e.pointerId
    ) {
      const didDrag = rangeMovedRef.current
      isRangeDraggingRef.current = false
      rangeAnchorRef.current = null
      rangeStartPosRef.current = null
      setRangeDragging(false)
      if (didDrag) {
        dragMovedRef.current = true
        onWordRangeSelect?.(selectedRangeRef.current)
      } else {
        // Plain click without dragging clears any stale selection and lets single-ayah play run
        selectedRangeRef.current = null
        setSelectedRange(null)
        onWordRangeSelect?.(null)
      }
      return
    }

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

  const [hoverTip, setHoverTip] = useState<{ text: string; x: number; y: number } | null>(null)

  const handleDeskPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || isRangeDraggingRef.current) {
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
    const y = e.clientY
    setHoverTip({ text, x: clampedX, y })
  }, [])

  const clearHoverTip = useCallback(() => {
    setHoverTip((prev) => (prev ? null : prev))
  }, [])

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
        rangeDragging && 'is-range-dragging',
      )}
      onPointerMove={handleDeskPointerMove}
      onPointerLeave={clearHoverTip}
      onPointerDown={clearHoverTip}
    >
      <div
        ref={stageRef}
        className="mushaf-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={() => {
          clearTouchHold()
          dragStartRef.current = null
          setDragTiltDeg(0)
          if (isRangeDraggingRef.current) {
            isRangeDraggingRef.current = false
            rangeAnchorRef.current = null
            rangeStartPosRef.current = null
            setRangeDragging(false)
            if (rangeMovedRef.current) {
              dragMovedRef.current = true
              onWordRangeSelect?.(selectedRangeRef.current)
            }
          }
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
                <MushafPageSheet
                  pageNumber={shownLeftPage}
                  side="left"
                  edition={edition}
                  isBookmarked={bookmarkedPages.includes(shownLeftPage)}
                  bookmarkedAyahs={bookmarkedAyahs}
                  activeAyahKey={activeAyahKey}
                  activeWordHighlight={activeWordHighlight}
                  selectedRange={selectedRange}
                  onToggleBookmark={onTogglePageBookmark}
                  onToggleAyahBookmark={onToggleAyahBookmark}
                  onAyahClick={onAyahClick}
                  shouldIgnoreAyahClick={shouldIgnoreAyahClick}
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
                  edition={edition}
                  isBookmarked={bookmarkedPages.includes(shownRightPage)}
                  bookmarkedAyahs={bookmarkedAyahs}
                  activeAyahKey={activeAyahKey}
                  activeWordHighlight={activeWordHighlight}
                  selectedRange={selectedRange}
                  onToggleBookmark={onTogglePageBookmark}
                  onToggleAyahBookmark={onToggleAyahBookmark}
                  onAyahClick={onAyahClick}
                  shouldIgnoreAyahClick={shouldIgnoreAyahClick}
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
                      edition={edition}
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
                      edition={edition}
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
                  edition={edition}
                  isBookmarked={bookmarkedPages.includes(singleFlip ? singleFlip.toPage : currentPage)}
                  bookmarkedAyahs={bookmarkedAyahs}
                  activeAyahKey={activeAyahKey}
                  activeWordHighlight={activeWordHighlight}
                  selectedRange={selectedRange}
                  onToggleBookmark={onTogglePageBookmark}
                  onToggleAyahBookmark={onToggleAyahBookmark}
                  onAyahClick={onAyahClick}
                  shouldIgnoreAyahClick={shouldIgnoreAyahClick}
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
                      edition={edition}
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
            data-mushaf-tip="Prev Spread (Arrow Right)"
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

export default MushafBook
