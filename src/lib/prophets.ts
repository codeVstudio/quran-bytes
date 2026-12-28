import prophetsData from '@/data/prophets.json'
import type { Prophet, ProphetCategory, ProphetEra } from '@/types/prophet'

const ALL_PROPHETS: Prophet[] = prophetsData as Prophet[]

export const CATEGORY_INFO: Record<
  ProphetCategory,
  {
    key: ProphetCategory
    label: string
    title: string
    description: string
    badgeClass: string
    warningTitle?: string
    warningMessage?: string
  }
> = {
  quran: {
    key: 'quran',
    label: 'Quran',
    title: 'Prophets Named in the Quran',
    description:
      'The 25 prophets explicitly mentioned by name in the Holy Qur’an, from Adam (AS) to Muhammad ﷺ.',
    badgeClass: 'qb-badge qb-badge-quran',
  },
  hadith: {
    key: 'hadith',
    label: 'Hadith',
    title: 'Prophets from Hadith & Tafsir',
    description:
      'Additional figures remembered in authentic Hadith, Qur’anic allusions, and classical Tafsir works such as Ibn Kathir and al-Tabari.',
    badgeClass: 'qb-badge qb-badge-hadith',
    warningTitle: 'Not explicitly named in the Quran',
    warningMessage:
      'These figures are not mentioned by name in the Holy Qur’an. Some are confirmed in authentic Hadith (such as Yusha‘ ibn Nun), while others appear in classical Tafsir and historical works (Ibn Kathir, al-Tabari) with varying degrees of chain strength.',
  },
  debated: {
    key: 'debated',
    label: 'Debated',
    title: 'Prophethood Debated Among Scholars',
    description:
      'Honoured figures mentioned in the Qur’an or Hadith regarding whom classical scholars differed on whether they held prophethood.',
    badgeClass: 'qb-badge qb-badge-debated',
    warningTitle: 'Prophethood debated',
    warningMessage:
      'Classical Islamic scholars respectfully differed over whether these honoured figures were prophets or righteous servants/kings. We present the mainstream positions without asserting certainty where revelation is silent.',
  },
  'not-prophet': {
    key: 'not-prophet',
    label: 'Not Prophets',
    title: 'Not Prophets — Clarification',
    description:
      'Notable figures mentioned in the Qur’an or Tafsir who are sometimes mistaken for prophets, clarified here as not prophets.',
    badgeClass: 'qb-badge qb-badge-not-prophet',
    warningTitle: 'Not a prophet — Clarification',
    warningMessage:
      'The figures listed below are NOT prophets according to mainstream Islamic scholarship, though several are deeply honoured righteous servants, believers, or historical figures mentioned in the Qur’an.',
  },
}

export const ERA_INFO: Record<ProphetEra, { key: ProphetEra; label: string; shortLabel: string }> = {
  'pre-flood': { key: 'pre-flood', label: 'Pre-Flood', shortLabel: 'Pre-Flood' },
  'after-flood': { key: 'after-flood', label: 'After-Flood', shortLabel: 'After-Flood' },
  'bani-israel': { key: 'bani-israel', label: 'Bani Israel', shortLabel: 'Bani Israel' },
  final: { key: 'final', label: 'Final Prophet', shortLabel: 'Final' },
}

export const CATEGORY_ORDER: ProphetCategory[] = ['quran', 'hadith', 'debated', 'not-prophet']
export const ERA_ORDER: ProphetEra[] = ['pre-flood', 'after-flood', 'bani-israel', 'final']

export function getAllProphets(): Prophet[] {
  return ALL_PROPHETS
}

export function getProphetBySlug(slug: string): Prophet | undefined {
  return ALL_PROPHETS.find((p) => p.slug === slug)
}

export function getFeaturedProphets(): Prophet[] {
  return ALL_PROPHETS.filter((p) => p.featured)
    .slice()
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
}

export function getProphetsByCategory(category: ProphetCategory): Prophet[] {
  return ALL_PROPHETS.filter((p) => p.category === category)
}

export function getProphetsByEra(era: ProphetEra): Prophet[] {
  return ALL_PROPHETS.filter((p) => p.era === era)
}

export function searchProphets(query: string): Prophet[] {
  const q = query.trim().toLowerCase()
  if (!q) return ALL_PROPHETS
  return ALL_PROPHETS.filter((p) => {
    const haystack = [
      p.name,
      p.arabic,
      p.summary,
      p.slug,
      p.people ?? '',
      p.featuredTagline ?? '',
      p.note ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export function filterProphets(filters: {
  category?: ProphetCategory | 'all'
  era?: ProphetEra | 'all'
  search?: string
}): Prophet[] {
  const { category = 'all', era = 'all', search = '' } = filters
  const q = search.trim().toLowerCase()

  return ALL_PROPHETS.filter((p) => {
    if (category !== 'all' && p.category !== category) return false
    if (era !== 'all' && p.era !== era) return false
    if (!q) return true
    const haystack = [
      p.name,
      p.arabic,
      p.summary,
      p.slug,
      p.people ?? '',
      p.featuredTagline ?? '',
      p.note ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export function getAdjacentProphets(slug: string): {
  previous: Prophet | null
  next: Prophet | null
} {
  const idx = ALL_PROPHETS.findIndex((p) => p.slug === slug)
  if (idx === -1) return { previous: null, next: null }
  return {
    previous: idx > 0 ? ALL_PROPHETS[idx - 1] : null,
    next: idx < ALL_PROPHETS.length - 1 ? ALL_PROPHETS[idx + 1] : null,
  }
}

export function getRelatedProphets(prophet: Prophet, limit = 3): Prophet[] {
  return ALL_PROPHETS.filter((p) => p.era === prophet.era && p.slug !== prophet.slug).slice(0, limit)
}

export function formatProphetHeading(prophet: Prophet): string {
  if (prophet.slug === 'muhammad') return `Prophet ${prophet.name} ﷺ`
  if (prophet.category === 'not-prophet') return prophet.name
  if (prophet.category === 'debated') {
    return prophet.honorific === 'عليه السلام' ? `${prophet.name} (AS)` : prophet.name
  }
  return `Prophet ${prophet.name} (AS)`
}

export function formatProphetShortName(prophet: Prophet): string {
  if (prophet.slug === 'muhammad') return `${prophet.name} ﷺ`
  if (prophet.category === 'not-prophet') return prophet.name
  if (prophet.category === 'debated') {
    return prophet.honorific === 'عليه السلام' ? `${prophet.name} (AS)` : prophet.name
  }
  return `${prophet.name} (AS)`
}

export function isProphetCategory(value: string | undefined): value is ProphetCategory {
  return value === 'quran' || value === 'hadith' || value === 'debated' || value === 'not-prophet'
}

export function isProphetEra(value: string | undefined): value is ProphetEra {
  return value === 'pre-flood' || value === 'after-flood' || value === 'bani-israel' || value === 'final'
}

export function getCategoryCounts(): Record<ProphetCategory, number> {
  const counts: Record<ProphetCategory, number> = {
    quran: 0,
    hadith: 0,
    debated: 0,
    'not-prophet': 0,
  }
  for (const p of ALL_PROPHETS) {
    counts[p.category] += 1
  }
  return counts
}
