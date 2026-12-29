import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import type { DuaHadithCategory, DuaHadithTopic } from '@/@types/quran'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { DUA_HADITH_CATALOG } from '@/data/duaHadithCatalog'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import { toggleEntryBookmark } from '@/store/slices/base/studySlice'
import { cn } from '@/utils/classNames'
import { getQuranAudioTracksForItem, useQuranAudioPlayer } from '@/views/memorize/quranAudioHelper'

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
  const dispatch = useAppDispatch()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)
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
  const { playingId, toggleItem: toggleAudio } = useQuranAudioPlayer()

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
          <Link to="/get-started" className={backPillClass}>
            <span aria-hidden="true">←</span>
            <span>Back to Explore</span>
          </Link>
        )}
        <Link to="/zikr" className="topbar-secondary-link">
          Open Zikr ↗
        </Link>
      </div>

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
                  <ul className="dua-grid">
                    {filteredItems.map((item) => {
                      const saved = bookmarkedIds.includes(item.id)
                      return (
                        <li key={item.id} className="dua-card">
                          <div className="ayah-card-meta">
                            <span className="ayah-ref-pill">
                              {item.category === 'dua' ? 'Dua' : 'Hadith'} · {item.topic}
                            </span>
                            <div className="ayah-card-actions">
                              <button
                                type="button"
                                className="mini-action-btn"
                                onClick={() =>
                                  void handleCopy(
                                    item.id,
                                    item.title,
                                    item.arabic,
                                    item.translation,
                                    item.source,
                                  )
                                }
                              >
                                {copiedId === item.id ? 'Copied' : 'Copy'}
                              </button>
                              <button
                                type="button"
                                className={cn('mini-action-btn', saved && 'is-saved')}
                                onClick={() => dispatch(toggleEntryBookmark(item.id))}
                                aria-pressed={saved}
                              >
                                {saved ? 'Saved' : 'Save'}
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
                            <span className="source-label">{item.source}</span>
                            <span className="authenticity-tag">{item.authenticity}</span>
                          </div>
                        </li>
                      )
                    })}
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
        <ul className="dua-grid">
          {filteredItems.map((item) => {
            const saved = bookmarkedIds.includes(item.id)
            const hasAudio = getQuranAudioTracksForItem(item).length > 0
            const isPlaying = playingId === item.id
            return (
              <li
                key={item.id}
                className={cn('dua-card', hasAudio && 'cursor-pointer', isPlaying && 'ring-2 ring-[#103727]/40')}
                onClick={hasAudio ? () => toggleAudio(item.id, item) : undefined}
              >
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">
                    {item.category === 'dua' ? 'Dua' : 'Hadith'} · {item.topic}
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
                  </span>
                  <span className="authenticity-tag">{item.authenticity}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </SubpageLayout>
  )
}

export default DuaHadithView
