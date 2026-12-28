export interface ActiveWordHighlight {
  verseKey: string
  /** 0-based inclusive word index aligned with Quran.com segments */
  startIdx: number
  /** 0-based exclusive word index aligned with Quran.com segments */
  endIdx: number
  /** Expected total word count of the Hafs recited verse (guards non-Hafs editions) */
  totalWords?: number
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
