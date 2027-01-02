import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { DuaHadithCategory, DuaHadithEntry, DuaHadithTopic } from '@/@types/quran'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { DUA_HADITH_CATALOG } from '@/data/duaHadithCatalog'
import { completeReadingSession } from '@/services/readingTrackerApi'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import { toggleEntryBookmark } from '@/store/slices/base/studySlice'
import { cn } from '@/utils/classNames'
import {
  QURAN_RECITERS,
  getQuranAudioTracksForItem,
  useQuranAudioPlayer,
} from '@/views/memorize/quranAudioHelper'

const TOPICS: DuaHadithTopic[] = [
  'Forgiveness and Repentance',
  'Guidance and Strength in Faith',
  'Protection from Evil and Harm',
  'Knowledge, Wisdom and Success',
  'Rizq, Wealth and Blessings',
  'Parents, Family and Children',
  'Health, Healing and Well-being',
  'Anxiety, Difficulties and Patience',
  'Jannah, Hereafter and Protection from Hellfire',
  'Daily Life and General Needs',
  'Additional Duas for Faith, Mercy and the Hereafter',
  "Further Supplications from the Qur'an",
  "Additional Qur'anic Supplications",
  'Knowledge',
  'Patience',
  'Gratitude',
  'Forgiveness',
  'Daily Remembrance',
  'Character',
]

export function DuaHadithView() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const userEmail = useAppSelector((state) => state.auth.user?.email)
  const userId = signedIn ? userEmail || 'authenticated-user' : ''
  const { key: locationKey } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawCategory = searchParams.get('category')
  const urlCategory: 'all' | DuaHadithCategory | 'saved' =
    rawCategory === 'dua' || rawCategory === 'hadith' || rawCategory === 'saved'
      ? rawCategory
      : 'all'

  const [categoryFilter, setCategoryFilter] = useState<'all' | DuaHadithCategory | 'saved'>(
    urlCategory,
  )
  const [selectedTopic, setSelectedTopic] = useState<DuaHadithTopic | null>(null)
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({})
  const [trackerNotice, setTrackerNotice] = useState<string | null>(null)
  const { playingId, reciter, setReciter, toggleItem: toggleAudio } = useQuranAudioPlayer()

  const handleMarkCompleted = async (item: DuaHadithEntry) => {
    if (!signedIn) {
      navigate('/login', { state: { from: { pathname: '/duas' } } })
      return
    }
    try {
      const res = await completeReadingSession(userId, {
        content_id: item.id,
        content_title: item.title,
        content_category: item.topic,
        content_type: 'dua',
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

  useEffect(() => {
    setCategoryFilter(urlCategory)
    setSelectedTopic(null)
  }, [urlCategory, locationKey])

  const duaSavedIds = useMemo(
    () => bookmarkedIds.filter((id) => !id.startsWith('zikr-')),
    [bookmarkedIds],
  )

  const baseItems = useMemo(() => {
    return DUA_HADITH_CATALOG.filter((item) => {
      if (categoryFilter === 'saved') return duaSavedIds.includes(item.id)
      if (categoryFilter === 'dua' || categoryFilter === 'hadith') {
        return item.category === categoryFilter
      }
      return true
    })
  }, [categoryFilter, duaSavedIds])

  const categorySummaries = useMemo(() => {
    const q = search.trim().toLowerCase()
    const counts = new Map<DuaHadithTopic, { total: number; duas: number; hadiths: number }>()
    for (const item of baseItems) {
      const prev = counts.get(item.topic) ?? { total: 0, duas: 0, hadiths: 0 }
      counts.set(item.topic, {
        total: prev.total + 1,
        duas: prev.duas + (item.category === 'dua' ? 1 : 0),
        hadiths: prev.hadiths + (item.category === 'hadith' ? 1 : 0),
      })
    }

    const orderedTopics = [
      ...TOPICS.filter((t) => counts.has(t)),
      ...Array.from(counts.keys()).filter((t) => !TOPICS.includes(t)),
    ]

    return orderedTopics
      .map((topic) => ({
        topic,
        ...counts.get(topic)!,
      }))
      .filter((entry) => !q || entry.topic.toLowerCase().includes(q))
  }, [baseItems, search])

  const filteredItems = useMemo(() => {
    if (!selectedTopic && categoryFilter !== 'saved' && !search.trim()) return []
    const q = search.trim().toLowerCase()
    return baseItems.filter((item) => {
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
  }, [baseItems, categoryFilter, search, selectedTopic])

  const isDetailsView = selectedTopic !== null || categoryFilter === 'saved'

  const resetFilters = () => {
    setCategoryFilter('all')
    setSelectedTopic(null)
    setSearch('')
    setSearchParams({}, { replace: true })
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

  const backPillClass =
    'inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-all hover:bg-white'

  const renderDuaCard = (item: DuaHadithEntry, index: number) => {
    const saved = bookmarkedIds.includes(item.id)
    const hasAudio = getQuranAudioTracksForItem(item, reciter).length > 0
    const isPlaying = playingId === item.id
    return (
      <li
        key={item.id}
        className="dua-card"
        style={{
          cursor: hasAudio ? 'pointer' : undefined,
          borderColor: isPlaying ? 'rgba(15, 61, 46, 0.55)' : undefined,
        }}
        onClick={hasAudio ? () => toggleAudio(item.id, item) : undefined}
      >
        <div className="ayah-card-meta">
          <span className="ayah-ref-pill">
            {index + 1}. {item.category === 'dua' ? 'Dua' : 'Hadith'} · {item.topic}
            {item.recommendedCount ? ` · ×${item.recommendedCount}` : ''}
          </span>
          <div className="ayah-card-actions">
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
            {item.source}
            {hasAudio ? ' · Tap card to listen' : ''}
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
            className={backPillClass}
            onClick={() => {
              setSelectedTopic(null)
              if (categoryFilter === 'saved') {
                setCategoryFilter('all')
                setSearchParams({}, { replace: true })
              }
              setSearch('')
            }}
          >
            <span aria-hidden="true">←</span>
            <span>Back to Categories</span>
          </button>
        ) : (
          <Link to="/get-started" className="mushaf-back-btn" aria-label="Back to Explore">
            <span className="mushaf-back-arrow" aria-hidden="true">←</span>
            <span className="mushaf-back-label">Back to Explore</span>
          </Link>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Link to="/reading-tracker" className="topbar-secondary-link">
            My Reading Tracker ↗
          </Link>
          <Link to="/memorize/duas" className="topbar-secondary-link">
            Memorize Duas ↗
          </Link>
          <Link to="/zikr" className="topbar-secondary-link">
            Open Zikr ↗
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
            {selectedTopic ? 'Duas Category' : 'Sunnah & Supplications'}
          </p>
          <h1 className="subpage-title">
            {selectedTopic ? (
              selectedTopic
            ) : categoryFilter === 'saved' ? (
              <>
                Saved <em>Duas</em>
              </>
            ) : (
              <>
                Authentic <em>Duas</em>
              </>
            )}
          </h1>
          <p className="tool-meta">
            {selectedTopic
              ? `Showing ${filteredItems.length} authentic ${filteredItems.length === 1 ? 'entry' : 'entries'} in this category.`
              : 'Choose a category to browse source-cited Qur’anic supplications and Prophetic narrations.'}
          </p>
        </div>
      </header>

      <section className="filter-toolbar" aria-label="Filter Duas collection">
        <div className="pill-toggle-group no-scrollbar" role="tablist" aria-label="Collection category">
          {[
            { id: 'all', label: `All (${DUA_HADITH_CATALOG.length})` },
            { id: 'dua', label: 'Duas' },
            { id: 'hadith', label: 'Sahih Hadith' },
            { id: 'saved', label: `Saved (${duaSavedIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={categoryFilter === tab.id}
              className={cn('pill-btn', categoryFilter === tab.id && 'is-active')}
              onClick={() => {
                setCategoryFilter(tab.id as typeof categoryFilter)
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
              : 'Search categories or any dua (e.g. Bukhari, patience)…'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search Duas"
        />
      </section>

      {!isDetailsView ? (
        <>
          {categorySummaries.length === 0 && filteredItems.length === 0 ? (
            <div className="state-card">
              <h2>No categories or duas match “{search}”</h2>
              <p>Try clearing your search term to see all categories.</p>
              <button type="button" className="solid-btn-inline" onClick={resetFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {categorySummaries.length > 0 && (
                <ul className="dua-grid" aria-label="Dua categories">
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
                          <span className="source-label">
                            {cat.duas > 0 ? `${cat.duas} Duas` : ''}
                            {cat.duas > 0 && cat.hadiths > 0 ? ' · ' : ''}
                            {cat.hadiths > 0 ? `${cat.hadiths} Hadith` : ''}
                          </span>
                          <span className="authenticity-tag">Open →</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {search.trim() && filteredItems.length > 0 && (
                <section style={{ marginTop: 28 }} aria-label="Matching Duas">
                  <p className="tool-status-banner">
                    Matching Duas ({filteredItems.length})
                  </p>
                  <ul className="dua-grid" style={{ gridTemplateColumns: '1fr' }}>
                    {filteredItems.map(renderDuaCard)}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      ) : filteredItems.length === 0 ? (
        <div className="state-card">
          <h2>No entries match these filters</h2>
          <p>Try clearing your search term or going back to all categories.</p>
          <button
            type="button"
            className="solid-btn-inline"
            onClick={() => {
              setSelectedTopic(null)
              setSearch('')
            }}
          >
            Back to Categories
          </button>
        </div>
      ) : (
        <ul className="dua-grid" style={{ gridTemplateColumns: '1fr' }}>
          {filteredItems.map(renderDuaCard)}
        </ul>
      )}
    </SubpageLayout>
  )
}

export default DuaHadithView
