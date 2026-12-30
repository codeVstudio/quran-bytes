import { useMemo, useState } from 'react'
import type { DailyActivitySummary, ReadingSession } from '@/types/readingTracker'
import {
  computeMonthlyStats,
  formatDuration,
  formatLocalDateHeading,
  formatLocalTime,
  getActivityIntensityLevel,
  toLocalDateKey,
} from './trackerLogic'

interface ReadingActivityCalendarProps {
  sessions: ReadingSession[]
  dailyMap: Map<string, DailyActivitySummary>
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function ReadingActivityCalendar({ sessions, dailyMap }: ReadingActivityCalendarProps) {
  const today = useMemo(() => new Date(), [])
  const todayKey = toLocalDateKey(today)

  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  })

  const monthlyStats = useMemo(
    () => computeMonthlyStats(sessions, viewYear, viewMonth),
    [sessions, viewYear, viewMonth],
  )

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1)
    const offset = (firstDay.getDay() + 6) % 7 // Monday-first grid
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const list: Array<{ dateKey: string; day: number } | null> = []
    for (let i = 0; i < offset; i++) list.push(null)
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      list.push({ dateKey: key, day })
    }
    return list
  }, [viewYear, viewMonth])

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const goToday = () => {
    setViewYear(today.getFullYear())
    setViewMonth(today.getMonth())
    setSelectedDateKey(todayKey)
  }

  const selectedDay = dailyMap.get(selectedDateKey)

  return (
    <section className="tracker-panel" aria-label="Reading Activity Calendar">
      <div className="tracker-panel-head">
        <div>
          <h2 className="tracker-panel-title">Reading Activity Calendar</h2>
          <p className="tracker-stat-sub" style={{ margin: '4px 0 0' }}>
            {monthLabel}: <strong>{monthlyStats.duasCompleted}</strong> Duas ·{' '}
            <strong>{monthlyStats.zikrCompleted}</strong> Zikr ·{' '}
            <strong>{monthlyStats.activeDays}</strong> active day
            {monthlyStats.activeDays === 1 ? '' : 's'}
            {monthlyStats.longestStreakInPeriod > 0
              ? ` · Longest streak in month: ${monthlyStats.longestStreakInPeriod}d`
              : ''}
          </p>
        </div>

        <div className="tracker-nav-group">
          <button type="button" className="tracker-btn" onClick={() => setViewYear((y) => y - 1)}>
            « {viewYear - 1}
          </button>
          <button type="button" className="tracker-btn" onClick={goPrevMonth}>
            ← Prev
          </button>
          <button type="button" className="tracker-btn tracker-btn-primary" onClick={goToday}>
            Today
          </button>
          <button type="button" className="tracker-btn" onClick={goNextMonth}>
            Next →
          </button>
          <button type="button" className="tracker-btn" onClick={() => setViewYear((y) => y + 1)}>
            {viewYear + 1} »
          </button>
        </div>
      </div>

      <div className="tracker-calendar-layout">
        <div>
          <div className="tracker-weekdays">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="tracker-calendar-grid">
            {cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="tracker-day-cell is-empty" />
              }
              const summary = dailyMap.get(cell.dateKey)
              const total = summary?.totalCompleted ?? 0
              const lvl = getActivityIntensityLevel(total)
              const isSelected = cell.dateKey === selectedDateKey
              const isToday = cell.dateKey === todayKey
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={`tracker-day-cell lvl-${lvl} ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`${formatLocalDateHeading(cell.dateKey)}: ${total} completed readings`}
                >
                  <span className="tracker-day-num">{cell.day}</span>
                  {total > 0 && <span className="tracker-day-count">{total}</span>}
                </button>
              )
            })}
          </div>

          <div className="tracker-legend" aria-label="Activity intensity legend">
            <span>Intensity:</span>
            <span>
              <i className="tracker-legend-swatch" style={{ background: '#f5f1e6' }} />
              None
            </span>
            <span>
              <i className="tracker-legend-swatch" style={{ background: '#e2eee3' }} />
              Low (1–3)
            </span>
            <span>
              <i className="tracker-legend-swatch" style={{ background: '#b9d4bf' }} />
              Moderate (4–10)
            </span>
            <span>
              <i className="tracker-legend-swatch" style={{ background: '#1d513b' }} />
              High (11+)
            </span>
          </div>
        </div>

        {/* Selected Date Detail Panel */}
        <aside className="tracker-detail-card" aria-label="Selected date details">
          <p className="tracker-stat-label" style={{ margin: '0 0 4px' }}>
            Selected Date
          </p>
          <h3 className="tracker-period-title" style={{ marginBottom: 10 }}>
            {formatLocalDateHeading(selectedDateKey)}
          </h3>

          <div className="tracker-period-row">
            <span>Duas completed</span>
            <strong>{selectedDay?.duasCompleted ?? 0}</strong>
          </div>
          <div className="tracker-period-row">
            <span>Zikr completed</span>
            <strong>{selectedDay?.zikrCompleted ?? 0}</strong>
          </div>
          <div className="tracker-period-row">
            <span>Total completed readings</span>
            <strong>{selectedDay?.totalCompleted ?? 0}</strong>
          </div>
          <div className="tracker-period-row">
            <span>Reading activity</span>
            <strong>{selectedDay?.isActive ? 'Active' : 'No activity'}</strong>
          </div>
          <div className="tracker-period-row">
            <span>Streak day</span>
            <strong>{selectedDay?.isActive ? 'Yes' : 'No'}</strong>
          </div>

          {selectedDay && selectedDay.sessions.length > 0 ? (
            <ul className="tracker-detail-list">
              {selectedDay.sessions.map((s) => (
                <li key={s.id} className="tracker-detail-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{s.content_title}</strong>
                    <span className="tracker-status-pill is-completed">
                      {s.content_type === 'dua' ? 'Dua' : 'Zikr'}
                    </span>
                  </div>
                  <div className="tracker-stat-sub" style={{ marginTop: 4 }}>
                    Started: {formatLocalTime(s.started_at)} · Completed:{' '}
                    {formatLocalTime(s.completed_at)} · Duration: {formatDuration(s.duration_seconds)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tracker-stat-sub" style={{ marginTop: 12 }}>
              No completed readings recorded on this date.
            </p>
          )}
        </aside>
      </div>
    </section>
  )
}
