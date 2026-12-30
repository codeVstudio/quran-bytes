import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IslamicPageBackground,
  IslamicPageHeader,
  IslamicQuoteBanner,
  SparkleIcon,
} from '@/components/islamic'
import { getItemOfTheDay, getMemorizableById, getMemorizableItems } from './memorizationData'
import {
  DAILY_GOAL_COUNT,
  formatShortDate,
  getDueItems,
  loadMemorizationStore,
} from './memorizationStorage'
import type { MemorizationStore } from './types'
import './memorize.css'

export function MemorizationHomeView() {
  const [store, setStore] = useState<MemorizationStore>(() => loadMemorizationStore())

  useEffect(() => {
    setStore(loadMemorizationStore())
  }, [])

  const allDuas = useMemo(() => getMemorizableItems('dua'), [])
  const allZikr = useMemo(() => getMemorizableItems('zikr'), [])
  const duaOfDay = useMemo(() => getItemOfTheDay('dua'), [])
  const zikrOfDay = useMemo(() => getItemOfTheDay('zikr'), [])

  const memorizedDuasCount = Object.values(store.duas).filter((p) => p.memorized).length
  const memorizedZikrCount = Object.values(store.zikr).filter((p) => p.memorized).length
  const dueItems = useMemo(() => getDueItems(store), [store])
  const dailyPct = Math.min(100, Math.round((store.streak.todayCompletedCount / DAILY_GOAL_COUNT) * 100))

  const recentProgress = useMemo(() => {
    return [...Object.values(store.duas), ...Object.values(store.zikr)]
      .filter((p) => p.lastReviewedAt)
      .sort((a, b) => new Date(b.lastReviewedAt!).getTime() - new Date(a.lastReviewedAt!).getTime())
      .slice(0, 6)
  }, [store])

  return (
    <IslamicPageBackground>
      <IslamicPageHeader
        kicker="Explore · Memorization"
        title={
          <>
            Dua &amp; Zikr <em>Memorization</em>
          </>
        }
        subtitle="Build lasting recall with Hide & Reveal, Word Order, Step Mode, First Letter Cues, and Meaning Matching — backed by spaced repetition."
        backTo="/get-started"
        backLabel="Back to Explore"
        rightAction={
          <div style={{ display: 'flex', gap: 8 }}>
            <Link to="/memorize/duas" className="islamic-secondary-pill">
              Learn Duas
            </Link>
            <Link to="/memorize/zikr" className="islamic-secondary-pill">
              Learn Zikr
            </Link>
          </div>
        }
      />

      {/* Dashboard Stats */}
      <section className="mem-stats-grid" aria-label="Memorization statistics">
        <div className="mem-stat-card">
          <span className="mem-stat-label">Daily Streak</span>
          <span className="mem-stat-value">{store.streak.currentStreak}</span>
          <span className="mem-stat-sub">Best: {store.streak.longestStreak} days</span>
        </div>
        <div className="mem-stat-card">
          <span className="mem-stat-label">Memorized Duas</span>
          <span className="mem-stat-value">{memorizedDuasCount}</span>
          <span className="mem-stat-sub">of {allDuas.length} total</span>
        </div>
        <div className="mem-stat-card">
          <span className="mem-stat-label">Memorized Zikr</span>
          <span className="mem-stat-value">{memorizedZikrCount}</span>
          <span className="mem-stat-sub">of {allZikr.length} total</span>
        </div>
        <div className="mem-stat-card">
          <span className="mem-stat-label">Due for Revision</span>
          <span className="mem-stat-value">{dueItems.length}</span>
          <span className="mem-stat-sub">Scheduled review queue</span>
        </div>
      </section>

      {/* Daily Progress */}
      <section className="mem-daily-goal-card" aria-label="Daily learning progress">
        <div className="mem-section-head" style={{ marginBottom: 0 }}>
          <span className="mem-stat-label">Daily Learning Progress</span>
          <span className="mem-progress-pill">
            {store.streak.todayCompletedCount} / {DAILY_GOAL_COUNT} practices today
          </span>
        </div>
        <div className="mem-progress-bar">
          <div className="mem-progress-fill" style={{ width: `${dailyPct}%` }} />
        </div>
        <p className="mem-hint">
          Your streak updates only when you complete a practice activity or submit a review rating.
        </p>
      </section>

      {/* Dua & Zikr of the Day */}
      <section className="mem-section">
        <div className="mem-two-col">
          {duaOfDay && (
            <article className="mem-daily-card">
              <div>
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">Dua of the Day</span>
                  <span className="source-label">{duaOfDay.category}</span>
                </div>
                <h2 className="dua-card-title" style={{ marginTop: 10 }}>
                  {duaOfDay.title}
                </h2>
                <p className="mem-arabic-preview arabic" dir="rtl" lang="ar">
                  {duaOfDay.arabic}
                </p>
                <p className="dua-card-translation">{duaOfDay.translation}</p>
              </div>
              <div className="dua-card-footer">
                <span className="source-label">{duaOfDay.source}</span>
                <Link to={`/memorize/dua/${duaOfDay.id}`} className="mem-btn mem-btn-primary">
                  Practice Now →
                </Link>
              </div>
            </article>
          )}

          {zikrOfDay && (
            <article className="mem-daily-card">
              <div>
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">Zikr of the Day</span>
                  <span className="source-label">{zikrOfDay.category}</span>
                </div>
                <h2 className="dua-card-title" style={{ marginTop: 10 }}>
                  {zikrOfDay.title}
                </h2>
                <p className="mem-arabic-preview arabic" dir="rtl" lang="ar">
                  {zikrOfDay.arabic}
                </p>
                <p className="dua-card-translation">{zikrOfDay.translation}</p>
              </div>
              <div className="dua-card-footer">
                <span className="source-label">{zikrOfDay.source}</span>
                <Link to={`/memorize/zikr/${zikrOfDay.id}`} className="mem-btn mem-btn-primary">
                  Practice Now →
                </Link>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* Main Learning Paths */}
      <section className="mem-section" aria-label="Memorization sections">
        <div className="mem-section-head">
          <h2 className="mem-section-title">Choose What to Memorize</h2>
        </div>
        <div className="mem-two-col">
          <div className="mem-path-card">
            <Link to="/memorize/duas" className="mem-path-link">
              <div>
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">Section 01 · {allDuas.length} Duas</span>
                  <span className="arabic" dir="rtl" lang="ar" style={{ fontSize: 20, color: 'var(--green)' }}>
                    الأدعية
                  </span>
                </div>
                <h3 className="dua-card-title" style={{ marginTop: 12 }}>
                  Learn Duas
                </h3>
                <p className="dua-card-translation">
                  Memorize verified Qur’anic and Prophetic supplications across forgiveness, guidance, family, protection, and daily life.
                </p>
              </div>
              <div className="dua-card-footer">
                <span className="source-label">{memorizedDuasCount} memorized</span>
                <span className="authenticity-tag">Browse Duas →</span>
              </div>
            </Link>
          </div>

          <div className="mem-path-card">
            <Link to="/memorize/zikr" className="mem-path-link">
              <div>
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">Section 02 · {allZikr.length} Zikr</span>
                  <span className="arabic" dir="rtl" lang="ar" style={{ fontSize: 20, color: 'var(--green)' }}>
                    الأذكار
                  </span>
                </div>
                <h3 className="dua-card-title" style={{ marginTop: 12 }}>
                  Learn Zikr
                </h3>
                <p className="dua-card-translation">
                  Master authentic Tasbih, Tahmid, Tahlil, morning/evening Adhkar, and post-Salah remembrances step by step.
                </p>
              </div>
              <div className="dua-card-footer">
                <span className="source-label">{memorizedZikrCount} memorized</span>
                <span className="authenticity-tag">Browse Zikr →</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Revision Queue */}
      <section className="mem-section" aria-label="Revision queue">
        <div className="mem-section-head">
          <h2 className="mem-section-title">Revision Queue ({dueItems.length})</h2>
        </div>
        {dueItems.length === 0 ? (
          <div className="mem-empty-state">
            No items are currently due for revision. Practice any Dua or Zikr and rate it to schedule smart reviews.
          </div>
        ) : (
          <ul className="dua-grid">
            {dueItems.slice(0, 8).map((p) => {
              const item = getMemorizableById(p.kind, p.id)
              if (!item) return null
              return (
                <li key={`${p.kind}-${p.id}`} className="dua-card">
                  <div>
                    <div className="ayah-card-meta">
                      <span className="mem-badge mem-badge-due">Due Now</span>
                      <span className="source-label">{p.kind === 'dua' ? 'Dua' : 'Zikr'}</span>
                    </div>
                    <h3 className="dua-card-title" style={{ marginTop: 10 }}>
                      {item.title}
                    </h3>
                    <p className="source-label">{item.source}</p>
                  </div>
                  <div className="dua-card-footer">
                    <span className="source-label">Last: {formatShortDate(p.lastReviewedAt)}</span>
                    <Link to={`/memorize/${p.kind}/${p.id}`} className="mem-btn mem-btn-primary">
                      Review →
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Recent Progress */}
      {recentProgress.length > 0 && (
        <section className="mem-section" aria-label="Recent memorization progress">
          <div className="mem-section-head">
            <h2 className="mem-section-title">Recent Progress</h2>
          </div>
          <ul className="dua-grid">
            {recentProgress.map((p) => {
              const item = getMemorizableById(p.kind, p.id)
              if (!item) return null
              return (
                <li key={`${p.kind}-${p.id}`} className="dua-card">
                  <div>
                    <div className="ayah-card-meta">
                      <span className={`mem-badge ${p.memorized ? 'mem-badge-memorized' : 'mem-badge-learning'}`}>
                        {p.memorized ? 'Memorized' : 'Learning'}
                      </span>
                      <span className="source-label">{p.methodsCompleted.length} / 5 methods</span>
                    </div>
                    <h3 className="dua-card-title" style={{ marginTop: 10 }}>
                      {item.title}
                    </h3>
                  </div>
                  <div className="dua-card-footer">
                    <span className="source-label">Next: {formatShortDate(p.nextReviewAt)}</span>
                    <Link to={`/memorize/${p.kind}/${p.id}`} className="authenticity-tag">
                      Open →
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <IslamicQuoteBanner
        icon={<SparkleIcon />}
        quote="And We have certainly made the Qur’an easy for remembrance, so is there any who will remember?"
        reference="Qur’an 54:17"
      />
    </IslamicPageBackground>
  )
}

export default MemorizationHomeView
