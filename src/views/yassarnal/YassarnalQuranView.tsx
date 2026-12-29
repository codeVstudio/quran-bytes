import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { cn } from '@/utils/classNames'
import { isValidMushafEditionId, MUSHAF_EDITIONS } from '@/views/read/mushafEditions'
import '@/views/read/readMushaf.css'
import './yassarnalMushaf.css'
import YassarnalBook from './components/YassarnalBook'
import {
  clampYassarnalPage,
  getLessonForYassarnalPage,
  getYassarnalSpreadPages,
  TOTAL_YASSARNAL_PAGES,
  YASSARNAL_LESSONS,
  YASSARNAL_PAGE_AUDIO,
  type YassarnalPageData,
} from './yassarnalCatalog'

const PAGE_BOOKMARKS_KEY = 'qb_yassarnal_page_bookmarks_v1'
const LAST_PAGE_KEY = 'qb_yassarnal_last_page_v1'
const SPREAD_MIN_WIDTH = 960

function readStoredPageBookmarks(): number[] {
  try {
    const raw = window.localStorage.getItem(PAGE_BOOKMARKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_YASSARNAL_PAGES)
  } catch {
    return []
  }
}

function readStoredLastPage(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_PAGE_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    return parsed >= 1 && parsed <= TOTAL_YASSARNAL_PAGES ? parsed : null
  } catch {
    return null
  }
}

export function YassarnalQuranView() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialPage = useMemo(() => {
    const pageParam = Number(searchParams.get('page'))
    if (pageParam >= 1 && pageParam <= TOTAL_YASSARNAL_PAGES) return pageParam

    const lessonParam = Number(searchParams.get('lesson'))
    if (Number.isInteger(lessonParam)) {
      const found = YASSARNAL_LESSONS.find((l) => l.number === lessonParam)
      if (found) return found.startPage
    }

    return readStoredLastPage() ?? 1
  }, [searchParams])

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

  const [pagesData, setPagesData] = useState<YassarnalPageData[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const syncViewport = () => {
      setIsSpread(window.innerWidth >= SPREAD_MIN_WIDTH)
    }
    syncViewport()
    window.addEventListener('resize', syncViewport)
    return () => window.removeEventListener('resize', syncViewport)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoadingData(true)
    fetch('/data/yassarnal-pages.json')
      .then((res) => res.json())
      .then((data: { pages?: YassarnalPageData[] }) => {
        if (!cancelled && Array.isArray(data.pages)) {
          setPagesData(data.pages)
        }
      })
      .catch(() => {
        /* Fallback gracefully if JSON unavailable */
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setPageInput(String(currentPage))
    try {
      window.localStorage.setItem(LAST_PAGE_KEY, String(currentPage))
    } catch {
      /* Ignore storage refusal */
    }
  }, [currentPage])

  useEffect(() => {
    try {
      window.localStorage.setItem(PAGE_BOOKMARKS_KEY, JSON.stringify(bookmarkedPages))
    } catch {
      /* Ignore storage refusal */
    }
  }, [bookmarkedPages])

  const { rightPage, leftPage } = useMemo(
    () => getYassarnalSpreadPages(currentPage),
    [currentPage],
  )

  const visiblePages = useMemo(
    () =>
      isSpread
        ? rightPage === leftPage
          ? [rightPage]
          : [rightPage, leftPage]
        : [currentPage],
    [currentPage, isSpread, leftPage, rightPage],
  )

  const activeAudioUrl = useMemo(() => {
    for (const p of visiblePages) {
      if (YASSARNAL_PAGE_AUDIO[p]) return YASSARNAL_PAGE_AUDIO[p]
    }
    return null
  }, [visiblePages])
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null)
  const [audioStatus, setAudioStatus] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      audioEl?.pause()
    }
  }, [audioEl])

  const handleToggleListen = () => {
    if (!activeAudioUrl) return
    if (isPlayingAudio && audioEl) {
      audioEl.pause()
      setIsPlayingAudio(false)
      setAudioStatus(null)
      return
    }
    audioEl?.pause()
    const nextAudio = new Audio(activeAudioUrl)
    nextAudio.onended = () => {
      setIsPlayingAudio(false)
      setAudioStatus(null)
    }
    nextAudio.onerror = () => {
      setIsPlayingAudio(false)
      setAudioStatus('Unable to play audio for this page.')
    }
    setAudioEl(nextAudio)
    setIsPlayingAudio(true)
    setAudioStatus(`Playing audio for ${currentLesson.title}`)
    void nextAudio.play().catch(() => {
      setIsPlayingAudio(false)
      setAudioStatus('Audio playback was blocked by the browser.')
    })
  }

  const currentLesson = useMemo(
    () => getLessonForYassarnalPage(currentPage),
    [currentPage],
  )

  const [titleMain, titleSub] = useMemo(() => {
    const parts = currentLesson.title.split(' — ')
    if (parts.length >= 2) return [parts[0], `— ${parts.slice(1).join(' — ')}`]
    return [currentLesson.title, '']
  }, [currentLesson.title])

  const goToPage = useCallback(
    (page: number) => {
      const safe = clampYassarnalPage(page)
      setCurrentPage(safe)
      setSearchParams({ page: String(safe) }, { replace: true })
    },
    [setSearchParams],
  )

  const handleTogglePageBookmark = (page: number) => {
    const safe = clampYassarnalPage(page)
    setBookmarkedPages((prev) =>
      prev.includes(safe)
        ? prev.filter((p) => p !== safe)
        : [...prev, safe].sort((a, b) => a - b),
    )
  }

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []

    const asNum = Number(q)
    if (Number.isInteger(asNum) && asNum >= 1 && asNum <= TOTAL_YASSARNAL_PAGES) {
      const lesson = getLessonForYassarnalPage(asNum)
      return [
        {
          pageNumber: asNum,
          title: lesson.title,
          snippet: `Jump directly to Page ${asNum} (${lesson.title})`,
        },
      ]
    }

    return pagesData
      .filter(
        (p) =>
          p.lessonTitle.toLowerCase().includes(q) ||
          p.englishText.toLowerCase().includes(q),
      )
      .slice(0, 15)
      .map((p) => {
        const idx = p.englishText.toLowerCase().indexOf(q)
        const start = Math.max(0, idx - 40)
        const snippet =
          idx >= 0
            ? (start > 0 ? '…' : '') + p.englishText.slice(start, idx + 100) + '…'
            : p.englishText.slice(0, 120)
        return {
          pageNumber: p.pageNumber,
          title: getLessonForYassarnalPage(p.pageNumber).title,
          snippet,
        }
      })
  }, [pagesData, searchQuery])

  const isCurrentBookmarked = isSpread
    ? bookmarkedPages.includes(rightPage) || bookmarkedPages.includes(leftPage)
    : bookmarkedPages.includes(currentPage)

  return (
    <SubpageLayout
      shellClassName={cn('reader-shell mushaf-reader-shell yassarnal-reader-shell', focusMode && 'is-focus-mode')}
      hideFooter
    >
      <div className="subpage-topbar">
        <Link
          to="/get-started"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-all hover:bg-white"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Explore</span>
        </Link>

        <div className="mushaf-action-pills" role="toolbar" aria-label="Yassarnal reading tools">
          <button
            id="yassarnal-translation-toggle"
            type="button"
            className={cn('pill-btn', showTranslation && 'is-active')}
            onClick={() => setShowTranslation((prev) => !prev)}
            aria-pressed={showTranslation}
          >
            Translation
          </button>

          {activeAudioUrl && (
            <button
              id="yassarnal-listen-btn"
              type="button"
              className={cn('pill-btn pill-btn-primary', isPlayingAudio && 'is-active')}
              onClick={handleToggleListen}
            >
              {isPlayingAudio ? 'Pause Audio' : 'Listen'}
            </button>
          )}

          <button
            id="yassarnal-bookmark-btn"
            type="button"
            className={cn('pill-btn', isCurrentBookmarked && 'is-active')}
            onClick={() => handleTogglePageBookmark(currentPage)}
            aria-pressed={isCurrentBookmarked}
          >
            {isCurrentBookmarked ? 'Page Saved' : 'Bookmark Page'}
          </button>

          <div className="mushaf-bookmark-popover">
            <button
              id="yassarnal-saved-list-btn"
              type="button"
              className={cn('pill-btn', bookmarksOpen && 'is-active')}
              onClick={() => setBookmarksOpen((prev) => !prev)}
              aria-expanded={bookmarksOpen}
            >
              Saved ({bookmarkedPages.length})
            </button>

            {bookmarksOpen && (
              <div className="mushaf-popover-panel" role="region" aria-label="Saved bookmarks">
                <div className="mushaf-bookmark-group">
                  <p className="mushaf-popover-title">Bookmarked Pages ({bookmarkedPages.length})</p>
                  {bookmarkedPages.length === 0 ? (
                    <p className="mushaf-empty-note">Click the ribbon corner or “Bookmark Page” to save a page.</p>
                  ) : (
                    bookmarkedPages.map((p) => {
                      const lesson = getLessonForYassarnalPage(p)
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
                            <span>{lesson.title} →</span>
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
            id="yassarnal-focus-btn"
            type="button"
            className={cn('pill-btn', focusMode && 'is-active')}
            onClick={() => setFocusMode((prev) => !prev)}
            aria-pressed={focusMode}
          >
            Focus
          </button>
        </div>

        <Link to="/read" className="topbar-secondary-link">
          Open Holy Qur’an ↗
        </Link>
      </div>

      <header className="mushaf-header">
        <div className="mushaf-title-block">
          <p className="label subpage-kicker">Qa‘idah Yassarnal-Qur’ān</p>
          <h1 className="subpage-title">
            {titleMain}
            {titleSub && <> <em>{titleSub}</em></>}
          </h1>
          <p className="mushaf-meta-line">
            <span className="mushaf-meta-ar" dir="rtl" lang="ar">
              {currentLesson.arabicTitle}
            </span>
            · Lesson {currentLesson.number === 0 ? 'Intro' : currentLesson.number} ·{' '}
            {isSpread
              ? `Pages ${rightPage}–${leftPage} of ${TOTAL_YASSARNAL_PAGES}`
              : `Page ${currentPage} of ${TOTAL_YASSARNAL_PAGES}`}
          </p>
        </div>

        <div className="mushaf-header-tools">
          <form
            className="mushaf-search-wrap"
            onSubmit={(e) => {
              e.preventDefault()
              if (searchQuery.trim()) setSearchOpen(true)
            }}
          >
            <input
              id="yassarnal-search-input"
              type="search"
              className="editorial-search mushaf-search-input"
              placeholder="Search lesson, English text, or page #"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setSearchOpen(Boolean(e.target.value.trim()))
              }}
              onFocus={() => {
                if (searchQuery.trim()) setSearchOpen(true)
              }}
              aria-label="Search Yassarnal Qur'an lessons or page numbers"
            />
            <button type="submit" className="pill-btn" aria-label="Search">
              Search
            </button>

            {searchOpen && (
              <div className="mushaf-search-panel" role="region" aria-label="Search results">
                <div className="mushaf-audio-actions" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="mushaf-popover-title" style={{ marginBottom: 0 }}>
                    Results ({searchResults.length})
                  </span>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => setSearchOpen(false)}
                  >
                    Close
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="mushaf-empty-note">
                    No matches found. Try a lesson topic, keyword, or page number 1–{TOTAL_YASSARNAL_PAGES}.
                  </p>
                ) : (
                  searchResults.map((hit) => (
                    <button
                      key={hit.pageNumber}
                      type="button"
                      className="mushaf-search-item"
                      onClick={() => {
                        goToPage(hit.pageNumber)
                        setSearchOpen(false)
                      }}
                    >
                      <span className="mushaf-search-item-head">
                        <span>{hit.title}</span>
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
              <label className="sr-only" htmlFor="yassarnal-mushaf-select">
                Choose Mushaf edition
              </label>
              <select
                id="yassarnal-mushaf-select"
                className="editorial-select mushaf-select mushaf-select-edition"
                value="yassarnal-quran"
                onChange={(e) => {
                  const next = e.target.value
                  if (isValidMushafEditionId(next)) {
                    try {
                      window.localStorage.setItem('qb_mushaf_edition_v1', next)
                    } catch {
                      // ignore storage failures
                    }
                    navigate(`/read?mushaf=${next}`)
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
              <label className="sr-only" htmlFor="yassarnal-lesson-select">
                Choose Lesson
              </label>
              <select
                id="yassarnal-lesson-select"
                className="editorial-select mushaf-select"
                value={currentLesson.number}
                onChange={(e) => {
                  const target = YASSARNAL_LESSONS.find(
                    (l) => l.number === Number(e.target.value),
                  )
                  if (target) goToPage(target.startPage)
                }}
              >
                {YASSARNAL_LESSONS.map((item) => (
                  <option key={item.number} value={item.number}>
                    {item.title} (p.{item.startPage})
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label className="sr-only" htmlFor="yassarnal-part-select">
                Choose Lesson Page
              </label>
              <select
                id="yassarnal-part-select"
                className="editorial-select mushaf-select mushaf-select-juz"
                value={currentPage}
                onChange={(e) => goToPage(Number(e.target.value))}
              >
                {Array.from({ length: TOTAL_YASSARNAL_PAGES }, (_, idx) => {
                  const p = idx + 1
                  return (
                    <option key={p} value={p}>
                      Page {p} (p.{p})
                    </option>
                  )
                })}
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
              <label htmlFor="yassarnal-page-input">Page</label>
              <input
                id="yassarnal-page-input"
                type="number"
                min={1}
                max={TOTAL_YASSARNAL_PAGES}
                className="mushaf-page-input"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => {
                  const parsed = Number(pageInput)
                  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_YASSARNAL_PAGES) {
                    if (parsed !== currentPage) goToPage(parsed)
                  } else {
                    setPageInput(String(currentPage))
                  }
                }}
                aria-label="Yassarnal Qur'an page number (1 to 89)"
              />
              <span>/ {TOTAL_YASSARNAL_PAGES}</span>
            </form>
          </div>
        </div>
      </header>

      {audioStatus && (
        <div className="mushaf-audio-bar" role="status">
          <span>{audioStatus}</span>
        </div>
      )}

      <YassarnalBook
        currentPage={currentPage}
        isSpread={isSpread}
        bookmarkedPages={bookmarkedPages}
        onPageChange={(page) => goToPage(page)}
        onTogglePageBookmark={handleTogglePageBookmark}
      />

      {showTranslation && (
        <section
          className="mushaf-companion"
          id="yassarnal-translation-panel"
          aria-label="English translation and lesson notes"
        >
          <div className="mushaf-companion-head">
            <div>
              <h2 className="mushaf-companion-title">
                English Translation &amp; Lesson Text
              </h2>
              <p className="mushaf-companion-sub">
                {isSpread
                  ? `Showing English text for Pages ${rightPage} and ${leftPage}`
                  : `Showing English text for Page ${currentPage}`}
              </p>
            </div>
          </div>

          {loadingData && pagesData.length === 0 ? (
            <div className="state-card" role="status" aria-busy="true">
              <span className="state-spinner" aria-hidden="true" />
              <p>Loading Yassarnal Qur’an English text…</p>
            </div>
          ) : (
            <div className={cn('mushaf-companion-cols', !isSpread && 'is-single-col')}>
              {visiblePages.map((pageNum) => {
                const pageObj = pagesData.find((p) => p.pageNumber === pageNum)
                const lesson = getLessonForYassarnalPage(pageNum)
                const paragraphs = (pageObj?.englishText ?? '')
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean)

                return (
                  <div key={`comp-col-${pageNum}`} className="mushaf-companion-page-col">
                    <p className="mushaf-companion-col-label">
                      Page {pageNum} · {lesson.title}
                    </p>
                    {paragraphs.length === 0 ? (
                      <div className="mushaf-ayah-card">
                        <p className="ayah-translation-text">
                          Arabic reading &amp; recitation exercise page — practice reading the Arabic script shown above from right to left.
                        </p>
                      </div>
                    ) : (
                      <ol className="mushaf-ayah-list">
                        {paragraphs.map((para, idx) => (
                          <li key={`p-${pageNum}-${idx}`} className="mushaf-ayah-card">
                            <p className="ayah-translation-text">{para}</p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}
    </SubpageLayout>
  )
}

export default YassarnalQuranView
