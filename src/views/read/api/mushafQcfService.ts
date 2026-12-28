import { clampMushafPage, getSurahByNumber } from '../mushafCatalog'

export interface QcfWord {
  id: number
  verseKey: string
  surahNumber: number
  ayahNumber: number
  /** 0-based word index aligned with Quran.com recitation segments; null for ayah-end medallion */
  wordIdx: number | null
  codeV2: string
  lineNumber: number
  charType: 'word' | 'end' | string
}

export type QcfPageRow =
  | {
      kind: 'header'
      key: string
      lineNumber: number
      surahNumber: number
      surahArabicName: string
      surahEnglishName: string
    }
  | {
      kind: 'bismillah'
      key: string
      lineNumber: number
      surahNumber: number
    }
  | {
      kind: 'words'
      key: string
      lineNumber: number
      words: QcfWord[]
    }

export interface QcfPageData {
  pageNumber: number
  fontFamily: string
  isOpeningPage: boolean
  rows: QcfPageRow[]
}

const QURAN_COM_BASE = 'https://api.quran.com/api/v4'
const QCF_V2_FONT_BASE = 'https://verses.quran.foundation/fonts/quran/hafs/v2/woff2'

const pageDataCache = new Map<number, Promise<QcfPageData>>()
const fontLoadCache = new Map<number, Promise<string>>()

export function getQcfFontFamily(pageNumber: number): string {
  const safe = clampMushafPage(pageNumber)
  return `QCF_V2_P${String(safe).padStart(3, '0')}`
}

export function loadQcfPageFont(pageNumber: number): Promise<string> {
  const safe = clampMushafPage(pageNumber)
  const existing = fontLoadCache.get(safe)
  if (existing) return existing

  const family = getQcfFontFamily(safe)
  const url = `${QCF_V2_FONT_BASE}/p${safe}.woff2`

  const promise = (async () => {
    if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
      return family
    }
    const face = new FontFace(family, `url("${url}") format("woff2")`, {
      display: 'block',
    })
    const loaded = await face.load()
    document.fonts.add(loaded)
    return family
  })().catch((err) => {
    fontLoadCache.delete(safe)
    throw err
  })

  fontLoadCache.set(safe, promise)
  return promise
}

interface RawWord {
  id: number
  position: number
  code_v2?: string
  line_number: number
  char_type_name: string
}

interface RawVerse {
  verse_key: string
  words?: RawWord[]
}

function buildRowsFromVerses(pageNumber: number, verses: RawVerse[]): QcfPageRow[] {
  const lineWords = new Map<number, QcfWord[]>()
  const headerLines = new Map<
    number,
    { surahNumber: number; surahArabicName: string; surahEnglishName: string }
  >()
  const bismillahLines = new Map<number, number>()

  for (const verse of verses) {
    const [surahStr, ayahStr] = verse.verse_key.split(':')
    const surahNumber = Number(surahStr) || 1
    const ayahNumber = Number(ayahStr) || 1
    const words = verse.words ?? []
    if (words.length === 0) continue

    const firstLine = words[0].line_number
    if (ayahNumber === 1) {
      const meta = getSurahByNumber(surahNumber)
      const hasBismillah = surahNumber !== 1 && surahNumber !== 9
      if (hasBismillah) {
        if (firstLine >= 3) {
          headerLines.set(firstLine - 2, {
            surahNumber,
            surahArabicName: meta.arabicName,
            surahEnglishName: meta.englishName,
          })
          bismillahLines.set(firstLine - 1, surahNumber)
        } else if (firstLine === 2) {
          bismillahLines.set(1, surahNumber)
        }
      } else if (firstLine >= 2) {
        headerLines.set(firstLine - 1, {
          surahNumber,
          surahArabicName: meta.arabicName,
          surahEnglishName: meta.englishName,
        })
      }
    }

    let wordCounter = 0
    for (const w of words) {
      if (!w.code_v2) continue
      const isWord = w.char_type_name === 'word'
      const wordIdx = isWord ? wordCounter : null
      if (isWord) wordCounter += 1

      const bucket = lineWords.get(w.line_number) ?? []
      bucket.push({
        id: w.id,
        verseKey: verse.verse_key,
        surahNumber,
        ayahNumber,
        wordIdx,
        codeV2: w.code_v2,
        lineNumber: w.line_number,
        charType: w.char_type_name,
      })
      lineWords.set(w.line_number, bucket)
    }
  }

  const allLineNumbers = new Set<number>([
    ...lineWords.keys(),
    ...headerLines.keys(),
    ...bismillahLines.keys(),
  ])

  const sortedLines = [...allLineNumbers].sort((a, b) => a - b)
  const rows: QcfPageRow[] = []

  for (const ln of sortedLines) {
    const hdr = headerLines.get(ln)
    if (hdr) {
      rows.push({
        kind: 'header',
        key: `hdr-${pageNumber}-${hdr.surahNumber}`,
        lineNumber: ln,
        surahNumber: hdr.surahNumber,
        surahArabicName: hdr.surahArabicName,
        surahEnglishName: hdr.surahEnglishName,
      })
      continue
    }
    const bismSurah = bismillahLines.get(ln)
    if (bismSurah !== undefined) {
      rows.push({
        kind: 'bismillah',
        key: `bism-${pageNumber}-${bismSurah}`,
        lineNumber: ln,
        surahNumber: bismSurah,
      })
      continue
    }
    const words = lineWords.get(ln)
    if (words && words.length > 0) {
      rows.push({
        kind: 'words',
        key: `ln-${pageNumber}-${ln}`,
        lineNumber: ln,
        words,
      })
    }
  }

  return rows
}

export function fetchQcfPageData(pageNumber: number): Promise<QcfPageData> {
  const safe = clampMushafPage(pageNumber)
  const existing = pageDataCache.get(safe)
  if (existing) return existing

  const url = `${QURAN_COM_BASE}/verses/by_page/${safe}?words=true&word_fields=code_v2,line_number,position&per_page=50`

  const promise = (async () => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 14000)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const payload = (await res.json()) as { verses?: RawVerse[] }
      const verses = payload.verses ?? []
      return {
        pageNumber: safe,
        fontFamily: getQcfFontFamily(safe),
        isOpeningPage: safe <= 2,
        rows: buildRowsFromVerses(safe, verses),
      }
    } finally {
      window.clearTimeout(timer)
    }
  })().catch((err) => {
    pageDataCache.delete(safe)
    throw err
  })

  pageDataCache.set(safe, promise)
  return promise
}

export function warmQcfPage(pageNumber: number): void {
  const safe = clampMushafPage(pageNumber)
  void Promise.allSettled([fetchQcfPageData(safe), loadQcfPageFont(safe)])
}
