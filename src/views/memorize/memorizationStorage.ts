import { getTodayKey } from './memorizationData'
import type {
  ItemProgress,
  MemorizationMethod,
  MemorizationStore,
  MemorizeKind,
  ReviewRating,
  ReviewStatus,
} from './types'

const STORAGE_KEY = 'qb_memorization_v1'
export const DAILY_GOAL_COUNT = 3

function emptyStore(): MemorizationStore {
  return {
    version: 1,
    duas: {},
    zikr: {},
    streak: {
      currentStreak: 0,
      longestStreak: 0,
      lastActivityDate: null,
      todayDate: getTodayKey(),
      todayCompletedCount: 0,
    },
    lastSyncedAt: null,
  }
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() - 1)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function bucketKey(kind: MemorizeKind): 'duas' | 'zikr' {
  return kind === 'dua' ? 'duas' : 'zikr'
}

export function loadMemorizationStore(): MemorizationStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as Partial<MemorizationStore>
    if (parsed.version !== 1 || !parsed.duas || !parsed.zikr || !parsed.streak) {
      return emptyStore()
    }
    const today = getTodayKey()
    const streak = { ...parsed.streak }
    if (streak.todayDate !== today) {
      streak.todayDate = today
      streak.todayCompletedCount = 0
      const yesterday = getYesterdayKey(today)
      if (streak.lastActivityDate && streak.lastActivityDate !== yesterday && streak.lastActivityDate !== today) {
        streak.currentStreak = 0
      }
    }
    return {
      version: 1,
      duas: parsed.duas,
      zikr: parsed.zikr,
      streak,
      lastSyncedAt: parsed.lastSyncedAt ?? null,
    }
  } catch {
    return emptyStore()
  }
}

export function saveMemorizationStore(store: MemorizationStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Ignore storage quota / private mode failures safely.
  }
}

function getOrCreateProgress(store: MemorizationStore, kind: MemorizeKind, id: string): ItemProgress {
  const bucket = store[bucketKey(kind)]
  return (
    bucket[id] ?? {
      id,
      kind,
      memorized: false,
      inRevision: false,
      intervalDays: 0,
      reviewCount: 0,
      methodsCompleted: [],
    }
  )
}

function bumpStreakOnGenuineActivity(store: MemorizationStore): void {
  const today = getTodayKey()
  const yesterday = getYesterdayKey(today)
  const s = store.streak
  if (s.todayDate !== today) {
    s.todayDate = today
    s.todayCompletedCount = 0
  }
  s.todayCompletedCount += 1
  if (s.lastActivityDate === today) {
    return
  }
  if (s.lastActivityDate === yesterday) {
    s.currentStreak += 1
  } else {
    s.currentStreak = 1
  }
  s.lastActivityDate = today
  if (s.currentStreak > s.longestStreak) {
    s.longestStreak = s.currentStreak
  }
}

function computeNextInterval(prevDays: number, rating: ReviewRating): number {
  if (rating === 'again') return 0
  if (rating === 'good') {
    if (prevDays <= 0) return 1
    if (prevDays < 3) return 3
    if (prevDays < 7) return 7
    if (prevDays < 14) return 14
    return 30
  }
  // easy
  if (prevDays <= 0) return 4
  if (prevDays < 10) return 10
  if (prevDays < 21) return 21
  if (prevDays < 45) return 45
  return 90
}

export function getItemProgress(store: MemorizationStore, kind: MemorizeKind, id: string): ItemProgress | undefined {
  return store[bucketKey(kind)][id]
}

export function getReviewStatus(progress?: ItemProgress): ReviewStatus {
  if (!progress) return 'not-started'
  if (progress.nextReviewAt) {
    const dueTime = new Date(progress.nextReviewAt).getTime()
    if (!Number.isNaN(dueTime) && dueTime <= Date.now()) {
      return 'due'
    }
  }
  if (progress.memorized) return 'memorized'
  if (progress.inRevision && progress.nextReviewAt) return 'scheduled'
  if (progress.reviewCount > 0 || progress.methodsCompleted.length > 0 || progress.inRevision) {
    return 'learning'
  }
  return 'not-started'
}

export function recordMethodCompleted(kind: MemorizeKind, id: string, method: MemorizationMethod): MemorizationStore {
  const store = loadMemorizationStore()
  const p = getOrCreateProgress(store, kind, id)
  if (!p.methodsCompleted.includes(method)) {
    p.methodsCompleted = [...p.methodsCompleted, method]
  }
  p.lastReviewedAt = new Date().toISOString()
  store[bucketKey(kind)][id] = p
  bumpStreakOnGenuineActivity(store)
  saveMemorizationStore(store)
  return store
}

export function recordReviewRating(kind: MemorizeKind, id: string, rating: ReviewRating): MemorizationStore {
  const store = loadMemorizationStore()
  const p = getOrCreateProgress(store, kind, id)
  const nextDays = computeNextInterval(p.intervalDays, rating)
  const now = new Date()
  const next = new Date(now)
  next.setDate(next.getDate() + nextDays)

  p.lastRating = rating
  p.reviewCount += 1
  p.intervalDays = nextDays
  p.inRevision = true
  p.lastReviewedAt = now.toISOString()
  p.nextReviewAt = rating === 'again' ? now.toISOString() : next.toISOString()
  if (rating === 'easy' && p.reviewCount >= 2) {
    p.memorized = true
  }
  store[bucketKey(kind)][id] = p
  bumpStreakOnGenuineActivity(store)
  saveMemorizationStore(store)
  return store
}

export function toggleMemorized(kind: MemorizeKind, id: string): MemorizationStore {
  const store = loadMemorizationStore()
  const p = getOrCreateProgress(store, kind, id)
  p.memorized = !p.memorized
  if (p.memorized) {
    const now = new Date()
    p.lastReviewedAt = now.toISOString()
    if (!p.nextReviewAt) {
      const next = new Date(now)
      next.setDate(next.getDate() + 7)
      p.nextReviewAt = next.toISOString()
      p.intervalDays = 7
    }
  }
  store[bucketKey(kind)][id] = p
  saveMemorizationStore(store)
  return store
}

export function toggleInRevision(kind: MemorizeKind, id: string): MemorizationStore {
  const store = loadMemorizationStore()
  const p = getOrCreateProgress(store, kind, id)
  p.inRevision = !p.inRevision
  if (p.inRevision && !p.nextReviewAt) {
    p.nextReviewAt = new Date().toISOString()
  }
  store[bucketKey(kind)][id] = p
  saveMemorizationStore(store)
  return store
}

export function getDueItems(store: MemorizationStore): ItemProgress[] {
  const all = [...Object.values(store.duas), ...Object.values(store.zikr)]
  const now = Date.now()
  return all
    .filter((p) => p.inRevision && p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now)
    .sort((a, b) => new Date(a.nextReviewAt!).getTime() - new Date(b.nextReviewAt!).getTime())
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—'
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return '—'
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
