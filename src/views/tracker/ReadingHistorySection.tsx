import { useMemo, useState } from 'react'
import { IslamicSearchBar } from '@/components/islamic'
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
  onDeleteSession: (id: string) => void
}

export function ReadingHistorySection({
  sessions,
  onDeleteSession,
}: ReadingHistorySectionProps) {
  const [activeTab, setActiveTab] = useState<ReadingContentType>('dua')
  const [contentFilter, setContentFilter] = useState<'all' | ReadingContentType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingSessionStatus>('all')
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [search, setSearch] = useState('')
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({})
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({})

  const effectiveType: 'all' | ReadingContentType =
    contentFilter === 'all' ? activeTab : contentFilter

  const filtered = useMemo(
    () =>
      filterReadingSessions(sessions, {
        search,
        contentType: effectiveType,
        status: statusFilter,
        datePreset,
        customStart,
        customEnd,
      }),
    [sessions, search, effectiveType, statusFilter, datePreset, customStart, customEnd],
  )

  const grouped = useMemo(() => groupSessionsChronologically(filtered), [filtered])

  const toggleMonth = (key: string) =>
    setCollapsedMonths((prev) => ({ ...prev, [key]: !prev[key] }))
  const toggleDate = (key: string) =>
    setCollapsedDates((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <section className="tracker-panel" aria-label="Complete Reading History">
      <div className="tracker-panel-head">
        <h2 className="tracker-panel-title">Complete Reading History</h2>

        <div className="islamic-pill-group" role="tablist" aria-label="History type tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dua' && contentFilter === 'all'}
            className={`islamic-filter-pill ${activeTab === 'dua' && contentFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('dua')
              setContentFilter('all')
            }}
          >
            Dua History
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'zikr' && contentFilter === 'all'}
            className={`islamic-filter-pill ${activeTab === 'zikr' && contentFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('zikr')
              setContentFilter('all')
            }}
          >
            Zikr History
          </button>
        </div>
      </div>

      <div className="tracker-filters">
        <IslamicSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search reading history…"
          ariaLabel="Search reading history"
        />

        <select
          className="tracker-select"
          value={contentFilter}
          onChange={(e) => setContentFilter(e.target.value as 'all' | ReadingContentType)}
          aria-label="Filter by content type"
        >
          <option value="all">Tab View ({activeTab === 'dua' ? 'Duas' : 'Zikr'})</option>
          <option value="dua">Duas Only</option>
          <option value="zikr">Zikr Only</option>
        </select>

        <select
          className="tracker-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReadingSessionStatus)}
          aria-label="Filter by reading status"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
          <option value="abandoned">Abandoned</option>
        </select>

        <select
          className="tracker-select"
          value={datePreset}
          onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)}
          aria-label="Filter by date range"
        >
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="last7">Last 7 Days</option>
          <option value="thisMonth">This Month</option>
          <option value="prevMonth">Previous Month</option>
          <option value="thisYear">This Year</option>
          <option value="custom">Custom Range</option>
        </select>

        {datePreset === 'custom' && (
          <>
            <input
              type="date"
              className="tracker-date-input"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Start date"
            />
            <input
              type="date"
              className="tracker-date-input"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="End date"
            />
          </>
        )}
      </div>

      {grouped.length === 0 ? (
        <div className="tracker-empty-card" style={{ padding: '28px 18px' }}>
          <p style={{ margin: 0 }}>
            No matching {effectiveType === 'dua' ? 'Dua' : 'Zikr'} reading records found.
          </p>
        </div>
      ) : (
        grouped.map((yearGroup) => (
          <div key={yearGroup.year} className="tracker-history-year">
            <h3 className="tracker-year-heading">{yearGroup.year}</h3>

            {yearGroup.months.map((month) => {
              const mCollapsed = Boolean(collapsedMonths[month.monthKey])
              const monthTotal = month.dates.reduce((sum, d) => sum + d.sessions.length, 0)
              return (
                <div key={month.monthKey} className="tracker-accordion">
                  <button
                    type="button"
                    className="tracker-accordion-trigger"
                    onClick={() => toggleMonth(month.monthKey)}
                    aria-expanded={!mCollapsed}
                  >
                    <span>
                      {mCollapsed ? '▸' : '▾'} {month.monthLabel}
                    </span>
                    <span className="tracker-stat-sub">
                      {monthTotal} record{monthTotal === 1 ? '' : 's'}
                    </span>
                  </button>

                  {!mCollapsed && (
                    <div className="tracker-accordion-body">
                      {month.dates.map((dateGroup) => {
                        const dCollapsed = Boolean(collapsedDates[dateGroup.dateKey])
                        return (
                          <div key={dateGroup.dateKey} className="tracker-accordion" style={{ background: '#fcfaf4' }}>
                            <button
                              type="button"
                              className="tracker-accordion-trigger"
                              onClick={() => toggleDate(dateGroup.dateKey)}
                              aria-expanded={!dCollapsed}
                            >
                              <span>
                                {dCollapsed ? '▸' : '▾'} {dateGroup.dateLabel}
                              </span>
                              <span className="tracker-stat-sub">
                                {dateGroup.sessions.length} session
                                {dateGroup.sessions.length === 1 ? '' : 's'}
                              </span>
                            </button>

                            {!dCollapsed && (
                              <div className="tracker-accordion-body">
                                {dateGroup.sessions.map((s) => (
                                  <div key={s.id} className="tracker-record-row">
                                    <div>
                                      <strong style={{ color: '#103727' }}>
                                        {s.content_title}
                                      </strong>
                                      <div className="tracker-stat-sub" style={{ marginTop: 3 }}>
                                        Started: {formatLocalTime(s.started_at)} · Completed:{' '}
                                        {formatLocalTime(s.completed_at)} · Duration:{' '}
                                        {formatDuration(s.duration_seconds)}
                                      </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                      <span className={`tracker-status-pill is-${s.status}`}>
                                        {s.status.replace('_', ' ')}
                                      </span>
                                      <button
                                        type="button"
                                        className="tracker-btn tracker-btn-danger"
                                        onClick={() => onDeleteSession(s.id)}
                                        aria-label={`Delete reading record for ${s.content_title}`}
                                      >
                                        Delete
                                      </button>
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
        ))
      )}
    </section>
  )
}
