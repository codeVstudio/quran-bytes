export type ProphetCategory = 'quran' | 'hadith' | 'debated' | 'not-prophet'
export type ProphetEra = 'pre-flood' | 'after-flood' | 'bani-israel' | 'final'

export interface QuranVerse {
  ref: string
  arabic: string
  translation: string
}

export interface Prophet {
  id: number
  slug: string
  name: string
  arabic: string
  honorific?: string
  category: ProphetCategory
  era: ProphetEra
  featured: boolean
  featuredOrder?: number
  featuredTagline?: string
  people?: string
  quranMentions?: number
  summary: string
  lifeStory: string
  keyEvents: string[]
  lessons: string[]
  quranVerses: QuranVerse[]
  sources: string[]
  note?: string
}
