import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { ZIKR_CATALOG, ZIKR_TOPICS, type ZikrEntry, type ZikrTopic } from '@/data/zikrCatalog'
import { completeReadingSession } from '@/services/readingTrackerApi'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import { toggleEntryBookmark } from '@/store/slices/base/studySlice'
import { cn } from '@/utils/classNames'
import {
  QURAN_RECITERS,
  getQuranAudioTracksForItem,
  useQuranAudioPlayer,
} from '@/views/memorize/quranAudioHelper'

export function ZikrView() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const userEmail = useAppSelector((state) => state.auth.user?.email)
  const userId = signedIn ? userEmail || 'authenticated-user' : ''

  const [tabFilter, setTabFilter] = useState<'all' | 'saved'>('all')
  const [selectedTopic, setSelectedTopic] = useState<ZikrTopic | null>(null)
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({})
  const [trackerNotice, setTrackerNotice] = useState<string | null>(null)
  const { playingId, reciter, setReciter, toggleItem: toggleAudio } = useQuranAudioPlayer()

  const handleMarkCompleted = async (item: ZikrEntry) => {
    if (!signedIn) {
      navigate('/login', { state: { from: { pathname: '/zikr' } } })
      return
    }
    try {
      const res = await completeReadingSession(userId, {
        content_id: item.id,
        content_title: item.title,
        content_category: item.topic,
        content_type: 'zikr',
      })
      setCompletedIds((prev) => ({ ...prev, [item.id]: true }))
      setTrackerNotice(
        res.deduplicated
          ? `"${item.title}" was already recorded just now.`
          : `Marked "${item.title}" as completed ✓`,
      )
      setTimeout(() => setTrackerNotice(null), 3500)
    } catch {
      setTrackerNotice('Could not save completion. Please try again.')
    }
  }

  const savedZikrIds = useMemo(
    () => bookmarkedIds.filter((id) => id.startsWith('zikr-')),
    [bookmarkedIds],
  )

  const categorySummaries = useMemo(() => {
    const q = search.trim().toLowerCase()
    const countsMap = new Map<ZikrTopic, number>()
    for (const item of ZIKR_CATALOG) {
      countsMap.set(item.topic, (countsMap.get(item.topic) ?? 0) + 1)
    }

    return ZIKR_TOPICS.filter((t): t is ZikrTopic => t !== 'All' && countsMap.has(t))
      .map((topic) => ({
        topic,
        total: countsMap.get(topic)!,
      }))
      .filter((entry) => !q || entry.topic.toLowerCase().includes(q))
  }, [search])

  const filteredItems = useMemo(() => {
    if (!selectedTopic && tabFilter !== 'saved' && !search.trim()) return []
    const q = search.trim().toLowerCase()
    return ZIKR_CATALOG.filter((item) => {
      if (tabFilter === 'saved' && !savedZikrIds.includes(item.id)) return false
      if (selectedTopic && item.topic !== selectedTopic) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.arabic.includes(q)
      )
    })
  }, [savedZikrIds, search, selectedTopic, tabFilter])

  const isDetailsView = selectedTopic !== null || tabFilter === 'saved'

  const resetFilters = () => {
    setTabFilter('all')
    setSelectedTopic(null)
    setSearch('')
  }

  const handleCopy = async (
    id: string,
    title: string,
    arabic: string,
    translation: string,
    source: string,
  ) => {
    try {
      await navigator.clipboard.writeText(`${title}\n${arabic}\n${translation}\n[${source}]`)
      setCopiedId(id)
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500)
    } catch {
      /* Ignore clipboard errors */
    }
  }

  const incrementCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }))
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12)
      } catch {
        /* Ignore if vibration blocked */
      }
    }
  }

  const resetCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }))
  }

  const renderZikrCard = (item: (typeof ZIKR_CATALOG)[number], index: number) => {
    const saved = bookmarkedIds.includes(item.id)
    const currentCount = counts[item.id] ?? 0
    const target = item.recommendedCount
    const isComplete = Boolean(target && currentCount >= target)
    const hasAudio = getQuranAudioTracksForItem(item, reciter).length > 0
    const isPlaying = playingId === item.id
    return (
      <li
        key={item.id}
        className="dua-card"
        style={{
          cursor: 'pointer',
          touchAction: 'manipulation',
          userSelect: 'none',
          WebkitTapHighlightColor: 'transparent',
          borderColor: isComplete ? 'rgba(15, 61, 46, 0.55)' : undefined,
        }}
        onClick={() => incrementCount(item.id)}
        role="button"
        tabIndex={0}
        aria-label={`${item.title}. Current count ${currentCount}${target ? ` of ${target}` : ''}. Tap to count.`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            incrementCount(item.id)
          }
        }}
      >
        <div className="ayah-card-meta">
          <span className="ayah-ref-pill">
            {index + 1}. Zikr · {item.topic}
          </span>
          <div className="ayah-card-actions">
            <button
              type="button"
              className={cn(
                'mini-action-btn',
                isComplete && 'is-saved',
              )}
              onClick={(e) => {
                e.stopPropagation()
                incrementCount(item.id)
              }}
              title="Tap anywhere on card to count"
            >
              {target ? `${currentCount} / ${target}` : `Count ${currentCount}`}
            </button>
            {currentCount > 0 && (
              <button
                type="button"
                className="mini-action-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  resetCount(item.id)
                }}
                title="Reset counter"
              >
                Reset
              </button>
            )}
            {hasAudio && (
              <button
                type="button"
                className={cn('mini-action-btn', isPlaying && 'is-saved')}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleAudio(item.id, item)
                }}
                aria-pressed={isPlaying}
              >
                {isPlaying ? '❚❚ Pause' : '▶ Listen'}
              </button>
            )}
            <button
              type="button"
              className="mini-action-btn"
              onClick={(e) => {
                e.stopPropagation()
                void handleCopy(
                  item.id,
                  item.title,
                  item.arabic,
                  item.translation,
                  item.source,
                )
              }}
            >
              {copiedId === item.id ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              className={cn('mini-action-btn', saved && 'is-saved')}
              onClick={(e) => {
                e.stopPropagation()
                dispatch(toggleEntryBookmark(item.id))
              }}
              aria-pressed={saved}
            >
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              className={cn('mini-action-btn', completedIds[item.id] && 'is-saved')}
              onClick={(e) => {
                e.stopPropagation()
                void handleMarkCompleted(item)
              }}
              title="Record completed reading in My Reading Journey"
            >
              {completedIds[item.id] ? 'Completed ✓' : 'Mark as Completed ✓'}
            </button>
          </div>
        </div>

        <h2 className="dua-card-title">{item.title}</h2>
        <p className="arabic dua-card-arabic" lang="ar" dir="rtl">
          {item.arabic}
        </p>
        <p className="dua-card-translit">{item.transliteration}</p>
        <p className="dua-card-translation">{item.translation}</p>

        <div className="dua-card-footer">
          <span className="source-label">
            {item.source} · Tap card to count
            {item.sourceUrl && (
              <>
                {' · '}
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: 'var(--green)', textDecoration: 'underline' }}
                >
                  Source ↗
                </a>
              </>
            )}
          </span>
          <span className="authenticity-tag">{item.authenticity}</span>
        </div>
      </li>
    )
  }

  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      <div className="subpage-topbar">
        {isDetailsView ? (
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-all hover:bg-white"
            onClick={() => {
              setSelectedTopic(null)
              setTabFilter('all')
              setSearch('')
            }}
          >
            <span aria-hidden="true">←</span>
            <span>Back to Categories</span>
          </button>
        ) : (
          <Link
            to="/get-started"
            className="mushaf-back-btn"
            aria-label="Back to Explore"
          >
            <span className="mushaf-back-arrow" aria-hidden="true">←</span>
            <span className="mushaf-back-label">Back to Explore</span>
          </Link>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Link to="/memorize/zikr" className="topbar-secondary-link">
            Memorize Zikr ↗
          </Link>
          <Link to="/reading-tracker" className="topbar-secondary-link">
            My Reading Tracker ↗
          </Link>
        </div>
      </div>

      {trackerNotice && (
        <div
          role="status"
          style={{
            marginBottom: 12,
            padding: '10px 16px',
            borderRadius: 12,
            background: 'rgba(15, 61, 46, 0.08)',
            border: '1px solid rgba(15, 61, 46, 0.2)',
            color: '#0f3d2e',
            fontSize: '0.88rem',
            fontWeight: 500,
          }}
        >
          {trackerNotice}
        </div>
      )}

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">
            {selectedTopic ? 'Zikr Category' : 'Daily Remembrance'}
          </p>
          <h1 className="subpage-title">
            {selectedTopic ? (
              selectedTopic
            ) : tabFilter === 'saved' ? (
              <>
                Saved <em>Zikr</em>
              </>
            ) : (
              <>
                Authentic <em>Zikr &amp; Adhkar</em>
              </>
            )}
          </h1>
          <p className="tool-meta">
            {selectedTopic
              ? `Showing ${filteredItems.length} authentic ${filteredItems.length === 1 ? 'remembrance' : 'remembrances'} with interactive counters.`
              : 'Choose a category to recite Tasbih, Tahmid, Tahlil, Istighfar, and daily Adhkar.'}
          </p>
        </div>
      </header>

      <section className="filter-toolbar" aria-label="Filter Zikr collection">
        <div className="pill-toggle-group" role="tablist" aria-label="Zikr view filter">
          {[
            { id: 'all', label: `All Zikr (${ZIKR_CATALOG.length})` },
            { id: 'saved', label: `Saved (${savedZikrIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tabFilter === tab.id}
              className={cn('pill-btn', tabFilter === tab.id && 'is-active')}
              onClick={() => {
                setTabFilter(tab.id as 'all' | 'saved')
                if (tab.id !== 'saved') setSelectedTopic(null)
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="pill-toggle-group" role="group" aria-label="Qur'an reciter">
          {QURAN_RECITERS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={cn('pill-btn', reciter === r.id && 'is-active')}
              onClick={() => setReciter(r.id)}
              title={`Reciter: ${r.label}`}
            >
              {r.shortLabel}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="editorial-search"
          placeholder={
            isDetailsView
              ? 'Search within this category…'
              : 'Search categories or any zikr…'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search Zikr and Adhkar"
        />
      </section>

      {!isDetailsView ? (
        <>
          {categorySummaries.length === 0 && filteredItems.length === 0 ? (
            <div className="state-card">
              <h2>No Zikr categories match “{search}”</h2>
              <p>Try clearing your search term to see all categories.</p>
              <button type="button" className="solid-btn-inline" onClick={resetFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {categorySummaries.length > 0 && (
                <ul className="dua-grid" aria-label="Zikr categories">
                  {categorySummaries.map((cat) => (
                    <li key={cat.topic} className="dua-card">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTopic(cat.topic)
                          setSearch('')
                        }}
                        style={{
                          all: 'unset',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 12,
                          width: '100%',
                          height: '100%',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <span className="ayah-ref-pill">
                            {cat.total} {cat.total === 1 ? 'Entry' : 'Entries'}
                          </span>
                          <h2 className="dua-card-title" style={{ marginTop: 12 }}>
                            {cat.topic}
                          </h2>
                        </div>
                        <div className="dua-card-footer">
                          <span className="source-label">Interactive Counter</span>
                          <span className="authenticity-tag">Open →</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {search.trim() && filteredItems.length > 0 && (
                <section style={{ marginTop: 28 }} aria-label="Matching Zikr">
                  <p className="tool-status-banner">
                    Matching Zikr ({filteredItems.length})
                  </p>
                  <ul className="dua-grid" style={{ gridTemplateColumns: '1fr' }}>
                    {filteredItems.map(renderZikrCard)}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      ) : filteredItems.length === 0 ? (
        <div className="state-card">
          <h2>No Zikr entries match these filters</h2>
          <p>Try clearing your search term or going back to all categories.</p>
          <button
            type="button"
            className="solid-btn-inline"
            onClick={() => {
              setSelectedTopic(null)
              setTabFilter('all')
              setSearch('')
            }}
          >
            Back to Categories
          </button>
        </div>
      ) : (
        <ul className="dua-grid" style={{ gridTemplateColumns: '1fr' }}>
          {filteredItems.map(renderZikrCard)}
        </ul>
      )}
    </SubpageLayout>
  )
}

export default ZikrView
