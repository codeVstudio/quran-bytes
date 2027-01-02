import { DUA_HADITH_CATALOG } from '@/data/duaHadithCatalog'
import { ZIKR_CATALOG } from '@/data/zikrCatalog'
import type { MemorizableItem, MemorizeKind } from './types'

function mapDuas(): MemorizableItem[] {
  return DUA_HADITH_CATALOG.filter((e) => e.category === 'dua').map((e) => ({
    id: e.id,
    kind: 'dua',
    title: e.title,
    arabic: e.arabic,
    transliteration: e.transliteration,
    translation: e.translation,
    category: e.topic,
    source: e.source,
    authenticity: e.authenticity,
    sourceUrl: e.sourceUrl,
    surahName: e.surahName,
    ayahNumber: e.ayahNumber,
    juzNumber: e.juzNumber,
  }))
}

function mapZikr(): MemorizableItem[] {
  return ZIKR_CATALOG.map((e) => ({
    id: e.id,
    kind: 'zikr',
    title: e.title,
    arabic: e.arabic,
    transliteration: e.transliteration,
    translation: e.translation,
    category: e.topic,
    source: e.source,
    authenticity: e.authenticity,
    recommendedCount: e.recommendedCount,
    sourceUrl: e.sourceUrl,
    note: e.note,
  }))
}

let cachedDuas: MemorizableItem[] | null = null
let cachedZikr: MemorizableItem[] | null = null

export function getMemorizableItems(kind: MemorizeKind): MemorizableItem[] {
  if (kind === 'dua') {
    if (!cachedDuas) cachedDuas = mapDuas()
    return cachedDuas
  }
  if (!cachedZikr) cachedZikr = mapZikr()
  return cachedZikr
}

export function getMemorizableById(kind: MemorizeKind, id: string): MemorizableItem | undefined {
  return getMemorizableItems(kind).find((item) => item.id === id)
}

export function getCategoriesForKind(kind: MemorizeKind): string[] {
  const items = getMemorizableItems(kind)
  const set = new Set<string>()
  for (const item of items) set.add(item.category)
  return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
}

/** Deterministic YYYY-MM-DD local date key. */
export function getTodayKey(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function hashDateSeed(dateKey: string, salt: string): number {
  const s = `${dateKey}:${salt}`
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function getItemOfTheDay(kind: MemorizeKind, dateKey = getTodayKey()): MemorizableItem | null {
  const items = getMemorizableItems(kind)
  if (!items.length) return null
  const idx = hashDateSeed(dateKey, kind) % items.length
  return items[idx]
}
