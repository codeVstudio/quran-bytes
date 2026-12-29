import type { MemorizableItem } from './types'

const HAS_ARABIC_LETTER = /[\u0621-\u064A\u0671]/

/** Split Arabic text into clean displayable words without altering spelling or diacritics. */
export function splitArabicWords(arabic: string): string[] {
  return (arabic || '')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && HAS_ARABIC_LETTER.test(w))
}

/** Deterministic Fisher-Yates shuffle with a seed so UI doesn't jump between renders. */
export function shuffleArray<T>(items: T[], seed = Date.now()): T[] {
  const arr = [...items]
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647
    const j = s % (i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Split Arabic text into meaningful chunks on word boundaries (never cuts inside a word). */
export function buildArabicChunks(arabic: string, wordsPerChunk = 3): string[] {
  const clauseParts = (arabic || '')
    .split(/[،·۝۞]/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (clauseParts.length >= 2 && clauseParts.every((p) => splitArabicWords(p).length <= 8)) {
    return clauseParts
  }

  const words = splitArabicWords(arabic)
  if (words.length <= wordsPerChunk) {
    return [words.join(' ')].filter(Boolean)
  }

  const chunks: string[] = []
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(' '))
  }
  return chunks
}

/** Extract the first visible Arabic letter of each word (keeps word order intact). */
export function getFirstLetterCues(arabic: string): string[] {
  const words = splitArabicWords(arabic)
  return words.map((word) => {
    const match = word.match(/[\u0621-\u064A\u0671]/)
    return match ? `${match[0]}…` : word[0] || ''
  })
}

export interface MeaningPair {
  id: string
  arabic: string
  meaning: string
}

function truncateMeaning(text: string, maxLen = 110): string {
  const cleaned = text.replace(/^[“"]+|[”"]+$/g, '').trim()
  if (cleaned.length <= maxLen) return cleaned
  return `${cleaned.slice(0, maxLen).replace(/\s+\S*$/, '')}…`
}

/**
 * Build a 4-pair Arabic <-> English matching activity using the selected item
 * plus 3 distinct items from the same category (or overall catalog if fewer).
 */
export function buildMeaningPairs(target: MemorizableItem, pool: MemorizableItem[]): MeaningPair[] {
  const othersSameCat = pool.filter(
    (item) => item.id !== target.id && item.category === target.category && item.arabic !== target.arabic,
  )
  const othersFallback = pool.filter(
    (item) => item.id !== target.id && item.arabic !== target.arabic,
  )
  const sourcePool = othersSameCat.length >= 3 ? othersSameCat : othersFallback
  const chosen: MemorizableItem[] = [target]
  const seenArabic = new Set<string>([target.arabic])

  for (const candidate of shuffleArray(sourcePool, target.id.length * 997 + pool.length)) {
    if (chosen.length >= 4) break
    if (seenArabic.has(candidate.arabic)) continue
    seenArabic.add(candidate.arabic)
    chosen.push(candidate)
  }

  return chosen.map((item) => ({
    id: item.id,
    arabic: item.arabic.length > 90 ? buildArabicChunks(item.arabic, 6)[0] + '…' : item.arabic,
    meaning: truncateMeaning(item.translation),
  }))
}
