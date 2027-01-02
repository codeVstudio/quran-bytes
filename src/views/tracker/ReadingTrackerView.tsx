import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { useAppSelector } from '@/store/hook'
import {
  abandonReadingSession,
  completeReadingSession,
  deleteReadingSession,
  fetchReadingSessions,
} from '@/services/readingTrackerApi'
import type { ReadingSession } from '@/types/readingTracker'
import { ReadingActivityCalendar } from './ReadingActivityCalendar'
import { ReadingHistorySection } from './ReadingHistorySection'
import {
  buildDailyActivityMap,
  computeTrackerSummary,
  formatDuration,
  formatLocalTime,
} from './trackerLogic'
import './tracker.css'

export default function ReadingTrackerView() {
  const navigate = useNavigate()
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const user = useAppSelector((state) => state.auth.user)
  const userId = signedIn ? user?.email || 'authenticated-user' : ''

  const [sessions, setSessions] = useState<ReadingSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadSessions = useCallback(async () => {
    if (!userId) {
      setSessions([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetchReadingSessions(userId)
      setSessions(res.sessions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reading history.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  const dailyMap = useMemo(() => buildDailyActivityMap(sessions), [sessions])
  const summary = useMemo(() => computeTrackerSummary(sessions), [sessions])
  const inProgressSessions = useMemo(
    () => sessions.filter((s) => s.status === 'in_progress'),
    [sessions],
  )

  const handleCompleteInProgress = async (session: ReadingSession) => {
    if (!userId) return
    try {
      const res = await completeReadingSession(
        userId,
        {
          content_id: session.content_id,
          content_title: session.content_title,
          content_category: session.content_category,
          content_type: session.content_type,
        },
        session.id,
      )
      setNotice(
        res.deduplicated
          ? 'Already marked completed moments ago.'
          : `Completed "${session.content_title}"! Your streak and counts have updated.`,
      )
      await loadSessions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete session.')
    }
  }

  const handleAbandon = async (session: ReadingSession) => {
    if (!userId) return
    await abandonReadingSession(userId, session.id)
    setNotice(`Discarded unfinished session for "${session.content_title}".`)
    await loadSessions()
  }

  const handleDelete = async (session: ReadingSession) => {
    if (!userId) return
    await deleteReadingSession(userId, session.id)
    setNotice(`Removed record for "${session.content_title}".`)
    await loadSessions()
  }

  const handleResume = (session: ReadingSession) => {
    navigate(
      session.content_type === 'dua'
        ? `/duas?item=${encodeURIComponent(session.content_id)}`
        : `/zikr?item=${encodeURIComponent(session.content_id)}`,
    )
  }

  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      <div className="tool-topbar">
        <div className="tool-topbar-left">
          <Link to="/zikr" className="mushaf-back-btn">
            <span className="mushaf-back-arrow">←</span>
            <span className="mushaf-back-label">Back to Zikr</span>
          </Link>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Link to="/duas" className="topbar-secondary-link">
            Open Duas ↗
          </Link>
          <Link to="/zikr" className="topbar-secondary-link">
            Open Zikr ↗
          </Link>
        </div>
      </div>

      <header className="tool-header">
        <span className="eyebrow-tag">PERSONAL READING JOURNEY</span>
        <h1 className="tool-title">My Reading Journey</h1>
        <p className="tool-subtitle">
          Track your daily Duas and Zikr readings, preserve your consecutive streak, and reflect on
          every day of remembrance.
        </p>
      </header>

      <main className="tracker-main">
        {!signedIn ? (
          <div className="tracker-auth-gate">
            <span className="eyebrow-tag">PERSONAL ACCOUNT REQUIRED</span>
            <h2 className="tracker-auth-title">Sign in to view your Reading Journey</h2>
            <p className="tracker-auth-desc">
              Your Dua and Zikr reading history, daily counts, and consecutive reading streaks are
              saved privately to your account across sessions and devices.
            </p>
            <div className="tracker-auth-actions">
              <Link
                to="/login"
                state={{ from: { pathname: '/reading-tracker' } }}
                className="tracker-btn-primary"
              >
                Sign In to Continue
              </Link>
              <Link to="/zikr" className="tracker-btn-secondary">
                Browse Zikr & Adhkar
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="tracker-card">
            <p className="tracker-loading">Loading your personal reading journey...</p>
          </div>
        ) : (
          <>
            {error && (
              <div className="tracker-alert error" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)}>
                  ×
                </button>
              </div>
            )}

            {notice && (
              <div className="tracker-alert success" role="status">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice(null)}>
                  ×
                </button>
              </div>
            )}

            {/* 6 Summary Cards */}
            <section className="tracker-summary-grid" aria-label="Reading Journey Summary">
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Current Reading Streak</span>
                <strong className="tracker-stat-value">
                  {summary.currentStreak} {summary.currentStreak === 1 ? 'Day' : 'Days'}
                </strong>
                <span className="tracker-stat-sub">Consecutive active days</span>
              </div>
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Longest Reading Streak</span>
                <strong className="tracker-stat-value">
                  {summary.longestStreak} {summary.longestStreak === 1 ? 'Day' : 'Days'}
                </strong>
                <span className="tracker-stat-sub">Personal record</span>
              </div>
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Total Duas Completed</span>
                <strong className="tracker-stat-value">{summary.totalDuasCompleted}</strong>
                <span className="tracker-stat-sub">Completed sessions</span>
              </div>
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Total Zikr Completed</span>
                <strong className="tracker-stat-value">{summary.totalZikrCompleted}</strong>
                <span className="tracker-stat-sub">Completed sessions</span>
              </div>
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Total Reading Sessions</span>
                <strong className="tracker-stat-value">{summary.totalSessions}</strong>
                <span className="tracker-stat-sub">All completed readings</span>
              </div>
              <div className="tracker-stat-card">
                <span className="tracker-stat-label">Total Active Reading Days</span>
                <strong className="tracker-stat-value">{summary.totalActiveDays}</strong>
                <span className="tracker-stat-sub">Distinct calendar days</span>
              </div>
            </section>

            {/* Duolingo-inspired Streak & Weekly Activity Section */}
            <section className="tracker-streak-card" aria-label="Reading Streak">
              <div className="tracker-streak-left">
                <div className="tracker-flame-badge" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
                    <path
                      d="M12.5 2.5C12.5 2.5 17.5 6.8 17.5 12.2C17.5 15.8 14.9 18.8 11.8 19.3C13.3 17.9 13.7 15.9 12.8 14.2C11.9 12.6 10.7 11.7 10.7 11.7C10.7 11.7 10.4 13.9 9.2 15.1C8.3 16 8.3 17.7 9.4 19C7.3 18 6 15.6 6 12.9C6 8.5 9.8 5.2 12.5 2.5Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <div>
                  <div className="tracker-streak-big">
                    <span className="tracker-streak-num">{summary.currentStreak}</span>
                    <span className="tracker-streak-word">Day Streak</span>
                  </div>
                  <p className="tracker-streak-caption">
                    Complete at least 1 Dua or 1 Zikr each day to keep your streak alive. Longest
                    streak: <strong>{summary.longestStreak} days</strong> · Total active days:{' '}
                    <strong>{summary.totalActiveDays}</strong>.
                  </p>
                </div>
              </div>

              <div className="tracker-weekly-row" aria-label="Current 7-day reading activity">
                {summary.streak.weeklyDays.map((d) => (
                  <div
                    key={d.dateKey}
                    className={`tracker-week-day ${d.isActive ? 'active' : ''} ${
                      d.isToday ? 'today' : ''
                    }`}
                    title={`${d.dateKey}: ${d.totalCompleted} completed`}
                  >
                    <span className="tracker-week-label">{d.shortLabel}</span>
                    <span className="tracker-week-dot">
                      {d.isActive ? (
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                          <path d="M12.5 2.5C12.5 2.5 17.5 6.8 17.5 12.2C17.5 15.8 14.9 18.8 11.8 19.3C13.3 17.9 13.7 15.9 12.8 14.2C11.9 12.6 10.7 11.7 10.7 11.7C10.7 11.7 10.4 13.9 9.2 15.1C8.3 16 8.3 17.7 9.4 19C7.3 18 6 15.6 6 12.9C6 8.5 9.8 5.2 12.5 2.5Z" />
                        </svg>
                      ) : (
                        d.dayNumber
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Daily, Monthly & Yearly Breakdown */}
            <section className="tracker-periods-grid" aria-label="Period Statistics">
              <div className="tracker-period-card">
                <span className="tracker-period-eyebrow">TODAY</span>
                <h3>Daily Readings</h3>
                <div className="tracker-period-nums">
                  <div>
                    <span>Duas</span>
                    <strong>{summary.today.duasCompleted}</strong>
                  </div>
                  <div>
                    <span>Zikr</span>
                    <strong>{summary.today.zikrCompleted}</strong>
                  </div>
                  <div>
                    <span>Total</span>
                    <strong>{summary.today.totalCompleted}</strong>
                  </div>
                </div>
              </div>

              <div className="tracker-period-card">
                <span className="tracker-period-eyebrow">THIS MONTH</span>
                <h3>Monthly Overview</h3>
                <div className="tracker-period-nums">
                  <div>
                    <span>Duas</span>
                    <strong>{summary.month.duasCompleted}</strong>
                  </div>
                  <div>
                    <span>Zikr</span>
                    <strong>{summary.month.zikrCompleted}</strong>
                  </div>
                  <div>
                    <span>Active Days</span>
                    <strong>{summary.month.activeDays}</strong>
                  </div>
                </div>
              </div>

              <div className="tracker-period-card">
                <span className="tracker-period-eyebrow">THIS YEAR</span>
                <h3>Yearly Overview</h3>
                <div className="tracker-period-nums">
                  <div>
                    <span>Duas</span>
                    <strong>{summary.year.duasCompleted}</strong>
                  </div>
                  <div>
                    <span>Zikr</span>
                    <strong>{summary.year.zikrCompleted}</strong>
                  </div>
                  <div>
                    <span>Active Days</span>
                    <strong>{summary.year.activeDays}</strong>
                  </div>
                </div>
              </div>
            </section>

            {/* In-Progress Sessions */}
            {inProgressSessions.length > 0 && (
              <section className="tracker-card">
                <div className="tracker-section-head">
                  <div>
                    <span className="eyebrow-tag">CONTINUE READING</span>
                    <h2 className="tracker-section-title">In-Progress Sessions</h2>
                  </div>
                  <span className="tracker-count-pill">{inProgressSessions.length} active</span>
                </div>
                <div className="tracker-records-list">
                  {inProgressSessions.map((s) => (
                    <div key={s.id} className="tracker-record-card">
                      <div className="tracker-record-top">
                        <div>
                          <span className={`tracker-type-badge ${s.content_type}`}>
                            {s.content_type === 'dua' ? 'Dua' : 'Zikr'}
                          </span>
                          <span className="tracker-record-cat">{s.content_category}</span>
                        </div>
                        <span className="tracker-status-badge in_progress">In Progress</span>
                      </div>
                      <div className="tracker-record-title">{s.content_title}</div>
                      <div className="tracker-record-meta">
                        <span>Started: {formatLocalTime(s.started_at)}</span>
                        <span>Duration so far: {formatDuration(s.duration_seconds)}</span>
                      </div>
                      <div className="tracker-record-actions">
                        <button
                          type="button"
                          className="tracker-btn-primary-sm"
                          onClick={() => void handleCompleteInProgress(s)}
                        >
                          Mark as Completed ✓
                        </button>
                        <button
                          type="button"
                          className="tracker-btn-ghost-sm"
                          onClick={() => handleResume(s)}
                        >
                          Resume ↗
                        </button>
                        <button
                          type="button"
                          className="tracker-btn-ghost-sm"
                          onClick={() => void handleAbandon(s)}
                        >
                          Discard
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Empty State CTA when user has 0 completed sessions */}
            {summary.totalSessions === 0 && (
              <section className="tracker-empty-hero">
                <h2>No reading activity yet.</h2>
                <p>
                  Start reading your favourite Duas and Zikr to build your reading journey, earn
                  daily streaks, and fill your activity calendar.
                </p>
                <div className="tracker-auth-actions">
                  <Link to="/duas" className="tracker-btn-primary">
                    Explore Duas ↗
                  </Link>
                  <Link to="/zikr" className="tracker-btn-secondary">
                    Explore Zikr & Adhkar ↗
                  </Link>
                </div>
              </section>
            )}

            {/* Monthly Reading Activity Calendar */}
            <ReadingActivityCalendar sessions={sessions} dailyMap={dailyMap} />

            {/* Chronological Reading History */}
            <ReadingHistorySection
              sessions={sessions}
              onResume={handleResume}
              onCompleteInProgress={(s) => void handleCompleteInProgress(s)}
              onAbandon={(s) => void handleAbandon(s)}
              onDelete={(s) => void handleDelete(s)}
            />
          </>
        )}
      </main>
    </SubpageLayout>
  )
}
