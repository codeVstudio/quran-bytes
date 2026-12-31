import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { DuaHadithCategory, DuaHadithEntry, DuaHadithTopic } from '@/@types/quran'
import {
  IslamicCategoryCard,
  IslamicPageBackground,
  IslamicPageHeader,
  IslamicQuoteBanner,
  IslamicSearchBar,
  OpenBookIcon,
  getDuaOrnament,
} from '@/components/islamic'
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

function getTopicDescription(topic: string, duas: number, hadiths: number): string {
  const t = topic.toLowerCase()
  if (t.includes('forgive') || t.includes('repent')) return 'Seeking pardon, mercy, and sincere tawbah.'
  if (t.includes('guidance') || t.includes('faith')) return 'Steadfastness, iman, and a guided heart.'
  if (t.includes('protect') || t.includes('evil')) return 'Refuge from harm, trials, and anxiety.'
  if (t.includes('knowledge') || t.includes('wisdom')) return 'Beneficial knowledge, clarity, and success.'
  if (t.includes('rizq') || t.includes('wealth')) return 'Lawful provision, barakah, and contentment.'
  if (t.includes('parent') || t.includes('family')) return 'Prayers for parents, spouses, and offspring.'
  if (t.includes('health') || t.includes('heal')) return 'Wellness, shifa, and sound body and heart.'
  if (t.includes('anxiety') || t.includes('difficult') || t.includes('patience')) {
    return 'Calmness, relief from distress, and sabr.'
  }
  if (t.includes('jannah') || t.includes('hereafter')) return 'Paradise, mercy, and safety from the Fire.'
  if (t.includes('gratitude')) return 'Thankfulness for Allah’s countless favors.'
  if (t.includes('character')) return 'Prophetic manners, mercy, and humility.'
  if (t.includes('daily') || t.includes('remembrance')) return 'Essential supplications for everyday life.'
  if (duas > 0 && hadiths > 0) return 'Qur’anic supplications and Prophetic narrations.'
  if (hadiths > 0) return 'Authentic narrations from Sahih collections.'
  return 'Source-cited Qur’anic supplications.'
}

export function DuaHadithView() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const userEmail = useAppSelector((state) => state.auth.user.email)
  const userId = signedIn && userEmail ? userEmail.trim().toLowerCase() : ''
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
  const { playingId, reciter, setReciter, toggleItem: toggleAudio } = useQuranAudioPlayer()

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

  const handleMarkCompleted = async (item: DuaHadithEntry) => {
    if (!userId) {
      navigate('/login')
      return
    }
    const res = await completeReadingSession(userId, {
      content_id: item.id,
      content_title: item.title,
      content_category: item.topic,
      content_type: 'dua',
    })
    if (!res.deduplicated) {
      setCompletedIds((prev) => ({ ...prev, [item.id]: true }))
      setTimeout(() => setCompletedIds((prev) => ({ ...prev, [item.id]: false })), 2200)
    }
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

  const renderDuaCard = (item: DuaHadithEntry, index: number) => {
    const saved = bookmarkedIds.includes(item.id)
    const hasAudio = getQuranAudioTracksForItem(item).length > 0
    const isPlaying = playingId === item.id
    return (
      <li
        key={item.id}
        className={cn(
          'islamic-entry-card',
          hasAudio && 'cursor-pointer',
          isPlaying && 'is-playing',
        )}
        onClick={hasAudio ? () => toggleAudio(item.id, item) : undefined}
      >
        <span className="islamic-card-ornament" aria-hidden="true">
          {getDuaOrnament(item.topic)}
        </span>

        <div className="islamic-entry-num-col">
          <span className="islamic-entry-num">{index + 1}</span>
        </div>

        <div className="islamic-entry-main">
          <span className="islamic-entry-kicker">
            {item.category === 'dua' ? 'Dua' : 'Hadith'} · {item.topic}
          </span>
          <h2 className="islamic-entry-title">{item.title}</h2>
          <p className="arabic islamic-entry-arabic" lang="ar" dir="rtl">
            {item.arabic}
          </p>
          <p className="islamic-entry-translit">{item.transliteration}</p>
          <p className="islamic-entry-translation">{item.translation}</p>

          <div className="islamic-entry-footer">
            <span>
              {item.source}
              {hasAudio ? ' · Tap card to listen' : ' · Audio unavailable for this narration'}
            </span>
            <span className="authenticity-tag">{item.authenticity}</span>
          </div>
        </div>

        <div className="islamic-entry-actions">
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
            title={userId ? 'Record this Dua as completed' : 'Sign in to track your reading'}
          >
            {completedIds[item.id] ? 'Completed ✓' : 'Mark as Completed ✓'}
          </button>
        </div>
      </li>
    )
  }

  return (
    <IslamicPageBackground>
      <IslamicPageHeader
        kicker={selectedTopic ? 'Duas Category' : 'Duas & Hadith'}
        title={
          selectedTopic ? (
            selectedTopic
          ) : categoryFilter === 'saved' ? (
            <>
              Saved <em>Duas</em>
            </>
          ) : (
            'Duas'
          )
        }
        subtitle={
          selectedTopic
            ? `Showing ${filteredItems.length} authentic ${filteredItems.length === 1 ? 'entry' : 'entries'} in this category.`
            : 'Connect with Allah through beautiful Duas from the Quran and Sunnah.'
        }
        backLabel={isDetailsView ? 'Back to Categories' : 'Back to Explore'}
        backTo="/get-started"
        onBack={
          isDetailsView
            ? () => {
                setSelectedTopic(null)
                if (categoryFilter === 'saved') {
                  setCategoryFilter('all')
                  setSearchParams({}, { replace: true })
                }
                setSearch('')
              }
            : undefined
        }
        rightAction={
          <Link to="/reading-tracker" className="islamic-secondary-pill">
            My Reading Tracker ↗
          </Link>
        }
      />

      <section className="islamic-toolbar" aria-label="Search and filter Duas">
        <IslamicSearchBar
          value={search}
          onChange={setSearch}
          placeholder={
            isDetailsView ? 'Search within this category…' : 'Search Duas…'
          }
          ariaLabel="Search Duas"
        />

        <div className="islamic-pill-group" role="tablist" aria-label="Collection category">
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
              className={cn('islamic-filter-pill', categoryFilter === tab.id && 'is-active')}
              onClick={() => {
                setCategoryFilter(tab.id as typeof categoryFilter)
                if (tab.id !== 'saved') setSelectedTopic(null)
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="islamic-pill-group" role="group" aria-label="Qur'an reciter">
          {QURAN_RECITERS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={cn('islamic-filter-pill', reciter === r.id && 'is-active')}
              onClick={() => setReciter(r.id)}
              title={`Reciter: ${r.label}`}
            >
              {r.shortLabel}
            </button>
          ))}
        </div>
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
                <ul className="islamic-cat-grid" aria-label="Dua categories">
                  {categorySummaries.map((cat, idx) => (
                    <IslamicCategoryCard
                      key={cat.topic}
                      ornament={getDuaOrnament(cat.topic)}
                      title={`${idx + 1}. ${cat.topic}`}
                      description={getTopicDescription(cat.topic, cat.duas, cat.hadiths)}
                      countLabel={`${cat.total} ${cat.total === 1 ? 'Entry' : 'Entries'}`}
                      onClick={() => {
                        setSelectedTopic(cat.topic)
                        setSearch('')
                      }}
                    />
                  ))}
                </ul>
              )}

              {search.trim() && filteredItems.length > 0 && (
                <section style={{ marginTop: 28 }} aria-label="Matching Duas">
                  <p className="tool-status-banner">Matching Duas ({filteredItems.length})</p>
                  <ul className="islamic-entry-list">{filteredItems.map(renderDuaCard)}</ul>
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
        <ul className="islamic-entry-list">{filteredItems.map(renderDuaCard)}</ul>
      )}

      <IslamicQuoteBanner
        icon={<OpenBookIcon />}
        quote="And your Lord says, ‘Call upon Me; I will respond to you.’"
        reference="Qur’an 40:60"
      />
    </IslamicPageBackground>
  )
}

export default DuaHadithView
