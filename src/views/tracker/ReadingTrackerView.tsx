import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IslamicPageBackground,
  IslamicPageHeader,
  IslamicQuoteBanner,
  OpenBookIcon,
} from '@/components/islamic'
import {
  abandonReadingSession,
  completeReadingSession,
  deleteReadingSession,
  fetchReadingSessions,
} from '@/services/readingTrackerApi'
import { useAppSelector } from '@/store/hook'
import type { ReadingSession } from '@/types/readingTracker'
import { ReadingActivityCalendar } from './ReadingActivityCalendar'
import { ReadingHistorySection } from './ReadingHistorySection'
import { buildDailyActivityMap, computeTrackerSummary, formatLocalTime } from './trackerLogic'
import './tracker.css'

const FlameIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 2.5c1.5 3.2 4.8 5.2 4.8 9.2A5 5 0 0 1 12 16.8a5 5 0 0 1-4.8-5.1c0-1.6.6-2.9 1.6-4.1.2 1.2.9 2.1 1.8 2.5-.2-2.6.5-5.3 1.4-7.6Z" />
    <path d="M8.5 19.5c1 .8 2.2 1.2 3.5 1.2s2.5-.4 3.5-1.2" />
  </svg>
)

export function ReadingTrackerView() {
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const userEmail = useAppSelector((state) => state.auth.user.email)
  const userId = signedIn && userEmail ? userEmail.trim().toLowerCase() : ''

  const [sessions, setSessions] = useState<ReadingSession[]>([])
  const [source, setSource] = useState<'api' | 'local'>('local')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const load = useCallback(async () => {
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
      setSource(res.source)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reading history.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  const summary = useMemo(() => computeTrackerSummary(sessions), [sessions])
  const dailyMap = useMemo(() => buildDailyActivityMap(sessions), [sessions])
  const inProgress = useMemo(
    () => sessions.filter((s) => s.status === 'in_progress'),
    [sessions],
  )

  const handleCompleteActive = async (s: ReadingSession) => {
    if (!userId) return
    await completeReadingSession(
      userId,
      {
        content_id: s.content_id,
        content_title: s.content_title,
        content_category: s.content_category,
        content_type: s.content_type,
      },
      s.id,
    )
    setFeedback(`Completed “${s.content_title}” ✓`)
    await load()
  }

  const handleAbandonActive = async (s: ReadingSession) => {
    if (!userId) return
    await abandonReadingSession(userId, s.id)
    setFeedback(`Discarded unfinished session for “${s.content_title}”.`)
    await load()
  }

  const handleDelete = async (id: string) => {
    if (!userId) return
    await deleteReadingSession(userId, id)
    setFeedback('Reading record removed.')
    await load()
  }

  return (
    <IslamicPageBackground>
      <IslamicPageHeader
        kicker="Personal Progress · Duas & Zikr"
        title={
          <>
            My Reading <em>Journey</em>
          </>
        }
        subtitle="Track your daily Dua and Zikr completions, monitor your consecutive reading streak, and revisit your personal history anytime."
        backLabel="Back to Zikr"
        backTo="/zikr"
        rightAction={
          signedIn && (
            <span className="tracker-sync-badge">
              <span className={`tracker-dot ${source === 'local' ? 'is-local' : ''}`} />
              {source === 'api' ? 'Synced to Account' : 'Saved locally (API pending)'}
            </span>
          )
        }
      />

      {!signedIn || !userId ? (
        <div className="tracker-empty-card">
          <h2>Sign in to track your reading journey</h2>
          <p>
            Create a free Quran Bytes account or log in so your daily Dua and Zikr completions,
            calendar activity, and reading streaks are saved securely to your personal profile.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/login" className="tracker-btn tracker-btn-primary">
              Log In
            </Link>
            <Link to="/signup" className="tracker-btn">
              Create Account
            </Link>
          </div>
        </div>
      ) : loading ? (
        <div className="tracker-empty-card">
          <p>Loading your reading journey…</p>
        </div>
      ) : error ? (
        <div className="tracker-empty-card">
          <h2>Could not load reading history</h2>
          <p>{error}</p>
          <button type="button" className="tracker-btn tracker-btn-primary" onClick={() => void load()}>
            Try Again
          </button>
        </div>
      ) : (
        <>
          {feedback && (
            <p
              className="tool-status-banner"
              role="status"
              style={{ marginBottom: 16 }}
            >
              {feedback}
            </p>
          )}

          {/* 6 Summary Cards */}
          <section className="tracker-stats-grid" aria-label="Reading tracker summary">
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Current Reading Streak</span>
              <span className="tracker-stat-value">{summary.currentStreak}</span>
              <span className="tracker-stat-sub">consecutive day{summary.currentStreak === 1 ? '' : 's'}</span>
            </div>
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Longest Reading Streak</span>
              <span className="tracker-stat-value">{summary.longestStreak}</span>
              <span className="tracker-stat-sub">personal record</span>
            </div>
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Total Duas Completed</span>
              <span className="tracker-stat-value">{summary.totalDuasCompleted}</span>
              <span className="tracker-stat-sub">completed sessions</span>
            </div>
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Total Zikr Completed</span>
              <span className="tracker-stat-value">{summary.totalZikrCompleted}</span>
              <span className="tracker-stat-sub">completed sessions</span>
            </div>
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Total Reading Sessions</span>
              <span className="tracker-stat-value">{summary.totalSessions}</span>
              <span className="tracker-stat-sub">Duas + Zikr combined</span>
            </div>
            <div className="tracker-stat-card">
              <span className="tracker-stat-label">Total Active Reading Days</span>
              <span className="tracker-stat-value">{summary.totalActiveDays}</span>
              <span className="tracker-stat-sub">distinct calendar days</span>
            </div>
          </section>

          {/* Prominent Streak Section */}
          <section className="tracker-streak-card" aria-label="Reading streak overview">
            <div className="tracker-streak-hero">
              <div className={`tracker-flame-wrap ${summary.currentStreak > 0 ? 'is-active' : ''}`}>
                <FlameIcon />
              </div>
              <div>
                <div className="tracker-streak-number">{summary.currentStreak}</div>
                <div className="tracker-streak-label">Day Streak</div>
                <div className="tracker-streak-record">
                  Longest streak: <strong>{summary.longestStreak} days</strong>
                </div>
              </div>
            </div>

            <div className="tracker-week-wrap">
              <div className="tracker-week-head">
                <span>This Week’s Reading Activity</span>
                <span>{summary.totalActiveDays} total active day{summary.totalActiveDays === 1 ? '' : 's'}</span>
              </div>
              <div className="tracker-week-grid">
                {summary.streak.weeklyDays.map((d) => (
                  <div
                    key={d.dateKey}
                    className={`tracker-week-day ${d.isActive ? 'is-active' : ''} ${d.isToday ? 'is-today' : ''}`}
                    title={`${d.shortLabel} ${d.dayNumber}: ${d.totalCompleted} completed`}
                  >
                    <span>{d.shortLabel}</span>
                    <span className="tracker-week-icon">{d.isActive ? '✓' : d.dayNumber}</span>
                    <span>{d.totalCompleted > 0 ? d.totalCompleted : '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Daily / Monthly / Yearly Statistics */}
          <section className="tracker-periods-grid" aria-label="Period statistics">
            <div className="tracker-period-card">
              <h2 className="tracker-period-title">Today</h2>
              <div className="tracker-period-row">
                <span>Duas completed</span>
                <strong>{summary.today.duasCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Zikr completed</span>
                <strong>{summary.today.zikrCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Total completed</span>
                <strong>{summary.today.totalCompleted}</strong>
              </div>
            </div>

            <div className="tracker-period-card">
              <h2 className="tracker-period-title">This Month</h2>
              <div className="tracker-period-row">
                <span>Duas completed</span>
                <strong>{summary.month.duasCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Zikr completed</span>
                <strong>{summary.month.zikrCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Active reading days</span>
                <strong>{summary.month.activeDays}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Longest monthly streak</span>
                <strong>{summary.month.longestStreakInPeriod} days</strong>
              </div>
            </div>

            <div className="tracker-period-card">
              <h2 className="tracker-period-title">This Year</h2>
              <div className="tracker-period-row">
                <span>Duas completed</span>
                <strong>{summary.year.duasCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Zikr completed</span>
                <strong>{summary.year.zikrCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Total reading sessions</span>
                <strong>{summary.year.totalCompleted}</strong>
              </div>
              <div className="tracker-period-row">
                <span>Active reading days</span>
                <strong>{summary.year.activeDays}</strong>
              </div>
            </div>
          </section>

          {/* Unfinished / In-Progress Sessions */}
          {inProgress.length > 0 && (
            <section className="tracker-panel" aria-label="In-progress reading sessions">
              <div className="tracker-panel-head">
                <h2 className="tracker-panel-title">In-Progress Sessions ({inProgress.length})</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {inProgress.map((s) => (
                  <div key={s.id} className="tracker-record-row">
                    <div>
                      <strong>{s.content_title}</strong>
                      <div className="tracker-stat-sub">
                        {s.content_type === 'dua' ? 'Dua' : 'Zikr'} · Started at{' '}
                        {formatLocalTime(s.started_at)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="tracker-btn tracker-btn-primary"
                        onClick={() => void handleCompleteActive(s)}
                      >
                        Mark as Completed ✓
                      </button>
                      <button
                        type="button"
                        className="tracker-btn tracker-btn-danger"
                        onClick={() => void handleAbandonActive(s)}
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {sessions.length === 0 ? (
            <div className="tracker-empty-card" style={{ marginBottom: 24 }}>
              <h2>No reading activity yet.</h2>
              <p>Start reading your favourite Duas and Zikr to build your reading journey.</p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/duas" className="tracker-btn tracker-btn-primary">
                  Browse Duas →
                </Link>
                <Link to="/zikr" className="tracker-btn">
                  Browse Zikr →
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ReadingActivityCalendar sessions={sessions} dailyMap={dailyMap} />
              <ReadingHistorySection
                sessions={sessions}
                onDeleteSession={(id) => void handleDelete(id)}
              />
            </>
          )}
        </>
      )}

      <IslamicQuoteBanner
        icon={<OpenBookIcon />}
        quote="So remember Me; I will remember you. And be grateful to Me and do not deny Me."
        reference="Qur’an 2:152"
      />
    </IslamicPageBackground>
  )
}

export default ReadingTrackerView
