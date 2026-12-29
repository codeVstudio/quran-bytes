import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { TRANSLATION_EDITIONS } from '@/data/quranFallback'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import {
  setLastReadSurah,
  setPreferredEdition,
  toggleAyahBookmark,
} from '@/store/slices/base/studySlice'
import { cn } from '@/utils/classNames'
import MushafBook from './components/MushafBook'
import QuranAudioPlayer, { type AudioPlayRequest } from './components/QuranAudioPlayer'
import {
  clampMushafPage,
  getJuzForPage,
  getPrimarySurahForPage,
  getSpreadPages,
  getSurahByNumber,
  MUSHAF_JUZS,
  MUSHAF_SURAHS,
  TOTAL_MUSHAF_PAGES,
} from './mushafCatalog'
import {
  fetchMushafPageVerses,
  searchMushaf,
  type MushafPageData,
  type MushafPageVerse,
  type MushafSearchResult,
} from './api/mushafService'
import {
  DEFAULT_MUSHAF_EDITION_ID,
  getMushafEdition,
  isValidMushafEditionId,
  MUSHAF_EDITIONS,
  type MushafEditionId,
} from './mushafEditions'
import {
  isWordInHighlight,
  tokenizeArabicWords,
  type ActiveWordHighlight,
} from './utils/arabicWordTokens'
import './readMushaf.css'

const PAGE_BOOKMARKS_KEY = 'qb_mushaf_page_bookmarks_v1'
const LAST_PAGE_KEY = 'qb_mushaf_last_page_v1'
const MUSHAF_EDITION_KEY = 'qb_mushaf_edition_v1'
const SPREAD_MIN_WIDTH = 960

function readStoredMushafEdition(): MushafEditionId {
  try {
    const raw = window.localStorage.getItem(MUSHAF_EDITION_KEY)
    return isValidMushafEditionId(raw) ? raw : DEFAULT_MUSHAF_EDITION_ID
  } catch {
    return DEFAULT_MUSHAF_EDITION_ID
  }
}

function readStoredPageBookmarks(): number[] {
  try {
    const raw = window.localStorage.getItem(PAGE_BOOKMARKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_MUSHAF_PAGES)
  } catch {
    return []
  }
}

function readStoredLastPage(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_PAGE_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return parsed >= 1 && parsed <= TOTAL_MUSHAF_PAGES ? parsed : null
  } catch {
    return null
  }
}

export function ReadQuranView() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const lastReadSurah = useAppSelector((state) => state.study.lastReadSurah)
  const bookmarkedAyahs = useAppSelector((state) => state.study.bookmarkedAyahs)
  const preferredEdition = useAppSelector((state) => state.study.preferredEdition)

  const initialPage = useMemo(() => {
    const pageParam = Number(searchParams.get('page'))
    if (pageParam >= 1 && pageParam <= TOTAL_MUSHAF_PAGES) return pageParam

    const juzParam = Number(searchParams.get('juz'))
    if (juzParam >= 1 && juzParam <= 30) {
      return MUSHAF_JUZS[juzParam - 1].startPage
    }

    const surahParam = Number(searchParams.get('surah'))
    if (surahParam >= 1 && surahParam <= 114) {
      return getSurahByNumber(surahParam).startPage
    }

    const storedPage = readStoredLastPage()
    if (storedPage) return storedPage
    if (lastReadSurah >= 1 && lastReadSurah <= 114) {
      return getSurahByNumber(lastReadSurah).startPage
    }
    return 1
  }, [lastReadSurah, searchParams])

  const [currentPage, setCurrentPage] = useState<number>(initialPage)
  const [pageInput, setPageInput] = useState<string>(String(initialPage))
  const [isSpread, setIsSpread] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= SPREAD_MIN_WIDTH : true,
  )
  const [focusMode, setFocusMode] = useState(false)
  const [showTranslation, setShowTranslation] = useState(false)
  const [bookmarksOpen, setBookmarksOpen] = useState(false)
  const [bookmarkedPages, setBookmarkedPages] = useState<number[]>(() =>
    typeof window !== 'undefined' ? readStoredPageBookmarks() : [],
  )

  const [mushafEditionId, setMushafEditionId] = useState<MushafEditionId>(() => {
    const param = searchParams.get('mushaf')
    if (isValidMushafEditionId(param)) return param
    return typeof window !== 'undefined' ? readStoredMushafEdition() : DEFAULT_MUSHAF_EDITION_ID
  })
  const activeMushaf = useMemo(() => getMushafEdition(mushafEditionId), [mushafEditionId])

  const [editionId, setEditionId] = useState<string>(preferredEdition || 'en.sahih')
  const [pageVersesMap, setPageVersesMap] = useState<Record<number, MushafPageData>>({})
  const [companionLoading, setCompanionLoading] = useState(false)
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<MushafSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const audioNonceRef = useRef(0)
  const [audioOpen, setAudioOpen] = useState(false)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [activeAyahKey, setActiveAyahKey] = useState<string | null>(null)
  const [activeWordHighlight, setActiveWordHighlight] =
    useState<ActiveWordHighlight | null>(null)
  const [audioPlayRequest, setAudioPlayRequest] = useState<AudioPlayRequest | null>(null)

  // Track responsive layout switch automatically (Desktop/Laptop/Landscape Tablet vs Portrait Tablet/Mobile)
  useEffect(() => {
    const syncViewport = () => {
      setIsSpread(window.innerWidth >= SPREAD_MIN_WIDTH)
    }
    syncViewport()
    window.addEventListener('resize', syncViewport)
    return () => window.removeEventListener('resize', syncViewport)
  }, [])

  // Sync current page -> localStorage, URL params, Redux lastReadSurah & numeric input
  const currentSurah = useMemo(() => getPrimarySurahForPage(currentPage), [currentPage])
  const currentJuz = useMemo(() => getJuzForPage(currentPage), [currentPage])
  const { rightPage, leftPage } = useMemo(() => getSpreadPages(currentPage), [currentPage])
  const visiblePages = useMemo(
    () => (isSpread ? [rightPage, leftPage] : [currentPage]),
    [currentPage, isSpread, leftPage, rightPage],
  )
  const visiblePagesRef = useRef<number[]>(visiblePages)
  visiblePagesRef.current = visiblePages

  const goToPage = useCallback(
    (targetPage: number, highlightKey?: string) => {
      const safe = clampMushafPage(targetPage)
      setCurrentPage(safe)
      setPageInput(String(safe))
      setHighlightedVerseKey(highlightKey ?? null)
      const surah = getPrimarySurahForPage(safe)
      dispatch(setLastReadSurah(surah.number))
      try {
        window.localStorage.setItem(LAST_PAGE_KEY, String(safe))
      } catch {
        // Ignore storage quota issues
      }
      setSearchParams(
        { page: String(safe), surah: String(surah.number), mushaf: mushafEditionId },
        { replace: true },
      )
    },
    [dispatch, mushafEditionId, setSearchParams],
  )

  const handleSelectMushaf = useCallback(
    (nextId: MushafEditionId) => {
      setMushafEditionId(nextId)
      try {
        window.localStorage.setItem(MUSHAF_EDITION_KEY, nextId)
      } catch {
        // Ignore storage quota issues
      }
      setSearchParams(
        {
          page: String(currentPage),
          surah: String(currentSurah.number),
          mushaf: nextId,
        },
        { replace: true },
      )
    },
    [currentPage, currentSurah.number, setSearchParams],
  )

  // Persist page bookmarks
  const handleTogglePageBookmark = useCallback((page: number) => {
    const safe = clampMushafPage(page)
    setBookmarkedPages((prev) => {
      const next = prev.includes(safe)
        ? prev.filter((item) => item !== safe)
        : [...prev, safe].sort((a, b) => a - b)
      try {
        window.localStorage.setItem(PAGE_BOOKMARKS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  // Load verse metadata / translation / audio for visible page(s) whenever needed or open
  const loadVisibleVerses = useCallback(
    async (pages: number[], edId: string): Promise<MushafPageVerse[]> => {
      setCompanionLoading(true)
      try {
        const fetched = await Promise.all(
          pages.map((p) => fetchMushafPageVerses(p, edId)),
        )
        setPageVersesMap((prev) => {
          const next = { ...prev }
          fetched.forEach((entry) => {
            next[entry.pageNumber] = entry
          })
          return next
        })
        return fetched.flatMap((entry) => entry.verses)
      } finally {
        setCompanionLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (showTranslation) {
      void loadVisibleVerses(visiblePages, editionId)
    }
  }, [editionId, loadVisibleVerses, showTranslation, visiblePages])

  // Keyboard navigation when typing is not active inside an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goToPage(isSpread ? rightPage + 2 : currentPage + 1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goToPage(isSpread ? Math.max(1, rightPage - 2) : Math.max(1, currentPage - 1))
      } else if (e.key.toLowerCase() === 't') {
        setShowTranslation((prev) => !prev)
      } else if (e.key.toLowerCase() === 'f') {
        setFocusMode((prev) => !prev)
      } else if (e.key.toLowerCase() === 'b') {
        handleTogglePageBookmark(currentPage)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentPage, goToPage, handleTogglePageBookmark, isSpread, rightPage])

  const visibleVerses = useMemo(
    () => visiblePages.flatMap((p) => pageVersesMap[p]?.verses ?? []),
    [pageVersesMap, visiblePages],
  )

  const handleOpenSurahAudio = useCallback(() => {
    const surah = getPrimarySurahForPage(currentPage)
    audioNonceRef.current += 1
    setAudioOpen(true)
    setAudioPlayRequest({
      surahNumber: surah.number,
      nonce: audioNonceRef.current,
    })
  }, [currentPage])

  const handlePlaySpecificAyah = useCallback((verse: MushafPageVerse) => {
    audioNonceRef.current += 1
    setAudioOpen(true)
    setActiveAyahKey(verse.verseKey)
    setAudioPlayRequest({
      surahNumber: verse.surahNumber,
      mode: 'ayah',
      ayahKey: verse.verseKey,
      nonce: audioNonceRef.current,
    })
  }, [])

  const handleMushafAyahClick = useCallback((ayahKey: string, surahNumber: number) => {
    audioNonceRef.current += 1
    setAudioOpen(true)
    setActiveAyahKey(ayahKey)
    setAudioPlayRequest({
      surahNumber,
      mode: 'ayah',
      ayahKey,
      nonce: audioNonceRef.current,
    })
  }, [])

  const handleActiveAyahChange = useCallback(
    (verseKey: string | null, pageNumber?: number) => {
      setActiveAyahKey(verseKey)
      if (
        typeof pageNumber === 'number' &&
        pageNumber >= 1 &&
        pageNumber <= TOTAL_MUSHAF_PAGES &&
        !visiblePagesRef.current.includes(pageNumber)
      ) {
        goToPage(pageNumber, verseKey ?? undefined)
      }
    },
    [goToPage],
  )

  const handleActiveSurahChange = useCallback(
    (surahNumber: number, startPage: number) => {
      const meta = getSurahByNumber(surahNumber)
      const isVisible = visiblePagesRef.current.some(
        (p) => p >= meta.startPage && p <= meta.endPage,
      )
      if (!isVisible) {
        goToPage(startPage)
      }
    },
    [goToPage],
  )

  // Keep the companion translation panel scrolled to the actively recited ayah while playing
  useEffect(() => {
    if (!showTranslation || !audioPlaying || !activeAyahKey) return
    const card = document.querySelector<HTMLElement>(
      `#mushaf-translation-panel .mushaf-ayah-card[data-verse-key="${activeAyahKey}"]`,
    )
    if (!card) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' })
  }, [activeAyahKey, audioPlaying, pageVersesMap, showTranslation])

  const handlePlaybackChange = useCallback((playing: boolean) => {
    setAudioPlaying(playing)
  }, [])

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) {
      setSearchResults([])
      setSearchOpen(false)
      return
    }
    setSearching(true)
    setSearchOpen(true)
    try {
      const hits = await searchMushaf(searchQuery, editionId)
      setSearchResults(hits)
    } finally {
      setSearching(false)
    }
  }

  const isCurrentBookmarked = isSpread
    ? bookmarkedPages.includes(rightPage) || bookmarkedPages.includes(leftPage)
    : bookmarkedPages.includes(currentPage)

  return (
    <SubpageLayout
      shellClassName={cn('reader-shell mushaf-reader-shell', focusMode && 'is-focus-mode')}
    >
      <div className="subpage-topbar">
        <Link
          to="/get-started"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-all hover:bg-white"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Explore</span>
        </Link>

        <div className="mushaf-action-pills" role="toolbar" aria-label="Mushaf reading tools">
          <button
            id="mushaf-translation-toggle"
            type="button"
            className={cn('pill-btn', showTranslation && 'is-active')}
            onClick={() => setShowTranslation((prev) => !prev)}
            aria-pressed={showTranslation}
          >
            Translation
          </button>

          <button
            id="mushaf-listen-btn"
            type="button"
            className={cn('pill-btn pill-btn-primary', (audioOpen || audioPlaying) && 'is-active')}
            onClick={handleOpenSurahAudio}
          >
            {audioPlaying ? 'Audio Playing' : 'Listen'}
          </button>

          <button
            id="mushaf-bookmark-btn"
            type="button"
            className={cn('pill-btn', isCurrentBookmarked && 'is-active')}
            onClick={() => handleTogglePageBookmark(currentPage)}
            aria-pressed={isCurrentBookmarked}
          >
            {isCurrentBookmarked ? 'Page Saved' : 'Bookmark Page'}
          </button>

          <div className="mushaf-bookmark-popover">
            <button
              id="mushaf-saved-list-btn"
              type="button"
              className={cn('pill-btn', bookmarksOpen && 'is-active')}
              onClick={() => setBookmarksOpen((prev) => !prev)}
              aria-expanded={bookmarksOpen}
            >
              Saved ({bookmarkedPages.length + bookmarkedAyahs.length})
            </button>

            {bookmarksOpen && (
              <div className="mushaf-popover-panel" role="region" aria-label="Saved bookmarks">
                <div className="mushaf-bookmark-group">
                  <p className="mushaf-popover-title">Bookmarked Pages ({bookmarkedPages.length})</p>
                  {bookmarkedPages.length === 0 ? (
                    <p className="mushaf-empty-note">Click the ribbon corner or “Bookmark Page” to save a page.</p>
                  ) : (
                    bookmarkedPages.map((p) => {
                      const s = getPrimarySurahForPage(p)
                      return (
                        <button
                          key={`bm-p-${p}`}
                          type="button"
                          className="mushaf-bookmark-item"
                          onClick={() => {
                            goToPage(p)
                            setBookmarksOpen(false)
                          }}
                        >
                          <span className="mushaf-search-item-head">
                            <span>Page {p}</span>
                            <span>{s.englishName} →</span>
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>

                <div className="mushaf-bookmark-group">
                  <p className="mushaf-popover-title">Saved Ayahs ({bookmarkedAyahs.length})</p>
                  {bookmarkedAyahs.length === 0 ? (
                    <p className="mushaf-empty-note">Open Translation to bookmark individual verses.</p>
                  ) : (
                    bookmarkedAyahs.map((refKey) => {
                      const [sNum] = refKey.split(':').map(Number)
                      const meta = getSurahByNumber(sNum || 1)
                      return (
                        <button
                          key={`bm-a-${refKey}`}
                          type="button"
                          className="mushaf-bookmark-item"
                          onClick={() => {
                            void searchMushaf(refKey, editionId).then((hits) => {
                              goToPage(hits[0]?.pageNumber ?? meta.startPage, refKey)
                              setShowTranslation(true)
                              setBookmarksOpen(false)
                            })
                          }}
                        >
                          <span className="mushaf-search-item-head">
                            <span>
                              {meta.englishName} ({refKey})
                            </span>
                            <span>Open →</span>
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            id="mushaf-focus-btn"
            type="button"
            className={cn('pill-btn', focusMode && 'is-active')}
            onClick={() => setFocusMode((prev) => !prev)}
            aria-pressed={focusMode}
          >
            Focus
          </button>
        </div>

        <Link
          to={`/translation?surah=${currentSurah.number}`}
          className="topbar-secondary-link"
        >
          Open Translation View ↗
        </Link>
      </div>

      <header className="mushaf-header">
        <div className="mushaf-title-block">
          <p className="label subpage-kicker">{activeMushaf.kicker}</p>
          <h1 className="subpage-title">
            {currentSurah.englishName}{' '}
            <em>— {currentSurah.englishNameTranslation}</em>
          </h1>
          <p className="mushaf-meta-line">
            <span className="mushaf-meta-ar" dir="rtl" lang="ar">
              {currentJuz.arabicName}
            </span>
            · Juz {currentJuz.number} of 30 · Surah {currentSurah.number} ({currentSurah.revelationType}) ·{' '}
            {isSpread
              ? `Pages ${rightPage}–${leftPage} of ${TOTAL_MUSHAF_PAGES}`
              : `Page ${currentPage} of ${TOTAL_MUSHAF_PAGES}`}
          </p>
        </div>

        <div className="mushaf-header-tools">
          <form className="mushaf-search-wrap" onSubmit={(e) => void handleSearchSubmit(e)}>
            <input
              id="mushaf-search-input"
              type="search"
              className="editorial-search mushaf-search-input"
              placeholder="Search verse, Surah, 2:255, or page #"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (!e.target.value.trim()) setSearchOpen(false)
              }}
              onFocus={() => {
                if (searchResults.length > 0) setSearchOpen(true)
              }}
              aria-label="Search Quran verses, Surahs, or Mushaf page numbers"
            />
            <button type="submit" className="pill-btn" aria-label="Search Quran">
              {searching ? 'Searching…' : 'Search'}
            </button>

            {searchOpen && (
              <div className="mushaf-search-panel" role="region" aria-label="Quran search results">
                <div className="mushaf-audio-actions" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="mushaf-popover-title" style={{ marginBottom: 0 }}>
                    {searching ? 'Searching Qur’an…' : `Results (${searchResults.length})`}
                  </span>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => setSearchOpen(false)}
                  >
                    Close
                  </button>
                </div>
                {!searching && searchResults.length === 0 ? (
                  <p className="mushaf-empty-note">
                    No matches found. Try a keyword, Surah name, “2:255”, or page number “1–604”.
                  </p>
                ) : (
                  searchResults.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      className="mushaf-search-item"
                      onClick={() => {
                        const verseKey = hit.ayahNumber
                          ? `${hit.surahNumber}:${hit.ayahNumber}`
                          : undefined
                        goToPage(hit.pageNumber, verseKey)
                        if (verseKey) setShowTranslation(true)
                        setSearchOpen(false)
                      }}
                    >
                      <span className="mushaf-search-item-head">
                        <span>
                          {hit.surahName}
                          {hit.ayahNumber ? ` ${hit.surahNumber}:${hit.ayahNumber}` : ''}
                        </span>
                        <span>Page {hit.pageNumber} →</span>
                      </span>
                      <span className="mushaf-search-item-snippet">{hit.snippet}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </form>

          <div className="mushaf-primary-controls">
            <div className="control-group">
              <label className="sr-only" htmlFor="reader-mushaf-select">
                Choose Mushaf edition
              </label>
              <select
                id="reader-mushaf-select"
                className="editorial-select mushaf-select mushaf-select-edition"
                value={mushafEditionId}
                onChange={(e) => {
                  const next = e.target.value
                  if (next === 'yassarnal-quran') {
                    navigate('/yassarnal-quran')
                    return
                  }
                  if (isValidMushafEditionId(next)) {
                    handleSelectMushaf(next)
                  }
                }}
              >
                {MUSHAF_EDITIONS.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.order}. {ed.title}
                  </option>
                ))}
                <option value="yassarnal-quran">8. Yassarnal Quran (Qa‘idah Primer)</option>
              </select>
            </div>

            <div className="control-group">
              <label className="sr-only" htmlFor="reader-surah-select">
                Choose Surah
              </label>
              <select
                id="reader-surah-select"
                className="editorial-select mushaf-select"
                value={currentSurah.number}
                onChange={(e) => {
                  const targetSurah = getSurahByNumber(Number(e.target.value))
                  goToPage(targetSurah.startPage)
                }}
              >
                {MUSHAF_SURAHS.map((item) => (
                  <option key={item.number} value={item.number}>
                    {item.number}. {item.englishName} (p.{item.startPage})
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label className="sr-only" htmlFor="reader-juz-select">
                Choose Juz
              </label>
              <select
                id="reader-juz-select"
                className="editorial-select mushaf-select mushaf-select-juz"
                value={currentJuz.number}
                onChange={(e) => {
                  const j = MUSHAF_JUZS[Number(e.target.value) - 1]
                  if (j) goToPage(j.startPage)
                }}
              >
                {MUSHAF_JUZS.map((j) => (
                  <option key={j.number} value={j.number}>
                    Juz {j.number} (p.{j.startPage})
                  </option>
                ))}
              </select>
            </div>

            <form
              className="mushaf-page-jump"
              onSubmit={(e) => {
                e.preventDefault()
                const parsed = Number(pageInput)
                if (Number.isFinite(parsed)) {
                  goToPage(parsed)
                }
              }}
            >
              <label htmlFor="reader-page-input">Page</label>
              <input
                id="reader-page-input"
                type="number"
                min={1}
                max={TOTAL_MUSHAF_PAGES}
                className="mushaf-page-input"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => {
                  const parsed = Number(pageInput)
                  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_MUSHAF_PAGES) {
                    if (parsed !== currentPage) goToPage(parsed)
                  } else {
                    setPageInput(String(currentPage))
                  }
                }}
                aria-label="Mushaf page number (1 to 604)"
              />
              <span>/ {TOTAL_MUSHAF_PAGES}</span>
            </form>
          </div>
        </div>
      </header>

      <MushafBook
        currentPage={currentPage}
        isSpread={isSpread}
        edition={activeMushaf}
        bookmarkedPages={bookmarkedPages}
        activeAyahKey={activeAyahKey}
        activeWordHighlight={activeWordHighlight}
        onPageChange={(page) => goToPage(page)}
        onTogglePageBookmark={handleTogglePageBookmark}
        onAyahClick={handleMushafAyahClick}
      />

      {showTranslation && (
        <section
          className="mushaf-companion"
          id="mushaf-translation-panel"
          aria-label="Page translation and verse controls"
        >
          <div className="mushaf-companion-head">
            <div>
              <h2 className="mushaf-companion-title">
                Page Translation &amp; Verse Controls
              </h2>
              <p className="mushaf-companion-sub">
                {isSpread
                  ? `Showing verses on Pages ${rightPage} and ${leftPage}`
                  : `Showing verses on Page ${currentPage}`}
              </p>
            </div>

            <div className="control-group">
              <label className="sr-only" htmlFor="mushaf-edition-select">
                Select translation edition
              </label>
              <select
                id="mushaf-edition-select"
                className="editorial-select mushaf-select"
                value={editionId}
                onChange={(e) => {
                  const nextEd = e.target.value
                  setEditionId(nextEd)
                  dispatch(setPreferredEdition(nextEd))
                }}
              >
                {TRANSLATION_EDITIONS.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.label} ({ed.language})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {companionLoading && visibleVerses.length === 0 ? (
            <div className="state-card" role="status" aria-busy="true">
              <span className="state-spinner" aria-hidden="true" />
              <p>Loading verse translations…</p>
            </div>
          ) : (
            <div className={cn('mushaf-companion-cols', !isSpread && 'is-single-col')}>
              {visiblePages.map((pageNum) => {
                const pageVerses = pageVersesMap[pageNum]?.verses ?? []
                return (
                  <div key={`comp-col-${pageNum}`} className="mushaf-companion-page-col">
                    <p className="mushaf-companion-col-label">
                      Page {pageNum} · {getPrimarySurahForPage(pageNum).englishName}
                    </p>
                    <ol className="mushaf-ayah-list">
                      {pageVerses.map((verse) => {
                        const isSaved = bookmarkedAyahs.includes(verse.verseKey)
                        const isPlaying = activeAyahKey === verse.verseKey
                        const isHighlighted = highlightedVerseKey === verse.verseKey
                        return (
                          <li
                            key={verse.verseKey}
                            data-verse-key={verse.verseKey}
                            className={cn(
                              'mushaf-ayah-card',
                              isPlaying && 'is-playing',
                              isHighlighted && 'is-highlighted',
                            )}
                          >
                            <div className="ayah-card-meta">
                              <span className="ayah-ref-pill">
                                {verse.surahEnglishName} · {verse.verseKey}
                              </span>
                              <div className="ayah-card-actions">
                                <button
                                  type="button"
                                  className="mini-action-btn"
                                  onClick={() => handlePlaySpecificAyah(verse)}
                                >
                                  {isPlaying ? 'Playing' : 'Play'}
                                </button>
                                <button
                                  type="button"
                                  className={cn('mini-action-btn', isSaved && 'is-saved')}
                                  onClick={() => dispatch(toggleAyahBookmark(verse.verseKey))}
                                  aria-pressed={isSaved}
                                >
                                  {isSaved ? 'Saved' : 'Bookmark'}
                                </button>
                              </div>
                            </div>
                            {verse.arabic && (
                              <p className="arabic ayah-arabic-text" lang="ar" dir="rtl">
                                {isPlaying && activeWordHighlight?.verseKey === verse.verseKey
                                  ? tokenizeArabicWords(verse.arabic).map((tok, i) => (
                                      <span
                                        key={`${verse.verseKey}-tw-${i}`}
                                        className={cn(
                                          'mushaf-ayah-word',
                                          isWordInHighlight(
                                            tok.wordIdx,
                                            activeWordHighlight,
                                            verse.verseKey,
                                          ) && 'is-active-word',
                                        )}
                                      >
                                        {tok.text}{' '}
                                      </span>
                                    ))
                                  : verse.arabic}
                              </p>
                            )}
                            {verse.translation && (
                              <p className="ayah-translation-text">{verse.translation}</p>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      <QuranAudioPlayer
        isOpen={audioOpen}
        activeEdition={activeMushaf}
        initialSurahNumber={currentSurah.number}
        playRequest={audioPlayRequest}
        onClose={() => {
          setAudioOpen(false)
          setAudioPlaying(false)
          setActiveAyahKey(null)
          setActiveWordHighlight(null)
        }}
        onActiveAyahChange={handleActiveAyahChange}
        onActiveWordChange={setActiveWordHighlight}
        onActiveSurahChange={handleActiveSurahChange}
        onPlaybackChange={handlePlaybackChange}
      />
    </SubpageLayout>
  )
}

export default ReadQuranView
