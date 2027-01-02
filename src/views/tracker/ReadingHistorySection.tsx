import { useMemo, useState } from 'react'
import type {
  DateFilterPreset,
  ReadingContentType,
  ReadingSession,
  ReadingSessionStatus,
} from '@/types/readingTracker'
import {
  filterReadingSessions,
  formatDuration,
  formatLocalTime,
  groupSessionsChronologically,
} from './trackerLogic'

interface ReadingHistorySectionProps {
  sessions: ReadingSession[]
  onResume?: (session: ReadingSession) => void
  onCompleteInProgress?: (session: ReadingSession) => void
  onAbandon?: (session: ReadingSession) => void
  onDelete?: (session: ReadingSession) => void
}

const DATE_PRESETS: Array<{ value: DateFilterPreset; label: string }> = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 Days' },
  { value: 'thisMonth', label: 'This Month' },
  { value: 'prevMonth', label: 'Previous Month' },
  { value: 'thisYear', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
]

export function ReadingHistorySection({
  sessions,
  onResume,
  onCompleteInProgress,
  onAbandon,
  onDelete,
}: ReadingHistorySectionProps) {
  const [activeTab, setActiveTab] = useState<'all' | ReadingContentType>('dua')
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingSessionStatus>('completed')
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({})
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({})

  const filtered = useMemo(
    () =>
      filterReadingSessions(sessions, {
        contentType: activeTab,
        status: statusFilter,
        datePreset,
        customStart,
        customEnd,
        search: searchQuery,
      }),
    [sessions, activeTab, statusFilter, datePreset, customStart, customEnd, searchQuery],
  )

  const grouped = useMemo(() => groupSessionsChronologically(filtered), [filtered])

  const toggleMonth = (key: string) =>
    setCollapsedMonths((prev) => ({ ...prev, [key]: !prev[key] }))

  const toggleDate = (key: string) =>
    setCollapsedDates((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <section className="tracker-card">
      <div className="tracker-section-head">
        <div>
          <span className="eyebrow-tag">CHRONOLOGICAL LOG</span>
          <h2 className="tracker-section-title">Complete Reading History</h2>
        </div>
        <span className="tracker-count-pill">
          {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* Main History Tabs */}
      <div
        className="pill-toggle-group"
        role="tablist"
        aria-label="Reading history type"
        style={{ marginBottom: 14, width: 'fit-content' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dua'}
          className={`pill-btn ${activeTab === 'dua' ? 'active' : ''}`}
          onClick={() => setActiveTab('dua')}
        >
          Dua History
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'zikr'}
          className={`pill-btn ${activeTab === 'zikr' ? 'active' : ''}`}
          onClick={() => setActiveTab('zikr')}
        >
          Zikr History
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`pill-btn ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Content
        </button>
      </div>

      {/* Search & Filters */}
      <div className="tracker-filter-grid">
        <div className="editorial-search" style={{ minWidth: 240 }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Dua or Zikr name..."
            aria-label="Search reading history"
          />
        </div>

        <div className="tracker-filter-row">
          <div className="pill-toggle-group" style={{ flexWrap: 'wrap' }}>
            {(['completed', 'in_progress', 'abandoned', 'all'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'completed'
                  ? 'Completed'
                  : st === 'in_progress'
                    ? 'In Progress'
                    : st === 'abandoned'
                      ? 'Abandoned'
                      : 'All Statuses'}
              </button>
            ))}
          </div>

          <select
            className="tracker-select"
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)}
            aria-label="Filter by date range"
          >
            {DATE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          {datePreset === 'custom' && (
            <div className="tracker-custom-dates">
              <input
                type="date"
                className="tracker-date-input"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Start date"
              />
              <span>to</span>
              <input
                type="date"
                className="tracker-date-input"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
              />
            </div>
          )}
        </div>
      </div>

      {/* Hierarchical History Tree: YEAR -> MONTH -> DATE -> RECORDS */}
      {grouped.length === 0 ? (
        <div className="tracker-empty-box">
          <p className="tracker-empty-title">No reading records match these filters.</p>
          <p className="tracker-empty-sub">
            Open any Dua or Zikr and press <strong>Mark as Completed ✓</strong> to build your
            history.
          </p>
        </div>
      ) : (
        <div className="tracker-history-tree">
          {grouped.map((yearGroup) => (
            <div key={yearGroup.year} className="tracker-year-block">
              <div className="tracker-year-heading">{yearGroup.year}</div>

              {yearGroup.months.map((monthGroup) => {
                const monthOpen = !collapsedMonths[monthGroup.monthKey]
                const monthTotal = monthGroup.dates.reduce((sum, d) => sum + d.sessions.length, 0)

                return (
                  <div key={monthGroup.monthKey} className="tracker-month-block">
                    <button
                      type="button"
                      className="tracker-accordion-btn"
                      onClick={() => toggleMonth(monthGroup.monthKey)}
                      aria-expanded={monthOpen}
                    >
                      <span>
                        {monthOpen ? '▾' : '▸'} {monthGroup.monthLabel}
                      </span>
                      <span className="tracker-accordion-meta">
                        {monthTotal} {monthTotal === 1 ? 'session' : 'sessions'}
                      </span>
                    </button>

                    {monthOpen && (
                      <div className="tracker-month-body">
                        {monthGroup.dates.map((dateGroup) => {
                          const dateOpen = !collapsedDates[dateGroup.dateKey]
                          return (
                            <div key={dateGroup.dateKey} className="tracker-date-block">
                              <button
                                type="button"
                                className="tracker-date-accordion-btn"
                                onClick={() => toggleDate(dateGroup.dateKey)}
                                aria-expanded={dateOpen}
                              >
                                <span>
                                  {dateOpen ? '▾' : '▸'} {dateGroup.dateLabel}
                                </span>
                                <span className="tracker-accordion-meta">
                                  {dateGroup.sessions.length}{' '}
                                  {dateGroup.sessions.length === 1 ? 'entry' : 'entries'}
                                </span>
                              </button>

                              {dateOpen && (
                                <div className="tracker-records-list">
                                  {dateGroup.sessions.map((s) => (
                                    <div key={s.id} className="tracker-record-card">
                                      <div className="tracker-record-top">
                                        <div>
                                          <span className={`tracker-type-badge ${s.content_type}`}>
                                            {s.content_type === 'dua' ? 'Dua' : 'Zikr'}
                                          </span>
                                          <span className="tracker-record-cat">
                                            {s.content_category}
                                          </span>
                                        </div>
                                        <span className={`tracker-status-badge ${s.status}`}>
                                          {s.status === 'completed'
                                            ? 'Completed ✓'
                                            : s.status === 'in_progress'
                                              ? 'In Progress'
                                              : 'Abandoned'}
                                        </span>
                                      </div>

                                      <div className="tracker-record-title">{s.content_title}</div>

                                      <div className="tracker-record-meta">
                                        <span>Started: {formatLocalTime(s.started_at)}</span>
                                        <span>Completed: {formatLocalTime(s.completed_at)}</span>
                                        <span>Duration: {formatDuration(s.duration_seconds)}</span>
                                      </div>

                                      <div className="tracker-record-actions">
                                        {s.status === 'in_progress' && (
                                          <>
                                            {onCompleteInProgress && (
                                              <button
                                                type="button"
                                                className="tracker-btn-primary-sm"
                                                onClick={() => onCompleteInProgress(s)}
                                              >
                                                Mark as Completed ✓
                                              </button>
                                            )}
                                            {onResume && (
                                              <button
                                                type="button"
                                                className="tracker-btn-ghost-sm"
                                                onClick={() => onResume(s)}
                                              >
                                                Resume ↗
                                              </button>
                                            )}
                                            {onAbandon && (
                                              <button
                                                type="button"
                                                className="tracker-btn-ghost-sm"
                                                onClick={() => onAbandon(s)}
                                              >
                                                Discard
                                              </button>
                                            )}
                                          </>
                                        )}
                                        {onDelete && (
                                          <button
                                            type="button"
                                            className="tracker-btn-ghost-sm"
                                            onClick={() => onDelete(s)}
                                          >
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
