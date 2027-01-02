import type { MushafTypesetVariant } from '../mushafEditions'
import { fetchTypesetSurahVerses } from './mushafEditionTextService'

export interface RiwayahWordRef {
  key: string
  wIdx: number
}

export interface SurahAlignment {
  /** Map from Hafs `${verseKey}:${wordIdx}` -> Riwayah `{ key, wIdx }` */
  hToR: Map<string, RiwayahWordRef>
  /** Map from Riwayah `${verseKey}:${wordIdx}` -> Hafs `{ key, wIdx }` */
  rToH: Map<string, RiwayahWordRef>
  /** Map from Hafs `verseKey` -> Set of Riwayah `verseKey`s it overlaps */
  hVerseToRVerses: Map<string, Set<string>>
  /** Map from Riwayah `verseKey` -> first matching Hafs `verseKey` (for click-to-play) */
  rVerseToHVerse: Map<string, string>
}

const QURAN_COM_BASE = 'https://api.quran.com/api/v4'
const HAFS_SURAH_CACHE_PREFIX = 'qb_hafs_surah_words_v1:'
const CACHE_TTL_MS = 1000 * 60 * 60 * 12 // 12h
const ARABIC_LETTER_RE = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06FA-\u06FC]/

// Editions whose ayah numbering differs from Hafs and require word-level alignment
export function needsRiwayahAlignment(variant: MushafTypesetVariant): boolean {
  return (
    variant === 'warsh' ||
    variant === 'qaloon' ||
    variant === 'doori' ||
    variant === 'soosi'
  )
}

function skeletonizeArabicWord(raw: string): string {
  return raw
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06E5\u06E6]/g, '')
    .replace(/[أإآٱٲٳٵا]/g, 'ا')
    .replace(/[ىيیئ]/g, 'ي')
    .replace(/[ؤو]/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/[^ابتثجحخدذرزسشصضطظعغفقكلمنهويء]/g, '')
}

function extractWordSkeletons(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((tok) => ARABIC_LETTER_RE.test(tok))
    .map(skeletonizeArabicWord)
    .filter(Boolean)
}

interface RawVerseEntry {
  key: string
  text: string
}

const hafsSurahCache = new Map<number, Promise<RawVerseEntry[]>>()
const alignmentCache = new Map<string, Promise<SurahAlignment>>()

function readHafsStorage(surahNumber: number): RawVerseEntry[] | null {
  try {
    const raw = window.localStorage.getItem(`${HAFS_SURAH_CACHE_PREFIX}${surahNumber}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { ts: number; data: RawVerseEntry[] }
    if (parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.data)) {
      return parsed.data
    }
  } catch {
    // Ignore storage read issues
  }
  return null
}

function writeHafsStorage(surahNumber: number, data: RawVerseEntry[]): void {
  try {
    window.localStorage.setItem(
      `${HAFS_SURAH_CACHE_PREFIX}${surahNumber}`,
      JSON.stringify({ ts: Date.now(), data }),
    )
  } catch {
    // Ignore quota issues
  }
}

function fetchHafsSurahVerses(surahNumber: number): Promise<RawVerseEntry[]> {
  const existing = hafsSurahCache.get(surahNumber)
  if (existing) return existing

  const stored = typeof window !== 'undefined' ? readHafsStorage(surahNumber) : null
  if (stored && stored.length > 0) {
    const resolved = Promise.resolve(stored)
    hafsSurahCache.set(surahNumber, resolved)
    return resolved
  }

  const promise = (async () => {
    const entries: RawVerseEntry[] = []
    let page = 1
    let totalPages = 1

    while (page <= totalPages && page <= 10) {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 14000)
      try {
        const res = await fetch(
          `${QURAN_COM_BASE}/verses/by_chapter/${surahNumber}?fields=verse_key,text_uthmani&per_page=300&page=${page}`,
          { signal: controller.signal },
        )
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const payload = (await res.json()) as {
          verses?: Array<{ verse_key?: string; text_uthmani?: string }>
          pagination?: { total_pages?: number }
        }
        for (const v of payload.verses ?? []) {
          if (v.verse_key && v.text_uthmani) {
            entries.push({ key: v.verse_key, text: v.text_uthmani })
          }
        }
        totalPages = payload.pagination?.total_pages ?? 1
        page += 1
      } finally {
        window.clearTimeout(timer)
      }
    }

    if (entries.length > 0 && typeof window !== 'undefined') {
      writeHafsStorage(surahNumber, entries)
    }
    return entries
  })().catch((err) => {
    hafsSurahCache.delete(surahNumber)
    throw err
  })

  hafsSurahCache.set(surahNumber, promise)
  return promise
}

function computeSurahAlignment(
  hafsVerses: RawVerseEntry[],
  riwayahVerses: RawVerseEntry[],
): SurahAlignment {
  const hWords: Array<{ key: string; wIdx: number; sk: string }> = []
  for (const v of hafsVerses) {
    const ws = extractWordSkeletons(v.text)
    ws.forEach((sk, wIdx) => hWords.push({ key: v.key, wIdx, sk }))
  }

  const rWords: Array<{ key: string; wIdx: number; sk: string }> = []
  for (const v of riwayahVerses) {
    const ws = extractWordSkeletons(v.text)
    ws.forEach((sk, wIdx) => rWords.push({ key: v.key, wIdx, sk }))
  }

  // In Warsh, Qalun, Al-Duri, and Al-Susi, Surah 1's Bismillah is unnumbered so 1:1 is Al-Hamd (Hafs 1:2)
  let hi = 0
  if (
    hafsVerses[0]?.key === '1:1' &&
    rWords[0]?.sk !== hWords[0]?.sk &&
    hWords.length >= 4 &&
    rWords[0]?.sk === hWords[4]?.sk
  ) {
    hi = 4
  }

  const hToR = new Map<string, RiwayahWordRef>()
  const rToH = new Map<string, RiwayahWordRef>()
  const hVerseToRVerses = new Map<string, Set<string>>()
  const rVerseToHVerse = new Map<string, string>()

  const recordMatch = (h: { key: string; wIdx: number }, r: { key: string; wIdx: number }) => {
    hToR.set(`${h.key}:${h.wIdx}`, { key: r.key, wIdx: r.wIdx })
    if (!rToH.has(`${r.key}:${r.wIdx}`)) {
      rToH.set(`${r.key}:${r.wIdx}`, { key: h.key, wIdx: h.wIdx })
    }
    let set = hVerseToRVerses.get(h.key)
    if (!set) {
      set = new Set<string>()
      hVerseToRVerses.set(h.key, set)
    }
    set.add(r.key)
    if (!rVerseToHVerse.has(r.key)) {
      rVerseToHVerse.set(r.key, h.key)
    }
  }

  let ri = 0
  while (hi < hWords.length && ri < rWords.length) {
    if (hWords[hi].sk === rWords[ri].sk) {
      recordMatch(hWords[hi], rWords[ri])
      hi += 1
      ri += 1
    } else if (ri + 1 < rWords.length && hWords[hi].sk === rWords[ri + 1].sk) {
      ri += 1
    } else if (hi + 1 < hWords.length && hWords[hi + 1].sk === rWords[ri].sk) {
      hi += 1
    } else if (
      ri + 1 < rWords.length &&
      hi + 1 < hWords.length &&
      hWords[hi].sk.slice(0, 2) === rWords[ri].sk.slice(0, 2)
    ) {
      recordMatch(hWords[hi], rWords[ri])
      hi += 1
      ri += 1
    } else {
      let matched = false
      for (let d = 1; d <= 4 && !matched; d += 1) {
        if (ri + d < rWords.length && hWords[hi].sk === rWords[ri + d].sk) {
          ri += d
          matched = true
        } else if (hi + d < hWords.length && hWords[hi + d].sk === rWords[ri].sk) {
          hi += d
          matched = true
        }
      }
      if (!matched) {
        recordMatch(hWords[hi], rWords[ri])
        hi += 1
        ri += 1
      }
    }
  }

  return { hToR, rToH, hVerseToRVerses, rVerseToHVerse }
}

export function fetchSurahAlignment(
  variant: MushafTypesetVariant,
  surahNumber: number,
): Promise<SurahAlignment> {
  const cacheKey = `${variant}:${surahNumber}`
  const existing = alignmentCache.get(cacheKey)
  if (existing) return existing

  const promise = Promise.all([
    fetchHafsSurahVerses(surahNumber),
    fetchTypesetSurahVerses(variant, surahNumber),
  ])
    .then(([hafsVerses, riwayahVerses]) => computeSurahAlignment(hafsVerses, riwayahVerses))
    .catch((err) => {
      alignmentCache.delete(cacheKey)
      throw err
    })

  alignmentCache.set(cacheKey, promise)
  return promise
}
