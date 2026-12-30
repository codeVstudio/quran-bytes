import type {
  DailyActivitySummary,
  DateFilterPreset,
  PeriodStats,
  ReadingContentType,
  ReadingSession,
  ReadingSessionStatus,
  ReadingTrackerSummary,
} from '@/types/readingTracker'

/** Convert any UTC ISO string to a local calendar key: YYYY-MM-DD */
export function toLocalDateKey(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Parse YYYY-MM-DD into a local midnight Date safely across DST/month/year boundaries */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d, 0, 0, 0, 0)
}

/** Shift a local calendar key by deltaDays without UTC drift */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey)
  d.setDate(d.getDate() + deltaDays)
  return toLocalDateKey(d)
}

export function formatLocalTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function formatLocalDateHeading(dateKey: string): string {
  const d = parseLocalDateKey(dateKey)
  return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0))
  if (safe < 60) return `${safe} sec`
  const mins = Math.floor(safe / 60)
  const rem = safe % 60
  if (mins < 60) {
    return rem > 0 ? `${mins} min ${rem}s` : `${mins} min`
  }
  const hrs = Math.floor(mins / 60)
  const remM = mins % 60
  return remM > 0 ? `${hrs} hr ${remM} min` : `${hrs} hr`
}

/** Compute longest consecutive streak across a sorted list of unique YYYY-MM-DD date keys */
export function computeLongestStreakFromKeys(sortedKeys: string[]): number {
  if (sortedKeys.length === 0) return 0
  let longest = 1
  let run = 1
  for (let i = 1; i < sortedKeys.length; i++) {
    if (shiftDateKey(sortedKeys[i - 1], 1) === sortedKeys[i]) {
      run += 1
      if (run > longest) longest = run
    } else if (sortedKeys[i - 1] !== sortedKeys[i]) {
      run = 1
    }
  }
  return longest
}

/** Build a map of local YYYY-MM-DD -> DailyActivitySummary from completed sessions only */
export function buildDailyActivityMap(sessions: ReadingSession[]): Map<string, DailyActivitySummary> {
  const map = new Map<string, DailyActivitySummary>()

  for (const s of sessions) {
    if (s.status !== 'completed' || !s.completed_at) continue
    const key = toLocalDateKey(s.completed_at)
    const prev = map.get(key) ?? {
      dateKey: key,
      duasCompleted: 0,
      zikrCompleted: 0,
      totalCompleted: 0,
      isActive: false,
      sessions: [],
    }
    const isDua = s.content_type === 'dua'
    prev.duasCompleted += isDua ? 1 : 0
    prev.zikrCompleted += isDua ? 0 : 1
    prev.totalCompleted += 1
    prev.isActive = true
    prev.sessions.push(s)
    map.set(key, prev)
  }

  for (const entry of map.values()) {
    entry.sessions.sort(
      (a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime(),
    )
  }

  return map
}

function computePeriodStats(
  completedSessions: ReadingSession[],
  predicate: (dateKey: string) => boolean,
): PeriodStats {
  let duas = 0
  let zikr = 0
  const activeSet = new Set<string>()

  for (const s of completedSessions) {
    if (!s.completed_at) continue
    const key = toLocalDateKey(s.completed_at)
    if (!predicate(key)) continue
    if (s.content_type === 'dua') duas += 1
    else zikr += 1
    activeSet.add(key)
  }

  const sortedActive = Array.from(activeSet).sort()
  return {
    duasCompleted: duas,
    zikrCompleted: zikr,
    totalCompleted: duas + zikr,
    activeDays: sortedActive.length,
    longestStreakInPeriod: computeLongestStreakFromKeys(sortedActive),
  }
}

export function computeMonthlyStats(
  sessions: ReadingSession[],
  year: number,
  monthIndex: number,
): PeriodStats {
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`
  const completed = sessions.filter((s) => s.status === 'completed' && s.completed_at)
  return computePeriodStats(completed, (key) => key.startsWith(prefix))
}

export function computeYearlyStats(sessions: ReadingSession[], year: number): PeriodStats {
  const prefix = `${year}-`
  const completed = sessions.filter((s) => s.status === 'completed' && s.completed_at)
  return computePeriodStats(completed, (key) => key.startsWith(prefix))
}

export function computeTrackerSummary(
  sessions: ReadingSession[],
  now: Date = new Date(),
): ReadingTrackerSummary {
  const completed = sessions.filter((s) => s.status === 'completed' && s.completed_at)
  const dailyMap = buildDailyActivityMap(completed)
  const activeDateKeys = Array.from(dailyMap.keys()).sort()

  const totalDuasCompleted = completed.filter((s) => s.content_type === 'dua').length
  const totalZikrCompleted = completed.filter((s) => s.content_type === 'zikr').length
  const totalSessions = completed.length
  const totalActiveDays = activeDateKeys.length
  const longestStreak = computeLongestStreakFromKeys(activeDateKeys)

  // Current streak: must include today OR yesterday (missing an entire calendar day breaks it)
  const todayKey = toLocalDateKey(now)
  const yesterdayKey = shiftDateKey(todayKey, -1)
  let currentStreak = 0
  let cursor: string | null = dailyMap.has(todayKey)
    ? todayKey
    : dailyMap.has(yesterdayKey)
      ? yesterdayKey
      : null

  while (cursor && dailyMap.has(cursor)) {
    currentStreak += 1
    cursor = shiftDateKey(cursor, -1)
  }

  // Current week (Monday -> Sunday)
  const dow = (now.getDay() + 6) % 7 // Mon=0 ... Sun=6
  const weekStart = shiftDateKey(todayKey, -dow)
  const shortLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const weeklyDays = shortLabels.map((shortLabel, idx) => {
    const dateKey = shiftDateKey(weekStart, idx)
    const dayDate = parseLocalDateKey(dateKey)
    const dayStats = dailyMap.get(dateKey)
    return {
      dateKey,
      shortLabel,
      dayNumber: dayDate.getDate(),
      isToday: dateKey === todayKey,
      isActive: Boolean(dayStats?.isActive),
      totalCompleted: dayStats?.totalCompleted ?? 0,
    }
  })

  const thisYear = now.getFullYear()
  const thisMonth = now.getMonth()
  const monthPrefix = `${thisYear}-${String(thisMonth + 1).padStart(2, '0')}-`
  const yearPrefix = `${thisYear}-`

  return {
    currentStreak,
    longestStreak,
    totalDuasCompleted,
    totalZikrCompleted,
    totalSessions,
    totalActiveDays,
    today: computePeriodStats(completed, (k) => k === todayKey),
    month: computePeriodStats(completed, (k) => k.startsWith(monthPrefix)),
    year: computePeriodStats(completed, (k) => k.startsWith(yearPrefix)),
    streak: {
      currentStreak,
      longestStreak,
      totalActiveDays,
      activeDateKeys,
      weeklyDays,
    },
  }
}

export function getActivityIntensityLevel(total: number): 0 | 1 | 2 | 3 {
  if (total <= 0) return 0
  if (total <= 3) return 1
  if (total <= 10) return 2
  return 3
}

export interface HistoryFilterOptions {
  search: string
  contentType: 'all' | ReadingContentType
  status: 'all' | ReadingSessionStatus
  datePreset: DateFilterPreset
  customStart?: string
  customEnd?: string
}

export function filterReadingSessions(
  sessions: ReadingSession[],
  opts: HistoryFilterOptions,
  now: Date = new Date(),
): ReadingSession[] {
  const q = opts.search.trim().toLowerCase()
  const todayKey = toLocalDateKey(now)
  const yesterdayKey = shiftDateKey(todayKey, -1)
  const last7Start = shiftDateKey(todayKey, -6)
  const thisMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonthPrefix = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}-`
  const thisYearPrefix = `${now.getFullYear()}-`

  return sessions
    .filter((s) => {
      if (opts.contentType !== 'all' && s.content_type !== opts.contentType) return false
      if (opts.status !== 'all' && s.status !== opts.status) return false

      const refIso = s.completed_at || s.started_at
      const key = toLocalDateKey(refIso)

      switch (opts.datePreset) {
        case 'today':
          if (key !== todayKey) return false
          break
        case 'yesterday':
          if (key !== yesterdayKey) return false
          break
        case 'last7':
          if (key < last7Start || key > todayKey) return false
          break
        case 'thisMonth':
          if (!key.startsWith(thisMonthPrefix)) return false
          break
        case 'prevMonth':
          if (!key.startsWith(prevMonthPrefix)) return false
          break
        case 'thisYear':
          if (!key.startsWith(thisYearPrefix)) return false
          break
        case 'custom':
          if (opts.customStart && key < opts.customStart) return false
          if (opts.customEnd && key > opts.customEnd) return false
          break
        default:
          break
      }

      if (q) {
        return (
          s.content_title.toLowerCase().includes(q) ||
          s.content_id.toLowerCase().includes(q) ||
          s.content_category.toLowerCase().includes(q)
        )
      }
      return true
    })
    .sort((a, b) => {
      const ta = new Date(a.completed_at || a.started_at).getTime()
      const tb = new Date(b.completed_at || b.started_at).getTime()
      return tb - ta
    })
}

export interface GroupedHistoryYear {
  year: string
  months: Array<{
    monthKey: string // YYYY-MM
    monthLabel: string
    dates: Array<{
      dateKey: string
      dateLabel: string
      sessions: ReadingSession[]
    }>
  }>
}

/** Group sessions chronologically: YEAR -> MONTH -> DATE -> RECORDS (newest first) */
export function groupSessionsChronologically(sessions: ReadingSession[]): GroupedHistoryYear[] {
  const yearMap = new Map<string, Map<string, Map<string, ReadingSession[]>>>()

  for (const s of sessions) {
    const key = toLocalDateKey(s.completed_at || s.started_at)
    const year = key.slice(0, 4)
    const monthKey = key.slice(0, 7)

    if (!yearMap.has(year)) yearMap.set(year, new Map())
    const monthMap = yearMap.get(year)!
    if (!monthMap.has(monthKey)) monthMap.set(monthKey, new Map())
    const dateMap = monthMap.get(monthKey)!
    if (!dateMap.has(key)) dateMap.set(key, [])
    dateMap.get(key)!.push(s)
  }

  return Array.from(yearMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, monthMap]) => ({
      year,
      months: Array.from(monthMap.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([monthKey, dateMap]) => {
          const [y, m] = monthKey.split('-').map(Number)
          const monthLabel = new Date(y, m - 1, 1).toLocaleDateString([], {
            month: 'long',
            year: 'numeric',
          })
          return {
            monthKey,
            monthLabel,
            dates: Array.from(dateMap.entries())
              .sort((a, b) => b[0].localeCompare(a[0]))
              .map(([dateKey, items]) => ({
                dateKey,
                dateLabel: formatLocalDateHeading(dateKey),
                sessions: [...items].sort(
                  (a, b) =>
                    new Date(b.completed_at || b.started_at).getTime() -
                    new Date(a.completed_at || a.started_at).getTime(),
                ),
              })),
          }
        }),
    }))
}
