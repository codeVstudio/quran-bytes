export type MemorizeKind = 'dua' | 'zikr'

export type MemorizationMethod =
  | 'hide-reveal'
  | 'word-order'
  | 'step-chunk'
  | 'first-letter'
  | 'meaning-match'

export type ReviewRating = 'again' | 'good' | 'easy'

export type ReviewStatus = 'not-started' | 'learning' | 'due' | 'scheduled' | 'memorized'

export interface MemorizableItem {
  id: string
  kind: MemorizeKind
  title: string
  arabic: string
  transliteration: string
  translation: string
  category: string
  source: string
  authenticity?: string
  recommendedCount?: number
  sourceUrl?: string
  note?: string
  surahName?: string
  ayahNumber?: string
  juzNumber?: number
}

export interface ItemProgress {
  id: string
  kind: MemorizeKind
  memorized: boolean
  inRevision: boolean
  intervalDays: number
  reviewCount: number
  lastRating?: ReviewRating
  lastReviewedAt?: string // ISO date string
  nextReviewAt?: string // ISO date string
  methodsCompleted: MemorizationMethod[]
}

export interface StreakState {
  currentStreak: number
  longestStreak: number
  lastActivityDate: string | null // YYYY-MM-DD (local)
  todayDate: string // YYYY-MM-DD (local)
  todayCompletedCount: number
}

export interface MemorizationStore {
  version: 1
  duas: Record<string, ItemProgress>
  zikr: Record<string, ItemProgress>
  streak: StreakState
  /** Reserved for future cloud sync adapter (Phase 2). */
  lastSyncedAt: string | null
}
