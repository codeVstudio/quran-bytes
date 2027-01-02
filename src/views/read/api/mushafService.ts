import { FALLBACK_SURAHS } from '@/data/quranFallback'
import {
  getPrimarySurahForPage,
  getSurahByNumber,
  MUSHAF_SURAHS,
  TOTAL_MUSHAF_PAGES,
  clampMushafPage,
} from '../mushafCatalog'
import { fuzzyMatchScore, normalizeSearchText } from '../utils/fuzzySearch'

const WELL_KNOWN_VERSE_ALIASES: ReadonlyArray<{
  phrases: readonly string[]
  surahNumber: number
  ayahNumber: number
  label: string
}> = [
  { phrases: ['ayatul kursi', 'ayat al kursi', 'ayah kursi', 'kursi', 'throne verse'], surahNumber: 2, ayahNumber: 255, label: 'Ayat al-Kursi' },
  { phrases: ['amanar rasul', 'last two verses baqarah', 'last ayat baqarah'], surahNumber: 2, ayahNumber: 285, label: 'Amanar-Rasul' },
  { phrases: ['light verse', 'ayat an nur', 'ayatul nur'], surahNumber: 24, ayahNumber: 35, label: 'Verse of Light' },
  { phrases: ['bismillah', 'basmala'], surahNumber: 1, ayahNumber: 1, label: 'Bismillah' },
]

export interface MushafPageVerse {
  verseKey: string
  surahNumber: number
  surahEnglishName: string
  ayahNumber: number
  pageNumber: number
  juzNumber: number
  arabic: string
  translation: string
  audioUrl: string
}

export interface MushafPageData {
  pageNumber: number
  editionId: string
  verses: MushafPageVerse[]
  isFallback?: boolean
}

export interface MushafSearchResult {
  id: string
  surahNumber: number
  surahName: string
  ayahNumber?: number
  pageNumber: number
  snippet: string
  kind: 'page' | 'surah' | 'verse'
}

const QURAN_COM_BASE = 'https://api.quran.com/api/v4'
const QURAN_COM_QDC_BASE = 'https://api.qurancdn.com/api/qdc'
const ALQURAN_BASE = 'https://api.alquran.cloud/v1'

const TRANSLATION_ID_MAP: Record<string, number> = {
  'en.sahih': 20,
  'en.yusufali': 22,
  'en.pickthall': 19,
  'ur.jalandhry': 234,
}

const pageCache = new Map<string, MushafPageData>()

function stripHtmlNotes(raw: string): string {
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeAudioUrl(url?: string): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://verses.quran.com/${url.replace(/^\/+/, '')}`
}

function buildAlafasyAyahUrl(surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0')
  const a = String(ayah).padStart(3, '0')
  return `https://verses.quran.com/Alafasy/mp3/${s}${a}.mp3`
}

interface QuranComVerseRaw {
  verse_number: number
  verse_key: string
  text_uthmani?: string
  chapter_id?: number
  page_number?: number
  juz_number?: number
  audio?: { url?: string }
  translations?: Array<{ text?: string }>
}

interface AlquranPageAyahRaw {
  number: number
  numberInSurah: number
  text: string
  juz?: number
  page?: number
  surah?: { number: number; englishName: string }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 11000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`)
    }
    return (await res.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

export async function fetchMushafPageVerses(
  pageNumber: number,
  editionId = 'en.sahih',
): Promise<MushafPageData> {
  const safePage = clampMushafPage(pageNumber)
  const cacheKey = `${safePage}:${editionId}`
  const existing = pageCache.get(cacheKey)
  if (existing) return existing

  const quranComTransId = TRANSLATION_ID_MAP[editionId] ?? 20

  try {
    // Use QDC with `mushaf=1` so the returned verses match the exact QCF v2 page being displayed
    // (api.quran.com/api/v4/verses/by_page ignores `mushaf=1` and returns v1 pagination).
    const quranComUrl = `${QURAN_COM_QDC_BASE}/verses/by_page/${safePage}?mushaf=1&translations=${quranComTransId}&per_page=50&fields=text_uthmani,chapter_id,page_number,juz_number,verse_key`
    const [qcRes, asadRes] = await Promise.all([
      fetchJsonWithTimeout<{ verses: QuranComVerseRaw[] }>(quranComUrl),
      editionId === 'en.asad'
        ? fetchJsonWithTimeout<{ data?: { ayahs?: AlquranPageAyahRaw[] } }>(
            `${ALQURAN_BASE}/page/${safePage}/en.asad`,
          ).catch(() => null)
        : Promise.resolve(null),
    ])

    const asadByKey = new Map<string, string>()
    for (const a of asadRes?.data?.ayahs ?? []) {
      if (a.surah?.number && a.numberInSurah && a.text) {
        asadByKey.set(`${a.surah.number}:${a.numberInSurah}`, a.text)
      }
    }

    const verses: MushafPageVerse[] = (qcRes.verses ?? []).map((item) => {
      const [chapPart, ayahPart] = item.verse_key.split(':').map(Number)
      const surahNumber = item.chapter_id || chapPart || getPrimarySurahForPage(safePage).number
      const ayahNumber = ayahPart || item.verse_number
      const surahMeta = getSurahByNumber(surahNumber)
      const verseKey = item.verse_key || `${surahNumber}:${ayahNumber}`
      const transText =
        (editionId === 'en.asad' ? asadByKey.get(verseKey) : undefined) ??
        item.translations?.[0]?.text ??
        ''

      return {
        verseKey,
        surahNumber,
        surahEnglishName: surahMeta.englishName,
        ayahNumber,
        pageNumber: item.page_number ?? safePage,
        juzNumber: item.juz_number ?? 1,
        arabic: item.text_uthmani ?? '',
        translation: stripHtmlNotes(transText),
        audioUrl: normalizeAudioUrl(item.audio?.url) || buildAlafasyAyahUrl(surahNumber, ayahNumber),
      }
    })

    if (verses.length > 0) {
      const result: MushafPageData = { pageNumber: safePage, editionId, verses, isFallback: false }
      pageCache.set(cacheKey, result)
      return result
    }
  } catch {
    // Fall back to AlQuran.cloud page endpoint below
  }

  try {
    const [arRes, trRes] = await Promise.all([
      fetchJsonWithTimeout<{ data?: { ayahs?: AlquranPageAyahRaw[] } }>(
        `${ALQURAN_BASE}/page/${safePage}/quran-uthmani`,
      ),
      fetchJsonWithTimeout<{ data?: { ayahs?: AlquranPageAyahRaw[] } }>(
        `${ALQURAN_BASE}/page/${safePage}/${editionId}`,
      ).catch(() => null),
    ])
    const arAyahs = arRes.data?.ayahs ?? []
    const trAyahs = trRes?.data?.ayahs ?? []

    if (arAyahs.length > 0) {
      const verses: MushafPageVerse[] = arAyahs.map((ayah, idx) => {
        const surahNumber = ayah.surah?.number ?? getPrimarySurahForPage(safePage).number
        const surahMeta = getSurahByNumber(surahNumber)
        return {
          verseKey: `${surahNumber}:${ayah.numberInSurah}`,
          surahNumber,
          surahEnglishName: ayah.surah?.englishName ?? surahMeta.englishName,
          ayahNumber: ayah.numberInSurah,
          pageNumber: ayah.page ?? safePage,
          juzNumber: ayah.juz ?? 1,
          arabic: ayah.text,
          translation: trAyahs[idx]?.text ?? '',
          audioUrl: buildAlafasyAyahUrl(surahNumber, ayah.numberInSurah),
        }
      })
      const result: MushafPageData = { pageNumber: safePage, editionId, verses, isFallback: false }
      pageCache.set(cacheKey, result)
      return result
    }
  } catch {
    // Fall back to embedded excerpts if network is offline
  }

  const primarySurah = getPrimarySurahForPage(safePage)
  const offlineSurah = FALLBACK_SURAHS[primarySurah.number]
  if (offlineSurah && safePage === primarySurah.startPage) {
    const verses: MushafPageVerse[] = offlineSurah.ayahs.map((ayah) => ({
      verseKey: `${primarySurah.number}:${ayah.numberInSurah}`,
      surahNumber: primarySurah.number,
      surahEnglishName: primarySurah.englishName,
      ayahNumber: ayah.numberInSurah,
      pageNumber: safePage,
      juzNumber: 1,
      arabic: ayah.arabic,
      translation: ayah.translation ?? '',
      audioUrl: buildAlafasyAyahUrl(primarySurah.number, ayah.numberInSurah),
    }))
    return { pageNumber: safePage, editionId, verses, isFallback: true }
  }

  return { pageNumber: safePage, editionId, verses: [], isFallback: true }
}

export async function searchMushaf(
  rawQuery: string,
  editionId = 'en.sahih',
): Promise<MushafSearchResult[]> {
  const q = rawQuery.trim()
  if (!q) return []

  const results: MushafSearchResult[] = []

  // 1. Direct page number match ("255", "p.255", "page 42")
  const pageMatch = q.match(/^(?:p(?:age)?\.?\s*)?(\d{1,3})$/i)
  if (pageMatch) {
    const num = Number(pageMatch[1])
    if (num >= 1 && num <= TOTAL_MUSHAF_PAGES) {
      const surah = getPrimarySurahForPage(num)
      results.push({
        id: `page-${num}`,
        surahNumber: surah.number,
        surahName: surah.englishName,
        pageNumber: num,
        snippet: `Open Madinah Mushaf Page ${num} (${surah.englishName})`,
        kind: 'page',
      })
    }
  }

  // 2. Direct Surah:Ayah reference ("2:255", "73:4")
  const refMatch = q.match(/^(\d{1,3})\s*[:\-/]\s*(\d{1,3})$/)
  if (refMatch) {
    const sNum = Number(refMatch[1])
    const aNum = Number(refMatch[2])
    if (sNum >= 1 && sNum <= 114 && aNum >= 1) {
      try {
        const transId = TRANSLATION_ID_MAP[editionId] ?? 20
        const data = await fetchJsonWithTimeout<{ verse?: QuranComVerseRaw }>(
          `${QURAN_COM_BASE}/verses/by_key/${sNum}:${aNum}?translations=${transId}&fields=text_uthmani,page_number,chapter_id,verse_key`,
          8000,
        )
        const v = data.verse
        if (v?.page_number) {
          const meta = getSurahByNumber(sNum)
          results.push({
            id: `ref-${sNum}-${aNum}`,
            surahNumber: sNum,
            surahName: meta.englishName,
            ayahNumber: aNum,
            pageNumber: v.page_number,
            snippet:
              stripHtmlNotes(v.translations?.[0]?.text ?? '') ||
              v.text_uthmani ||
              `${meta.englishName} ${sNum}:${aNum}`,
            kind: 'verse',
          })
          return results
        }
      } catch {
        try {
          const aqRef = await fetchJsonWithTimeout<{
            data?: Array<{
              text?: string
              page?: number
              surah?: { englishName?: string }
            }>
          }>(`${ALQURAN_BASE}/ayah/${sNum}:${aNum}/editions/quran-uthmani,${editionId}`, 8000)
          const [arEntry, trEntry] = aqRef.data ?? []
          if (arEntry?.page) {
            const meta = getSurahByNumber(sNum)
            results.push({
              id: `aq-ref-${sNum}-${aNum}`,
              surahNumber: sNum,
              surahName: arEntry.surah?.englishName ?? meta.englishName,
              ayahNumber: aNum,
              pageNumber: arEntry.page,
              snippet: trEntry?.text || arEntry.text || `${meta.englishName} ${sNum}:${aNum}`,
              kind: 'verse',
            })
            return results
          }
        } catch {
          // Fall back to Surah start page below if both APIs fail
        }
        const meta = getSurahByNumber(sNum)
        results.push({
          id: `surah-fallback-${sNum}`,
          surahNumber: sNum,
          surahName: meta.englishName,
          pageNumber: meta.startPage,
          snippet: `${meta.englishName} starts on Page ${meta.startPage}`,
          kind: 'surah',
        })
        return results
      }
    }
  }

  // 3. Fuzzy alias match for famous verses (e.g. "ayatul kursi", "kusi", "throne verse")
  const normQ = normalizeSearchText(q)
  if (normQ.length >= 3) {
    const aliasMatches = WELL_KNOWN_VERSE_ALIASES
      .map((entry) => ({ entry, score: fuzzyMatchScore(q, entry.phrases) }))
      .filter((m) => m.score >= 52)
      .sort((a, b) => b.score - a.score)

    for (const { entry } of aliasMatches.slice(0, 2)) {
      const meta = getSurahByNumber(entry.surahNumber)
      let pageNum = meta.startPage
      let snippet = `${entry.label} · ${meta.englishName} ${entry.surahNumber}:${entry.ayahNumber}`
      try {
        const transId = TRANSLATION_ID_MAP[editionId] ?? 20
        const data = await fetchJsonWithTimeout<{ verse?: QuranComVerseRaw }>(
          `${QURAN_COM_BASE}/verses/by_key/${entry.surahNumber}:${entry.ayahNumber}?translations=${transId}&fields=page_number,verse_key`,
          6000,
        )
        if (data.verse?.page_number) pageNum = data.verse.page_number
        const tr = stripHtmlNotes(data.verse?.translations?.[0]?.text ?? '')
        if (tr) snippet = `${entry.label} — ${tr}`
      } catch {
        // Keep friendly label snippet offline
      }
      results.push({
        id: `alias-${entry.surahNumber}-${entry.ayahNumber}`,
        surahNumber: entry.surahNumber,
        surahName: meta.englishName,
        ayahNumber: entry.ayahNumber,
        pageNumber: pageNum,
        snippet,
        kind: 'verse',
      })
    }
  }

  // 4. Fuzzy & approximate Surah name matching (transliterations, typos, meanings, Arabic)
  const lower = q.toLowerCase()
  const rankedSurahs = MUSHAF_SURAHS.map((s) => {
    if (String(s.number) === lower) return { s, score: 100 }
    if (s.arabicName.includes(q)) return { s, score: 96 }
    const score = fuzzyMatchScore(q, [
      s.englishName,
      s.englishNameTranslation,
      s.arabicName,
      `surah ${s.number}`,
    ])
    return { s, score }
  })
    .filter((entry) => entry.score >= 46)
    .sort((a, b) => b.score - a.score || a.s.number - b.s.number)
    .slice(0, 5)

  for (const { s } of rankedSurahs) {
    results.push({
      id: `surah-${s.number}`,
      surahNumber: s.number,
      surahName: s.englishName,
      pageNumber: s.startPage,
      snippet: `Surah ${s.number} · ${s.arabicName} — ${s.englishNameTranslation} (Page ${s.startPage})`,
      kind: 'surah',
    })
  }

  // 5. Full-text verse search on Quran.com (with fallback retry using corrected meaning/word if 0 hits)
  if (q.length >= 2) {
    const fetchVerseHits = async (term: string) => {
      const searchRes = await fetchJsonWithTimeout<{
        search?: {
          results?: Array<{
            verse_key: string
            text?: string
            translations?: Array<{ text?: string; resource_id?: number }>
          }>
        }
      }>(`${QURAN_COM_BASE}/search?q=${encodeURIComponent(term)}&size=8&page=1`, 9000)
      return searchRes.search?.results ?? []
    }

    try {
      let hits = await fetchVerseHits(q)
      if (hits.length === 0) {
        const fallbackCandidates: string[] = []
        const collapsed = q.toLowerCase().replace(/(.)\1+/g, '$1')
        if (collapsed !== q.toLowerCase() && collapsed.length >= 3) {
          fallbackCandidates.push(collapsed)
        }
        if (rankedSurahs[0] && rankedSurahs[0].score >= 52) {
          fallbackCandidates.push(rankedSurahs[0].s.englishNameTranslation)
        }
        for (const candidate of fallbackCandidates) {
          const retryHits = await fetchVerseHits(candidate)
          if (retryHits.length > 0) {
            hits = retryHits
            break
          }
        }
      }

      const preferredId = TRANSLATION_ID_MAP[editionId] ?? 20
      const seenKeys = new Set(results.map((r) => (r.ayahNumber ? `${r.surahNumber}:${r.ayahNumber}` : '')))
      const resolved = await Promise.all(
        hits
          .filter((item) => !seenKeys.has(item.verse_key))
          .slice(0, 6)
          .map(async (item) => {
            const [chapStr, ayahStr] = item.verse_key.split(':')
            const sNum = Number(chapStr) || 1
            const aNum = Number(ayahStr) || 1
            const meta = getSurahByNumber(sNum)
            let pageNum = meta.startPage
            try {
              const vRes = await fetchJsonWithTimeout<{ verse?: { page_number?: number } }>(
                `${QURAN_COM_BASE}/verses/by_key/${item.verse_key}?fields=page_number`,
                5000,
              )
              if (vRes.verse?.page_number) pageNum = vRes.verse.page_number
            } catch {
              // Keep surah startPage if individual lookup fails
            }
            const transHit =
              item.translations?.find((t) => t.resource_id === preferredId) ?? item.translations?.[0]
            return {
              id: `hit-${item.verse_key}`,
              surahNumber: sNum,
              surahName: meta.englishName,
              ayahNumber: aNum,
              pageNumber: pageNum,
              snippet: stripHtmlNotes(transHit?.text ?? item.text ?? item.verse_key),
              kind: 'verse' as const,
            }
          }),
      )
      results.push(...resolved)
    } catch {
      // Keep local matches if offline search fails
    }
  }

  return results
}
