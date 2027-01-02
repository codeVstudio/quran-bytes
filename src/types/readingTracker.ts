export type ReadingContentType = 'dua' | 'zikr'
export type ReadingSessionStatus = 'in_progress' | 'completed' | 'abandoned'

export interface ReadingSession {
  id: string
  user_id: string
  content_id: string
  content_title: string
  content_category: string
  content_type: ReadingContentType
  started_at: string // ISO UTC timestamp
  completed_at: string | null // ISO UTC timestamp
  duration_seconds: number
  status: ReadingSessionStatus
  created_at: string
  updated_at: string
}

export interface StartReadingSessionInput {
  content_id: string
  content_title: string
  content_category: string
  content_type: ReadingContentType
}

export interface DailyActivitySummary {
  dateKey: string // YYYY-MM-DD in local timezone
  duasCompleted: number
  zikrCompleted: number
  totalCompleted: number
  isActive: boolean
  sessions: ReadingSession[]
}

export interface StreakSummary {
  currentStreak: number
  longestStreak: number
  totalActiveDays: number
  activeDateKeys: string[] // sorted YYYY-MM-DD
  weeklyDays: Array<{
    dateKey: string
    shortLabel: string
    dayNumber: number
    isToday: boolean
    isActive: boolean
    totalCompleted: number
  }>
}

export interface PeriodStats {
  duasCompleted: number
  zikrCompleted: number
  totalCompleted: number
  activeDays: number
  longestStreakInPeriod: number
}

export interface ReadingTrackerSummary {
  currentStreak: number
  longestStreak: number
  totalDuasCompleted: number
  totalZikrCompleted: number
  totalSessions: number
  totalActiveDays: number
  today: PeriodStats
  month: PeriodStats
  year: PeriodStats
  streak: StreakSummary
}

export type DateFilterPreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'thisMonth'
  | 'prevMonth'
  | 'thisYear'
  | 'custom'
