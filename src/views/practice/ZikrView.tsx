import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { ZIKR_CATALOG, ZIKR_TOPICS, type ZikrTopic } from '@/data/zikrCatalog'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import { toggleEntryBookmark } from '@/store/slices/base/studySlice'
import { cn } from '@/utils/classNames'

export function ZikrView() {
  const dispatch = useAppDispatch()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)

  const [tabFilter, setTabFilter] = useState<'all' | 'saved'>('all')
  const [topicFilter, setTopicFilter] = useState<'All' | ZikrTopic>('All')
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ZIKR_CATALOG.filter((item) => {
      if (tabFilter === 'saved' && !bookmarkedIds.includes(item.id)) return false
      if (topicFilter !== 'All' && item.topic !== topicFilter) return false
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
  }, [bookmarkedIds, search, tabFilter, topicFilter])

  const resetFilters = () => {
    setTabFilter('all')
    setTopicFilter('All')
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
  }

  const resetCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }))
  }

  return (
    <SubpageLayout shellClassName="dua-hadith-shell">
      <div className="subpage-topbar">
        <Link to="/get-started" className="back-link">
          <span aria-hidden="true">←</span> Back to Explore
        </Link>
        <Link to="/dua-hadith" className="topbar-secondary-link">
          Open Dua &amp; Hadith ↗
        </Link>
      </div>

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">Daily Remembrance</p>
          <h1 className="subpage-title">
            Authentic <em>Zikr &amp; Adhkar</em>
          </h1>
          <p className="tool-meta">
            Tasbih, Tahmid, Tahlil, Istighfar, and Prophetic remembrances with interactive counters.
          </p>
        </div>
      </header>

      <section className="filter-toolbar" aria-label="Filter Zikr collection">
        <div className="pill-toggle-group" role="tablist" aria-label="Zikr view filter">
          {[
            { id: 'all', label: `All Zikr (${ZIKR_CATALOG.length})` },
            { id: 'saved', label: `Saved (${bookmarkedIds.filter((id) => id.startsWith('zikr-')).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tabFilter === tab.id}
              className={cn('pill-btn', tabFilter === tab.id && 'is-active')}
              onClick={() => setTabFilter(tab.id as 'all' | 'saved')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="editorial-search"
          placeholder="Search zikr, Arabic, transliteration, or reference…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search Zikr and Adhkar"
        />
      </section>

      <div className="topic-chip-row" aria-label="Filter by Zikr category">
        {ZIKR_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            className={cn('topic-chip', topicFilter === topic && 'is-active')}
            onClick={() => setTopicFilter(topic)}
          >
            {topic}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="state-card">
          <h2>No Zikr entries match these filters</h2>
          <p>Try clearing your search term or switching back to all categories.</p>
          <button type="button" className="solid-btn-inline" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <ul className="dua-grid">
          {filtered.map((item) => {
            const saved = bookmarkedIds.includes(item.id)
            const currentCount = counts[item.id] ?? 0
            const target = item.recommendedCount
            return (
              <li key={item.id} className="dua-card">
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">
                    Zikr · {item.topic}
                  </span>
                  <div className="ayah-card-actions">
                    <button
                      type="button"
                      className={cn(
                        'mini-action-btn',
                        target && currentCount >= target && 'is-saved',
                      )}
                      onClick={() => incrementCount(item.id)}
                      title="Tap to count recitation"
                    >
                      {target ? `Count ${currentCount}/${target}` : `Count ${currentCount}`}
                    </button>
                    {currentCount > 0 && (
                      <button
                        type="button"
                        className="mini-action-btn"
                        onClick={() => resetCount(item.id)}
                        title="Reset counter"
                      >
                        Reset
                      </button>
                    )}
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
      )}
    </SubpageLayout>
  )
}

export default ZikrView
