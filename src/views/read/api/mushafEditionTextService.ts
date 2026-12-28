import { clampMushafPage, getSurahByNumber } from '../mushafCatalog'
import type { MushafTypesetVariant } from '../mushafEditions'

export interface TypesetAyah {
  key: string
  surahNumber: number
  surahArabicName: string
  surahEnglishName: string
  ayahNumber: number
  text: string
}

export interface TypesetSurahBlock {
  surahNumber: number
  surahArabicName: string
  surahEnglishName: string
  showHeader: boolean
  showBismillah: boolean
  ayahs: TypesetAyah[]
}

export interface TypesetPageData {
  pageNumber: number
  blocks: TypesetSurahBlock[]
  totalChars: number
}

interface KfgqpcRawRow {
  id: number
  jozz: number
  page: string | number
  sura_no: number
  sura_name_en: string
  sura_name_ar: string
  aya_no: number
  aya_text: string
}

interface HafsMapRow {
  sora: number
  aya_no: number
  page: number
}

interface EditionDatasetConfig {
  dataUrl: string
  fontFamily: string
  showBismillahForSurah1: boolean
}

const KFGQPC_BASE = 'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main'
const INDOPAK_TEXT_URL = 'https://cdn.jsdelivr.net/gh/quran8vs/IndoPak@main/data/db_font1.json'
const HAFS_PAGE_MAP_URL = `${KFGQPC_BASE}/hafs/data/hafsData_v18.json`

export const TYPESET_EDITION_CONFIG: Record<MushafTypesetVariant, EditionDatasetConfig> = {
  indopak: {
    dataUrl: INDOPAK_TEXT_URL,
    fontFamily: 'QuranBytesIndoPak',
    showBismillahForSurah1: false,
  },
  warsh: {
    dataUrl: `${KFGQPC_BASE}/warsh/data/warshData_v10.json`,
    fontFamily: 'QuranBytesWarsh',
    showBismillahForSurah1: true,
  },
  qaloon: {
    dataUrl: `${KFGQPC_BASE}/qaloon/data/QaloonData_v10.json`,
    fontFamily: 'QuranBytesQalun',
    showBismillahForSurah1: true,
  },
  doori: {
    dataUrl: `${KFGQPC_BASE}/doori/data/DooriData_v09.json`,
    fontFamily: 'QuranBytesDoori',
    showBismillahForSurah1: true,
  },
  shouba: {
    dataUrl: `${KFGQPC_BASE}/shouba/data/ShoubaData08.json`,
    fontFamily: 'QuranBytesShouba',
    showBismillahForSurah1: false,
  },
  soosi: {
    dataUrl: `${KFGQPC_BASE}/soosi/data/SoosiData09.json`,
    fontFamily: 'QuranBytesSusi',
    showBismillahForSurah1: true,
  },
}

const indexedPagesPromise = new Map<MushafTypesetVariant, Promise<Map<number, TypesetPageData>>>()

function groupIntoSurahBlocks(
  ayahs: TypesetAyah[],
  showBismillahForSurah1: boolean,
): TypesetSurahBlock[] {
  const blocks: TypesetSurahBlock[] = []
  for (const ayah of ayahs) {
    let block = blocks[blocks.length - 1]
    if (!block || block.surahNumber !== ayah.surahNumber) {
      const startsSurah = ayah.ayahNumber === 1
      const showBismillah =
        startsSurah &&
        ayah.surahNumber !== 9 &&
        (ayah.surahNumber !== 1 || showBismillahForSurah1)

      block = {
        surahNumber: ayah.surahNumber,
        surahArabicName: ayah.surahArabicName,
        surahEnglishName: ayah.surahEnglishName,
        showHeader: startsSurah,
        showBismillah,
        ayahs: [],
      }
      blocks.push(block)
    }
    block.ayahs.push(ayah)
  }
  return blocks
}

function getStartPageNumber(rawPage: string | number): number {
  const str = String(rawPage).trim()
  const first = str.includes('-') ? str.split('-')[0] : str
  const num = Number(first)
  return Number.isFinite(num) && num >= 1 ? clampMushafPage(num) : 1
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 22000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return (await res.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

function buildIndexedPagesFromRows(
  rowsByPage: Map<number, TypesetAyah[]>,
  showBismillahForSurah1: boolean,
): Map<number, TypesetPageData> {
  const result = new Map<number, TypesetPageData>()
  for (const [pageNumber, ayahs] of rowsByPage.entries()) {
    const totalChars = ayahs.reduce((sum, a) => sum + a.text.length, 0)
    result.set(pageNumber, {
      pageNumber,
      blocks: groupIntoSurahBlocks(ayahs, showBismillahForSurah1),
      totalChars,
    })
  }
  return result
}

function loadIndopakIndex(): Promise<Map<number, TypesetPageData>> {
  const existing = indexedPagesPromise.get('indopak')
  if (existing) return existing

  const promise = Promise.all([
    fetchJsonWithTimeout<Record<string, string>>(INDOPAK_TEXT_URL),
    fetchJsonWithTimeout<HafsMapRow[]>(HAFS_PAGE_MAP_URL),
  ])
    .then(([textMap, hafsRows]) => {
      const byPage = new Map<number, TypesetAyah[]>()
      for (const row of hafsRows) {
        const key = `${row.sora}:${row.aya_no}`
        const rawText = textMap[key]
        if (!rawText) continue
        const pageNum = clampMushafPage(row.page)
        const meta = getSurahByNumber(row.sora)
        const list = byPage.get(pageNum) ?? []
        list.push({
          key,
          surahNumber: row.sora,
          surahArabicName: meta.arabicName,
          surahEnglishName: meta.englishName,
          ayahNumber: row.aya_no,
          text: rawText.replace(/[ \t]{2,}/g, ' ').trim(),
        })
        byPage.set(pageNum, list)
      }
      return buildIndexedPagesFromRows(byPage, TYPESET_EDITION_CONFIG.indopak.showBismillahForSurah1)
    })
    .catch((err) => {
      indexedPagesPromise.delete('indopak')
      throw err
    })

  indexedPagesPromise.set('indopak', promise)
  return promise
}

function loadKfgqpcIndex(variant: Exclude<MushafTypesetVariant, 'indopak'>): Promise<Map<number, TypesetPageData>> {
  const existing = indexedPagesPromise.get(variant)
  if (existing) return existing

  const config = TYPESET_EDITION_CONFIG[variant]
  const promise = fetchJsonWithTimeout<KfgqpcRawRow[]>(config.dataUrl)
    .then((rows) => {
      const byPage = new Map<number, TypesetAyah[]>()
      for (const row of rows) {
        const pageNum = getStartPageNumber(row.page)
        const meta = getSurahByNumber(row.sura_no)
        const list = byPage.get(pageNum) ?? []
        list.push({
          key: `${row.sura_no}:${row.aya_no}`,
          surahNumber: row.sura_no,
          surahArabicName: row.sura_name_ar || meta.arabicName,
          surahEnglishName: row.sura_name_en || meta.englishName,
          ayahNumber: row.aya_no,
          text: row.aya_text.replace(/[ \t]{2,}/g, ' ').trim(),
        })
        byPage.set(pageNum, list)
      }
      return buildIndexedPagesFromRows(byPage, config.showBismillahForSurah1)
    })
    .catch((err) => {
      indexedPagesPromise.delete(variant)
      throw err
    })

  indexedPagesPromise.set(variant, promise)
  return promise
}

export async function fetchTypesetMushafPage(
  variant: MushafTypesetVariant,
  pageNumber: number,
): Promise<TypesetPageData> {
  const safePage = clampMushafPage(pageNumber)
  const index =
    variant === 'indopak' ? await loadIndopakIndex() : await loadKfgqpcIndex(variant)
  return (
    index.get(safePage) ?? {
      pageNumber: safePage,
      blocks: [],
      totalChars: 0,
    }
  )
}

export async function fetchTypesetSurahVerses(
  variant: MushafTypesetVariant,
  surahNumber: number,
): Promise<Array<{ key: string; text: string }>> {
  const index =
    variant === 'indopak' ? await loadIndopakIndex() : await loadKfgqpcIndex(variant)
  const collected: Array<{ key: string; text: string; ayahNumber: number }> = []
  for (const pageData of index.values()) {
    for (const block of pageData.blocks) {
      if (block.surahNumber !== surahNumber) continue
      for (const ayah of block.ayahs) {
        collected.push({ key: ayah.key, text: ayah.text, ayahNumber: ayah.ayahNumber })
      }
    }
  }
  collected.sort((a, b) => a.ayahNumber - b.ayahNumber)
  return collected.map(({ key, text }) => ({ key, text }))
}

export function warmTypesetEdition(variant: MushafTypesetVariant): void {
  const loader = variant === 'indopak' ? loadIndopakIndex : () => loadKfgqpcIndex(variant)
  void loader().catch(() => {
    /* Errors are handled when rendering the page */
  })
}
