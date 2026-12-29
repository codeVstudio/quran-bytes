export interface ActiveWordHighlight {
  verseKey: string
  /** 0-based inclusive word index aligned with Quran.com segments */
  startIdx: number
  /** 0-based exclusive word index aligned with Quran.com segments */
  endIdx: number
  /** Expected total word count of the Hafs recited verse (guards non-Hafs editions) */
  totalWords?: number
}

export interface WordRef {
  surahNumber: number
  ayahNumber: number
  /** 0-based word index aligned with Quran.com Hafs recitation segments */
  wordIdx: number
  /** Hafs verse key e.g. "2:255" */
  verseKey: string
}

export interface WordSelectionRange {
  from: WordRef
  to: WordRef
}

export function compareWordRefs(a: WordRef, b: WordRef): number {
  if (a.surahNumber !== b.surahNumber) return a.surahNumber - b.surahNumber
  if (a.ayahNumber !== b.ayahNumber) return a.ayahNumber - b.ayahNumber
  return a.wordIdx - b.wordIdx
}

export function normalizeWordRange(a: WordRef, b: WordRef): WordSelectionRange {
  return compareWordRefs(a, b) <= 0 ? { from: a, to: b } : { from: b, to: a }
}

export function isWordInSelectionRange(
  verseKey: string,
  wordIdx: number | null,
  range: WordSelectionRange | null | undefined,
): boolean {
  if (!range || wordIdx === null) return false
  const [sStr, aStr] = verseKey.split(':')
  const surahNumber = Number(sStr)
  const ayahNumber = Number(aStr)
  if (!surahNumber || !ayahNumber) return false
  const ref: WordRef = { surahNumber, ayahNumber, wordIdx, verseKey }
  return compareWordRefs(ref, range.from) >= 0 && compareWordRefs(ref, range.to) <= 0
}

export function formatWordRangeLabel(range: WordSelectionRange): string {
  const { from, to } = range
  if (from.verseKey === to.verseKey) {
    if (from.wordIdx === to.wordIdx) {
      return `${from.verseKey} · word ${from.wordIdx + 1}`
    }
    return `${from.verseKey} · words ${from.wordIdx + 1}–${to.wordIdx + 1}`
  }
  return `${from.verseKey} (w${from.wordIdx + 1}) – ${to.verseKey} (w${to.wordIdx + 1})`
}

export interface ArabicWordToken {
  text: string
  wordIdx: number | null
}

export interface NormalizedSegment {
  startIdx: number
  endIdx: number
  startMs: number
  endMs: number
}

// Matches tokens containing at least one real Arabic letter (excludes standalone waqf marks, digits, and ornaments)
const ARABIC_LETTER_RE = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06FA-\u06FC]/
const ARABIC_LETTER_GLOBAL_RE = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06FA-\u06FC]/g
const ARABIC_MADD_GLOBAL_RE = /(?:[آاويى]|\u0670|\u0653)/g

/**
 * Estimates smooth character-weighted word-level segments across a known ayah
 * `[startMs, endMs]` span (used for imams whose API provides ayah-level timings
 * without recorded per-word timestamps).
 */
export function buildEstimatedWordSegments(
  rawText: string | undefined,
  startMs: number,
  endMs: number,
): Array<[number, number, number, number]> {
  if (!rawText || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return []
  }
  const words = tokenizeArabicWords(rawText).filter((t) => t.wordIdx !== null)
  if (words.length === 0) return []

  const weights = words.map((tok) => {
    const letters = tok.text.match(ARABIC_LETTER_GLOBAL_RE)?.length ?? 1
    const madds = tok.text.match(ARABIC_MADD_GLOBAL_RE)?.length ?? 0
    return Math.max(1.5, letters + madds * 0.75)
  })
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)
  const durationMs = endMs - startMs

  let cursor = startMs
  return words.map((tok, i) => {
    const wordIdx = tok.wordIdx as number
    const slice = (weights[i] / totalWeight) * durationMs
    const segStart = Math.round(cursor)
    cursor += slice
    const segEnd = i === words.length - 1 ? Math.round(endMs) : Math.max(segStart + 1, Math.round(cursor))
    return [wordIdx, wordIdx + 1, segStart, segEnd]
  })
}

export function tokenizeArabicWords(rawText: string): ArabicWordToken[] {
  const parts = rawText.trim().split(/\s+/).filter(Boolean)
  let nextIdx = 0
  return parts.map((text) => {
    if (ARABIC_LETTER_RE.test(text)) {
      const wordIdx = nextIdx
      nextIdx += 1
      return { text, wordIdx }
    }
    return { text, wordIdx: null }
  })
}

export function isWordInHighlight(
  wordIdx: number | null,
  highlight: ActiveWordHighlight | null | undefined,
  verseKey: string,
): boolean {
  if (wordIdx === null || !highlight || highlight.verseKey !== verseKey) return false
  return wordIdx >= highlight.startIdx && wordIdx < highlight.endIdx
}

export function normalizeRecitationSegments(
  rawSegments: ReadonlyArray<ReadonlyArray<number | string>> | undefined,
): NormalizedSegment[] {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return []
  const out: NormalizedSegment[] = []
  for (const seg of rawSegments) {
    if (!Array.isArray(seg) || seg.length < 4) continue
    const startIdx = Number(seg[0])
    const endIdx = Number(seg[1])
    const startMs = Number(seg[2])
    const endMs = Number(seg[3])
    if (
      !Number.isFinite(startIdx) ||
      !Number.isFinite(endIdx) ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      endIdx <= startIdx ||
      endMs < startMs
    ) {
      continue
    }
    out.push({ startIdx, endIdx, startMs, endMs })
  }
  out.sort((a, b) => a.startMs - b.startMs)
  return out
}

export function findActiveWordHighlight(
  segments: readonly NormalizedSegment[],
  currentTimeMs: number,
  verseKey: string,
): ActiveWordHighlight | null {
  if (segments.length === 0) return null
  if (currentTimeMs < segments[0].startMs - 40) return null

  const totalWords = segments.reduce((max, s) => Math.max(max, s.endIdx), 0)

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    if (currentTimeMs >= seg.startMs && currentTimeMs <= seg.endMs) {
      return { verseKey, startIdx: seg.startIdx, endIdx: seg.endIdx, totalWords }
    }
    const next = segments[i + 1]
    // Bridge brief silent gaps between adjacent words so highlighting flows smoothly
    if (next && currentTimeMs > seg.endMs && currentTimeMs < next.startMs) {
      return { verseKey, startIdx: seg.startIdx, endIdx: seg.endIdx, totalWords }
    }
  }

  // Hold the last word smoothly until the audio track ends
  const last = segments[segments.length - 1]
  if (currentTimeMs > last.endMs) {
    return { verseKey, startIdx: last.startIdx, endIdx: last.endIdx, totalWords }
  }

  return null
}
