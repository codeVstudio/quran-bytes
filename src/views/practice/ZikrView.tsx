import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArchIcon,
  IslamicCategoryCard,
  IslamicPageBackground,
  IslamicPageHeader,
  IslamicQuoteBanner,
  IslamicSearchBar,
  getZikrOrnament,
} from '@/components/islamic'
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

function getZikrTopicDescription(topic: string): string {
  const t = topic.toLowerCase()
  if (t.includes('after-prayer')) return 'Prophetic 33 / 33 / 34 tasbih after salah.'
  if (t.includes('tasbih') || t.includes('tahmid')) return 'Simple and powerful words of praise.'
  if (t.includes('tahlil') || t.includes('takbir')) return 'Affirming Allah’s oneness and greatness.'
  if (t.includes('istighfar')) return 'Seeking forgiveness and returning to Allah.'
  if (t.includes('comprehensive')) return 'Beloved phrases heavy on the scales.'
  if (t.includes('morning') || t.includes('evening')) return 'Adhkar for daily protection and peace.'
  if (t.includes('everyday') || t.includes('daily life')) return 'Remembrance for everyday moments.'
  if (t.includes('sleep') || t.includes('night')) return 'Tranquil adhkar before resting.'
  if (t.includes('masjid') || t.includes('adhan')) return 'Sunnah words for the mosque and call.'
  if (t.includes('salah') || t.includes('prayer')) return 'Remembrance inside and around prayer.'
  if (t.includes('protection')) return 'Zikr for safety, refuge, and ease.'
  if (t.includes('travel')) return 'Supplications for journeys and safar.'
  if (t.includes('weather') || t.includes('nature')) return 'Remembrance for rain, wind, and thunder.'
  if (t.includes('food')) return 'Gratitude and blessings around meals.'
  if (t.includes('social') || t.includes('gathering')) return 'Kindness and expiation in gatherings.'
  if (t.includes('illness') || t.includes('healing')) return 'Words of comfort and shifa.'
  if (t.includes('calamity') || t.includes('resilience')) return 'Steadfastness during tests and loss.'
  if (t.includes('numeric')) return 'Reward-rich daily counts from Sahih Hadith.'
  return 'Additional authentic adhkar and remembrance.'
}

export function ZikrView() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const bookmarkedIds = useAppSelector((state) => state.study.bookmarkedEntries)
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const userEmail = useAppSelector((state) => state.auth.user.email)
  const userId = signedIn && userEmail ? userEmail.trim().toLowerCase() : ''
  const { playingId, reciter, setReciter, toggleItem: toggleAudio } = useQuranAudioPlayer()
  const [selectedTopic, setSelectedTopic] = useState<ZikrTopic | null>(null)
  const [tabFilter, setTabFilter] = useState<'all' | 'saved'>('all')
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({})
  const [counts, setCounts] = useState<Record<string, number>>({})

  const savedZikrIds = useMemo(
    () => bookmarkedIds.filter((id) => id.startsWith('zikr-')),
    [bookmarkedIds],
  )

  const baseItems = useMemo(() => {
    return ZIKR_CATALOG.filter((item) => {
      if (tabFilter === 'saved') return savedZikrIds.includes(item.id)
      return true
    })
  }, [tabFilter, savedZikrIds])

  const categorySummaries = useMemo(() => {
    const q = search.trim().toLowerCase()
    const countMap = new Map<ZikrTopic, number>()
    for (const item of baseItems) {
      countMap.set(item.topic, (countMap.get(item.topic) ?? 0) + 1)
    }

    const orderedTopics = ZIKR_TOPICS.filter(
      (t): t is ZikrTopic => t !== 'All' && countMap.has(t),
    )

    return orderedTopics
      .map((topic) => ({ topic, total: countMap.get(topic) ?? 0 }))
      .filter((entry) => !q || entry.topic.toLowerCase().includes(q))
  }, [baseItems, search])

  const filteredItems = useMemo(() => {
    if (!selectedTopic && tabFilter !== 'saved' && !search.trim()) return []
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
  }, [baseItems, tabFilter, search, selectedTopic])

  const isDetailsView = selectedTopic !== null || tabFilter === 'saved'

  const resetFilters = () => {
    setSelectedTopic(null)
    setTabFilter('all')
    setSearch('')
  }

  const incrementCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }))
  }

  const resetCount = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }))
  }

  const handleMarkCompleted = async (item: ZikrEntry) => {
    if (!userId) {
      navigate('/login')
      return
    }
    const res = await completeReadingSession(userId, {
      content_id: item.id,
      content_title: item.title,
      content_category: item.topic,
      content_type: 'zikr',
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

  const renderZikrCard = (item: ZikrEntry, index: number) => {
    const saved = bookmarkedIds.includes(item.id)
    const currentCount = counts[item.id] ?? 0
    const target = item.recommendedCount
    const isComplete = Boolean(target && currentCount >= target)
    const hasAudio = getQuranAudioTracksForItem(item).length > 0
    const isPlaying = playingId === item.id

    return (
      <li
        key={item.id}
        className={cn(
          'islamic-entry-card cursor-pointer select-none touch-manipulation',
          isPlaying && 'is-playing',
        )}
        onClick={() => incrementCount(item.id)}
        title="Tap anywhere on this card to count"
      >
        <span className="islamic-card-ornament" aria-hidden="true">
          {getZikrOrnament(item.topic)}
        </span>

        <div className="islamic-entry-num-col">
          <span className="islamic-entry-num">{index + 1}</span>
        </div>

        <div className="islamic-entry-main">
          <span className="islamic-entry-kicker">Zikr · {item.topic}</span>
          <h2 className="islamic-entry-title">{item.title}</h2>
          <p className="arabic islamic-entry-arabic" lang="ar" dir="rtl">
            {item.arabic}
          </p>
          <p className="islamic-entry-translit">{item.transliteration}</p>
          <p className="islamic-entry-translation">{item.translation}</p>

          <div className="islamic-entry-footer">
            <span>
              {item.source} · Tap card to count
              {hasAudio ? ' · Audio available' : ' · Audio unavailable for this narration'}
            </span>
            <span className="authenticity-tag">{item.authenticity}</span>
          </div>
        </div>

        <div className="islamic-entry-actions">
          <button
            type="button"
            className={cn('mini-action-btn', isComplete && 'is-saved')}
            onClick={(e) => {
              e.stopPropagation()
              incrementCount(item.id)
            }}
            aria-label={`Count ${item.title}. Current count ${currentCount}${target ? ` of ${target}` : ''}`}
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
            title={userId ? 'Record this Zikr as completed' : 'Sign in to track your reading'}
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
        kicker={selectedTopic ? 'Zikr Category' : 'Zikr & Adhkar'}
        title={
          selectedTopic ? (
            selectedTopic
          ) : tabFilter === 'saved' ? (
            <>
              Saved <em>Zikr</em>
            </>
          ) : (
            'Zikr & Adhkar'
          )
        }
        subtitle={
          selectedTopic
            ? `Showing ${filteredItems.length} authentic ${filteredItems.length === 1 ? 'remembrance' : 'remembrances'} with interactive counters.`
            : 'Remember Allah always — with authentic Zikr and Adhkar.'
        }
        backLabel={isDetailsView ? 'Back to Categories' : 'Back to Explore'}
        backTo="/get-started"
        onBack={
          isDetailsView
            ? () => {
                setSelectedTopic(null)
                setTabFilter('all')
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

      <section className="islamic-toolbar" aria-label="Search and filter Zikr">
        <IslamicSearchBar
          value={search}
          onChange={setSearch}
          placeholder={
            isDetailsView ? 'Search within this category…' : 'Search Zikr…'
          }
          ariaLabel="Search Zikr and Adhkar"
        />

        <div className="islamic-pill-group" role="tablist" aria-label="Zikr view filter">
          {[
            { id: 'all', label: `All Zikr (${ZIKR_CATALOG.length})` },
            { id: 'saved', label: `Saved (${savedZikrIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tabFilter === tab.id}
              className={cn('islamic-filter-pill', tabFilter === tab.id && 'is-active')}
              onClick={() => {
                setTabFilter(tab.id as 'all' | 'saved')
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
              <h2>No Zikr categories match “{search}”</h2>
              <p>Try clearing your search term to see all categories.</p>
              <button type="button" className="solid-btn-inline" onClick={resetFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {categorySummaries.length > 0 && (
                <ul className="islamic-cat-grid" aria-label="Zikr categories">
                  {categorySummaries.map((cat, idx) => (
                    <IslamicCategoryCard
                      key={cat.topic}
                      ornament={getZikrOrnament(cat.topic)}
                      title={`${idx + 1}. ${cat.topic}`}
                      description={getZikrTopicDescription(cat.topic)}
                      countLabel={`${cat.total} ${cat.total === 1 ? 'Item' : 'Items'}`}
                      onClick={() => {
                        setSelectedTopic(cat.topic)
                        setSearch('')
                      }}
                    />
                  ))}
                </ul>
              )}

              {search.trim() && filteredItems.length > 0 && (
                <section style={{ marginTop: 28 }} aria-label="Matching Zikr">
                  <p className="tool-status-banner">Matching Zikr ({filteredItems.length})</p>
                  <ul className="islamic-entry-list">{filteredItems.map(renderZikrCard)}</ul>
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
        <ul className="islamic-entry-list">{filteredItems.map(renderZikrCard)}</ul>
      )}

      <IslamicQuoteBanner
        icon={<ArchIcon />}
        quote="Indeed, in the remembrance of Allah do hearts find rest."
        reference="Qur’an 13:28"
      />
    </IslamicPageBackground>
  )
}

export default ZikrView
