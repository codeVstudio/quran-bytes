import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
import ThemedSelect from './components/ThemedSelect'
import {
  clampYassarnalPage,
  getLessonForYassarnalPage,
  getYassarnalSpreadPages,
  TOTAL_YASSARNAL_PAGES,
  YASSARNAL_LESSONS,
  type YassarnalPageData,
} from '@/views/yassarnal/yassarnalCatalog'
import '@/views/yassarnal/yassarnalMushaf.css'

const YassarnalBook = lazy(() => import('@/views/yassarnal/components/YassarnalBook'))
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
import { fetchChapterVersePages } from '@/services/quranAudioApi'
import {
  DEFAULT_MUSHAF_EDITION_ID,
  getMushafEdition,
  isValidMushafEditionId,
  MUSHAF_EDITIONS,
  type MushafEditionId,
} from './mushafEditions'
import {
  type ActiveWordHighlight,
  type WordSelectionRange,
} from './utils/arabicWordTokens'
import { buildFuzzySnippet, fuzzyMatchScore } from './utils/fuzzySearch'
import './readMushaf.css'

const PAGE_BOOKMARKS_KEY = 'qb_mushaf_page_bookmarks_v1'
const LAST_PAGE_KEY = 'qb_mushaf_last_page_v1'
const MUSHAF_EDITION_KEY = 'qb_mushaf_edition_v1'
const READER_MODE_KEY = 'qb_reader_last_mode_v1'
const YASSARNAL_BOOKMARKS_KEY = 'qb_yassarnal_page_bookmarks_v1'
const YASSARNAL_LAST_PAGE_KEY = 'qb_yassarnal_last_page_v1'
const SPREAD_MIN_WIDTH = 960

function readStoredReaderMode(): 'quran' | 'yassarnal' {
  try {
    return window.localStorage.getItem(READER_MODE_KEY) === 'yassarnal' ? 'yassarnal' : 'quran'
  } catch {
    return 'quran'
  }
}

function readStoredYassarnalBookmarks(): number[] {
  try {
    const raw = window.localStorage.getItem(YASSARNAL_BOOKMARKS_KEY)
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

function readStoredYassarnalLastPage(): number {
  try {
    const raw = window.localStorage.getItem(YASSARNAL_LAST_PAGE_KEY)
    if (!raw) return 1
    const parsed = Number(raw)
    return parsed >= 1 && parsed <= TOTAL_YASSARNAL_PAGES ? parsed : 1
  } catch {
    return 1
  }
}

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
  const [readerMode, setReaderMode] = useState<'quran' | 'yassarnal'>(() => {
    const modeParam = searchParams.get('mode')
    if (modeParam === 'yassarnal' || modeParam === 'quran') return modeParam
    return typeof window !== 'undefined' ? readStoredReaderMode() : 'quran'
  })
  const isYassarnalMode = readerMode === 'yassarnal'
  const [yassarnalPage, setYassarnalPage] = useState<number>(() =>
    typeof window !== 'undefined' ? readStoredYassarnalLastPage() : 1,
  )
  const [yassarnalBookmarks, setYassarnalBookmarks] = useState<number[]>(() =>
    typeof window !== 'undefined' ? readStoredYassarnalBookmarks() : [],
  )
  const [yassarnalPagesData, setYassarnalPagesData] = useState<YassarnalPageData[]>([])
  const [yassarnalLoaded, setYassarnalLoaded] = useState(false)
  const [isSpread, setIsSpread] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= SPREAD_MIN_WIDTH : true,
  )
  const [focusMode, setFocusMode] = useState(false)
  const [showTranslation, setShowTranslation] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [openSettingMenu, setOpenSettingMenu] = useState<'mushaf' | 'surah' | 'juz' | 'translation' | 'lesson' | null>(null)
  const [bookmarksOpen, setBookmarksOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [bookmarkTab, setBookmarkTab] = useState<'ayahs' | 'pages'>('ayahs')
  const settingsRef = useRef<HTMLDivElement>(null)
  const bookmarksRef = useRef<HTMLDivElement>(null)
  const helpRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLFormElement>(null)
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
  const [audioPlayerOpen, setAudioPlayerOpen] = useState(false)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [selectedWordRange, setSelectedWordRange] = useState<WordSelectionRange | null>(null)
  const [selectionClearNonce, setSelectionClearNonce] = useState(0)
  const [activeAyahKey, setActiveAyahKey] = useState<string | null>(null)
  const [activeWordHighlight, setActiveWordHighlight] =
    useState<ActiveWordHighlight | null>(null)
  const [audioPlayRequest, setAudioPlayRequest] = useState<AudioPlayRequest | null>(null)

  const handleCloseAudioPlayer = useCallback(() => {
    setAudioPlayerOpen(false)
    setAudioPlaying(false)
    setSelectedWordRange(null)
    setActiveAyahKey(null)
    setActiveWordHighlight(null)
    setSelectionClearNonce((n) => n + 1)
  }, [])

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

  const yassarnalSpread = useMemo(
    () => getYassarnalSpreadPages(yassarnalPage),
    [yassarnalPage],
  )
  const yassarnalLesson = useMemo(
    () => getLessonForYassarnalPage(yassarnalPage),
    [yassarnalPage],
  )
  const [yassarnalTitleMain, yassarnalTitleSub] = useMemo(() => {
    const parts = yassarnalLesson.title.split(' — ')
    if (parts.length >= 2) return [parts[0], `— ${parts.slice(1).join(' — ')}`]
    return [yassarnalLesson.title, '']
  }, [yassarnalLesson.title])

  const yassarnalLessonOptions = useMemo(
    () =>
      YASSARNAL_LESSONS.map((item) => ({
        value: String(item.number),
        label: item.title,
      })),
    [],
  )

  useEffect(() => {
    if (!isYassarnalMode || yassarnalLoaded) return
    let cancelled = false
    fetch('/data/yassarnal-pages.json')
      .then((res) => res.json())
      .then((data: { pages?: YassarnalPageData[] }) => {
        if (!cancelled && Array.isArray(data.pages)) {
          setYassarnalPagesData(data.pages)
          setYassarnalLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setYassarnalLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [isYassarnalMode, yassarnalLoaded])

  const goToYassarnalPage = useCallback((page: number) => {
    const safe = clampYassarnalPage(page)
    setYassarnalPage(safe)
    try {
      window.localStorage.setItem(YASSARNAL_LAST_PAGE_KEY, String(safe))
    } catch {
      // Ignore storage quota issues
    }
  }, [])

  const handleToggleYassarnalBookmark = useCallback((page: number) => {
    const safe = clampYassarnalPage(page)
    setYassarnalBookmarks((prev) => {
      const next = prev.includes(safe)
        ? prev.filter((item) => item !== safe)
        : [...prev, safe].sort((a, b) => a - b)
      try {
        window.localStorage.setItem(YASSARNAL_BOOKMARKS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const yassarnalSearchResults = useMemo(() => {
    if (!isYassarnalMode) return []
    const q = searchQuery.trim()
    if (!q) return []
    const pageNumMatch = Number(q)
    if (Number.isInteger(pageNumMatch) && pageNumMatch >= 1 && pageNumMatch <= TOTAL_YASSARNAL_PAGES) {
      const exact = yassarnalPagesData.find((p) => p.pageNumber === pageNumMatch)
      const lesson = getLessonForYassarnalPage(pageNumMatch)
      return [
        {
          pageNumber: pageNumMatch,
          title: lesson.title,
          snippet: exact?.englishText?.slice(0, 120) || `Jump directly to page ${pageNumMatch}`,
        },
      ]
    }
    return yassarnalPagesData
      .map((p) => {
        const lessonTitle = getLessonForYassarnalPage(p.pageNumber).title
        const score = fuzzyMatchScore(q, [lessonTitle, p.englishText])
        return { p, lessonTitle, score }
      })
      .filter((item) => item.score >= 46)
      .sort((a, b) => b.score - a.score || a.p.pageNumber - b.p.pageNumber)
      .slice(0, 12)
      .map(({ p, lessonTitle }) => ({
        pageNumber: p.pageNumber,
        title: lessonTitle,
        snippet: buildFuzzySnippet(p.englishText, q, 120),
      }))
  }, [isYassarnalMode, searchQuery, yassarnalPagesData])

  useEffect(() => {
    const modeParam = searchParams.get('mode')
    if (modeParam !== 'yassarnal' && modeParam !== 'quran') return
    setReaderMode((prev) => (prev === modeParam ? prev : modeParam))
  }, [searchParams])

  const handleToggleReaderMode = useCallback(() => {
    setSettingsOpen(false)
    setBookmarksOpen(false)
    setHelpOpen(false)
    setOpenSettingMenu(null)
    setSearchOpen(false)
    setSearchQuery('')
    setSearchResults([])
    const nextMode = readerMode === 'quran' ? 'yassarnal' : 'quran'
    setReaderMode(nextMode)
    try {
      window.localStorage.setItem(READER_MODE_KEY, nextMode)
    } catch {
      // Ignore storage quota issues
    }
    if (nextMode === 'yassarnal') {
      setSearchParams({ mode: 'yassarnal' }, { replace: true })
    } else {
      setSearchParams(
        { page: String(currentPage), surah: String(currentSurah.number), mushaf: mushafEditionId },
        { replace: true },
      )
    }
  }, [currentPage, currentSurah.number, mushafEditionId, readerMode, setSearchParams])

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
      if (isYassarnalMode) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          goToYassarnalPage(isSpread ? yassarnalSpread.rightPage + 2 : yassarnalPage + 1)
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          goToYassarnalPage(isSpread ? Math.max(1, yassarnalSpread.rightPage - 2) : Math.max(1, yassarnalPage - 1))
        } else if (e.key.toLowerCase() === 'b') {
          handleToggleYassarnalBookmark(yassarnalPage)
        }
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
  }, [
    currentPage,
    goToPage,
    goToYassarnalPage,
    handleTogglePageBookmark,
    handleToggleYassarnalBookmark,
    isSpread,
    isYassarnalMode,
    rightPage,
    yassarnalPage,
    yassarnalSpread.rightPage,
  ])

  const visibleVerses = useMemo(
    () => visiblePages.flatMap((p) => pageVersesMap[p]?.verses ?? []),
    [pageVersesMap, visiblePages],
  )

  const handleToggleAyahBookmark = useCallback(
    (verseKey: string) => {
      dispatch(toggleAyahBookmark(verseKey))
    },
    [dispatch],
  )

  const handleMushafAyahClick = useCallback((ayahKey: string, surahNumber: number) => {
    setSelectedWordRange(null)
    setSelectionClearNonce((n) => n + 1)
    setAudioPlayerOpen(true)
    audioNonceRef.current += 1
    setActiveAyahKey(ayahKey)
    setAudioPlayRequest({
      surahNumber,
      mode: 'ayah',
      ayahKey,
      nonce: audioNonceRef.current,
    })
  }, [])

  const handleWordRangeSelect = useCallback((selection: WordSelectionRange | null) => {
    setSelectedWordRange(selection)
    if (selection) {
      setAudioPlayerOpen(true)
    }
  }, [])

  // Hide audio player and clear selection highlight when clicking elsewhere while paused or finished
  useEffect(() => {
    if (isYassarnalMode || audioPlaying) return
    if (!audioPlayerOpen && !selectedWordRange && !activeAyahKey) return

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null
      if (!target) return
      if (
        target.closest('.qap-dock') ||
        target.closest('.mushaf-qcf-word') ||
        target.closest('.mushaf-typeset-word') ||
        target.closest('.mushaf-typeset-ayah') ||
        target.closest('.mushaf-corner-turn') ||
        target.closest('.mushaf-ribbon-btn')
      ) {
        return
      }
      handleCloseAudioPlayer()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [activeAyahKey, audioPlayerOpen, audioPlaying, handleCloseAudioPlayer, isYassarnalMode, selectedWordRange])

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

  const searchReqIdRef = useRef(0)

  const runSearch = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim()
      if (!trimmed) {
        searchReqIdRef.current += 1
        setSearchResults([])
        setSearching(false)
        setSearchOpen(false)
        return
      }
      const reqId = searchReqIdRef.current + 1
      searchReqIdRef.current = reqId
      setSearching(true)
      setSearchOpen(true)
      try {
        const hits = await searchMushaf(trimmed, editionId)
        if (searchReqIdRef.current !== reqId) return
        setSearchResults(hits)
      } finally {
        if (searchReqIdRef.current === reqId) {
          setSearching(false)
        }
      }
    },
    [editionId],
  )

  // Live debounced search as the user types (no need to press Enter or Search)
  useEffect(() => {
    if (isYassarnalMode) return
    const trimmed = searchQuery.trim()
    if (!trimmed) {
      searchReqIdRef.current += 1
      setSearchResults([])
      setSearching(false)
      setSearchOpen(false)
      return
    }
    const timer = window.setTimeout(() => {
      void runSearch(trimmed)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [isYassarnalMode, runSearch, searchQuery])

  const mushafSelectOptions = useMemo(
    () =>
      MUSHAF_EDITIONS.map((ed) => ({
        value: ed.id,
        label: ed.title,
      })),
    [],
  )

  const surahSelectOptions = useMemo(
    () =>
      MUSHAF_SURAHS.map((item) => ({
        value: String(item.number),
        label: `${item.number}. ${item.englishName}`,
      })),
    [],
  )

  const juzSelectOptions = useMemo(
    () =>
      MUSHAF_JUZS.map((j) => ({
        value: String(j.number),
        label: `Juz ${j.number}`,
      })),
    [],
  )

  const translationSelectOptions = useMemo(
    () =>
      TRANSLATION_EDITIONS.map((ed) => ({
        value: ed.id,
        label: ed.language,
        tooltip:
          ed.translator && ed.translator !== ed.label
            ? `${ed.label} — ${ed.translator}`
            : ed.label,
      })),
    [],
  )

  const activeTranslationEdition = useMemo(
    () => TRANSLATION_EDITIONS.find((ed) => ed.id === editionId) ?? TRANSLATION_EDITIONS[0],
    [editionId],
  )

  const sortedBookmarkedAyahs = useMemo(() => {
    return [...bookmarkedAyahs].sort((a, b) => {
      const [s1, a1] = a.split(':').map(Number)
      const [s2, a2] = b.split(':').map(Number)
      if ((s1 || 0) !== (s2 || 0)) return (s1 || 0) - (s2 || 0)
      return (a1 || 0) - (a2 || 0)
    })
  }, [bookmarkedAyahs])

  const handleJumpToBookmarkedAyah = useCallback(
    async (verseKey: string) => {
      const [sNum] = verseKey.split(':').map(Number)
      const meta = getSurahByNumber(sNum || 1)
      setBookmarksOpen(false)
      try {
        const pageMap = await fetchChapterVersePages(meta.number)
        const targetPage = pageMap[verseKey] ?? meta.startPage
        goToPage(targetPage, verseKey)
      } catch {
        const hits = await searchMushaf(verseKey, editionId).catch(() => [])
        goToPage(hits[0]?.pageNumber ?? meta.startPage, verseKey)
      }
    },
    [editionId, goToPage],
  )

  useEffect(() => {
    if (!bookmarksOpen) return
    const handlePointerDown = (e: MouseEvent) => {
      if (bookmarksRef.current && !bookmarksRef.current.contains(e.target as Node)) {
        setBookmarksOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBookmarksOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [bookmarksOpen])

  useEffect(() => {
    if (!settingsOpen) {
      setOpenSettingMenu(null)
      return
    }
    const handlePointerDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [settingsOpen])

  useEffect(() => {
    if (!searchOpen) return
    const handlePointerDown = (e: PointerEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [searchOpen])

  useEffect(() => {
    if (!helpOpen) return
    const handlePointerDown = (e: PointerEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [helpOpen])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isYassarnalMode) {
      if (searchQuery.trim()) setSearchOpen(true)
      return
    }
    void runSearch(searchQuery)
  }

  const handleToggleTranslation = useCallback(() => {
    setSettingsOpen(false)
    setBookmarksOpen(false)
    setHelpOpen(false)
    setShowTranslation((prev) => {
      const next = !prev
      if (next) {
        window.setTimeout(() => {
          const panel = document.getElementById('mushaf-translation-panel')
          if (!panel) return
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
        }, 60)
      }
      return next
    })
  }, [])

  return (
    <SubpageLayout
      shellClassName={cn(
        'reader-shell mushaf-reader-shell',
        isYassarnalMode && 'yassarnal-reader-shell',
        focusMode && !isYassarnalMode && 'is-focus-mode',
      )}
    >
      <div className="subpage-topbar">
        <Link
          to="/get-started"
          className="mushaf-back-btn"
          aria-label="Back to Explore"
        >
          <span className="mushaf-back-arrow" aria-hidden="true">←</span>
          <span className="mushaf-back-label">Back to Explore</span>
        </Link>

        <div className="mushaf-topbar-actions">
          {!isYassarnalMode && (
            <button
              id="mushaf-translation-btn"
              type="button"
              className={cn(
                'mushaf-settings-btn mushaf-translation-btn',
                showTranslation && 'is-mode-active',
              )}
              onClick={(e) => {
                e.currentTarget.blur()
                handleToggleTranslation()
              }}
              aria-pressed={showTranslation}
              aria-controls="mushaf-translation-panel"
              aria-label={showTranslation ? 'Hide translation' : 'Show translation'}
            >
              <span className="mushaf-settings-label">Translation</span>
              <span className="mushaf-settings-icon mushaf-translation-icon" aria-hidden="true">
                <span lang="ar" dir="rtl">ا</span>
                <span className="mushaf-tr-slash">/</span>
                <span className="mushaf-tr-latin">A</span>
              </span>
            </button>
          )}

          <button
            id="mushaf-yassarnal-toggle-btn"
            type="button"
            className={cn('mushaf-settings-btn mushaf-yassarnal-btn', isYassarnalMode && 'is-mode-active')}
            onClick={(e) => {
              e.currentTarget.blur()
              handleToggleReaderMode()
            }}
            aria-pressed={isYassarnalMode}
            aria-label={isYassarnalMode ? 'Switch back to Holy Qur’an' : 'Switch to Yassarnal Qur’an'}
          >
            <span className="mushaf-settings-label">
              {isYassarnalMode ? 'Holy Qur’an' : 'Yassarnal'}
            </span>
            <span className="mushaf-settings-icon mushaf-alif-baa-icon" dir="rtl" lang="ar" aria-hidden="true">
              اب
            </span>
          </button>

          <div className="mushaf-settings-wrap" ref={bookmarksRef}>
            <button
              id="mushaf-bookmarks-btn"
              type="button"
              className={cn('mushaf-settings-btn mushaf-bookmarks-btn', bookmarksOpen && 'is-open')}
              onClick={() => {
                setSettingsOpen(false)
                setHelpOpen(false)
                setBookmarksOpen((prev) => !prev)
              }}
              aria-expanded={bookmarksOpen}
              aria-label="Bookmarks"
            >
              <span className="mushaf-settings-label">Bookmarks</span>
              <span className="mushaf-settings-icon" aria-hidden="true">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill={
                    (isYassarnalMode
                      ? yassarnalBookmarks.length
                      : bookmarkedAyahs.length + bookmarkedPages.length) > 0
                      ? 'currentColor'
                      : 'none'
                  }
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </span>
            </button>

            {bookmarksOpen && (
              <div className="mushaf-bookmarks-panel" role="dialog" aria-label="Bookmarks">
                <div className="mushaf-settings-head">
                  {isYassarnalMode ? (
                    <p className="mushaf-popover-title">Bookmarks</p>
                  ) : (
                    <div className="mushaf-bm-tabs" role="tablist" aria-label="Bookmark type">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={bookmarkTab === 'ayahs'}
                        className={cn('mushaf-bm-tab', bookmarkTab === 'ayahs' && 'is-active')}
                        onClick={() => setBookmarkTab('ayahs')}
                      >
                        Ayahs ({sortedBookmarkedAyahs.length})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={bookmarkTab === 'pages'}
                        className={cn('mushaf-bm-tab', bookmarkTab === 'pages' && 'is-active')}
                        onClick={() => setBookmarkTab('pages')}
                      >
                        Pages ({bookmarkedPages.length})
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    className="mini-action-btn mushaf-settings-close"
                    onClick={() => setBookmarksOpen(false)}
                    aria-label="Close bookmarks"
                  >
                    ✕
                  </button>
                </div>

                <div className="mushaf-bm-list" role="tabpanel">
                  {isYassarnalMode ? (
                    yassarnalBookmarks.length === 0 ? (
                      <p className="mushaf-bm-empty">Click the page ribbon to bookmark a page.</p>
                    ) : (
                      yassarnalBookmarks.map((p) => {
                        const lesson = getLessonForYassarnalPage(p)
                        return (
                          <div key={`ybm-p-${p}`} className="mushaf-bm-row">
                            <button
                              type="button"
                              className="mushaf-bm-item"
                              onClick={() => {
                                goToYassarnalPage(p)
                                setBookmarksOpen(false)
                              }}
                            >
                              <span className="mushaf-bm-item-main">Page {p}</span>
                              <span className="mushaf-bm-item-meta">{lesson.title} →</span>
                            </button>
                            <button
                              type="button"
                              className="mushaf-bm-remove"
                              onClick={() => handleToggleYassarnalBookmark(p)}
                              aria-label={`Remove bookmark for page ${p}`}
                            >
                              ✕
                            </button>
                          </div>
                        )
                      })
                    )
                  ) : bookmarkTab === 'ayahs' ? (
                    sortedBookmarkedAyahs.length === 0 ? (
                      <p className="mushaf-bm-empty">Click an ayah number to bookmark it.</p>
                    ) : (
                      sortedBookmarkedAyahs.map((refKey) => {
                        const [sNum] = refKey.split(':').map(Number)
                        const meta = getSurahByNumber(sNum || 1)
                        return (
                          <div key={`bm-a-${refKey}`} className="mushaf-bm-row">
                            <button
                              type="button"
                              className="mushaf-bm-item"
                              onClick={() => void handleJumpToBookmarkedAyah(refKey)}
                            >
                              <span className="mushaf-bm-item-main">{meta.englishName}</span>
                              <span className="mushaf-bm-item-meta">{refKey} →</span>
                            </button>
                            <button
                              type="button"
                              className="mushaf-bm-remove"
                              onClick={() => dispatch(toggleAyahBookmark(refKey))}
                              aria-label={`Remove bookmark for ayah ${refKey}`}
                            >
                              ✕
                            </button>
                          </div>
                        )
                      })
                    )
                  ) : bookmarkedPages.length === 0 ? (
                    <p className="mushaf-bm-empty">Click the page ribbon to bookmark a page.</p>
                  ) : (
                    bookmarkedPages.map((p) => {
                      const s = getPrimarySurahForPage(p)
                      return (
                        <div key={`bm-p-${p}`} className="mushaf-bm-row">
                          <button
                            type="button"
                            className="mushaf-bm-item"
                            onClick={() => {
                              goToPage(p)
                              setBookmarksOpen(false)
                            }}
                          >
                            <span className="mushaf-bm-item-main">Page {p}</span>
                            <span className="mushaf-bm-item-meta">{s.englishName} →</span>
                          </button>
                          <button
                            type="button"
                            className="mushaf-bm-remove"
                            onClick={() => handleTogglePageBookmark(p)}
                            aria-label={`Remove bookmark for page ${p}`}
                          >
                            ✕
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mushaf-settings-wrap" ref={settingsRef}>
            <button
              id="mushaf-settings-btn"
              type="button"
              className={cn('mushaf-settings-btn', settingsOpen && 'is-open')}
              onClick={() => {
                setBookmarksOpen(false)
                setHelpOpen(false)
                setSettingsOpen((prev) => !prev)
              }}
              aria-expanded={settingsOpen}
              aria-label="Mushaf settings"
            >
              <span className="mushaf-settings-label">Settings</span>
              <span className="mushaf-settings-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                </svg>
              </span>
            </button>

            {settingsOpen && (
              <div
                className={cn('mushaf-settings-panel', isYassarnalMode && 'yassarnal-settings-panel')}
                role="dialog"
                aria-label={isYassarnalMode ? 'Lesson settings' : 'Mushaf settings'}
              >
                <div className="mushaf-settings-head">
                  <p className="mushaf-popover-title">Settings</p>
                  <button
                    type="button"
                    className="mini-action-btn mushaf-settings-close"
                    onClick={() => setSettingsOpen(false)}
                    aria-label="Close settings"
                  >
                    ✕
                  </button>
                </div>

                {isYassarnalMode ? (
                  <div className="mushaf-settings-field">
                    <label htmlFor="reader-lesson-select">Lesson</label>
                    <ThemedSelect
                      id="reader-lesson-select"
                      value={String(yassarnalLesson.number)}
                      options={yassarnalLessonOptions}
                      isOpen={openSettingMenu === 'lesson'}
                      onOpenChange={(open) => setOpenSettingMenu(open ? 'lesson' : null)}
                      ariaLabel="Choose Lesson"
                      onChange={(next) => {
                        const target = YASSARNAL_LESSONS.find((l) => l.number === Number(next))
                        if (target) goToYassarnalPage(target.startPage)
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <div className="mushaf-settings-field">
                      <label htmlFor="reader-mushaf-select">Mushaf</label>
                      <ThemedSelect
                        id="reader-mushaf-select"
                        value={mushafEditionId}
                        options={mushafSelectOptions}
                        isOpen={openSettingMenu === 'mushaf'}
                        onOpenChange={(open) => setOpenSettingMenu(open ? 'mushaf' : null)}
                        ariaLabel="Choose Mushaf edition"
                        onChange={(next) => {
                          if (isValidMushafEditionId(next)) {
                            handleSelectMushaf(next)
                          }
                        }}
                      />
                    </div>

                    <div className="mushaf-settings-field">
                      <label htmlFor="reader-surah-select">Surah</label>
                      <ThemedSelect
                        id="reader-surah-select"
                        value={String(currentSurah.number)}
                        options={surahSelectOptions}
                        isOpen={openSettingMenu === 'surah'}
                        onOpenChange={(open) => setOpenSettingMenu(open ? 'surah' : null)}
                        ariaLabel="Choose Surah"
                        onChange={(next) => {
                          const targetSurah = getSurahByNumber(Number(next))
                          goToPage(targetSurah.startPage)
                        }}
                      />
                    </div>

                    <div className="mushaf-settings-field">
                      <label htmlFor="reader-juz-select">Juz</label>
                      <ThemedSelect
                        id="reader-juz-select"
                        value={String(currentJuz.number)}
                        options={juzSelectOptions}
                        isOpen={openSettingMenu === 'juz'}
                        onOpenChange={(open) => setOpenSettingMenu(open ? 'juz' : null)}
                        ariaLabel="Choose Juz"
                        onChange={(next) => {
                          const j = MUSHAF_JUZS[Number(next) - 1]
                          if (j) goToPage(j.startPage)
                        }}
                      />
                    </div>

                    <div className="mushaf-settings-field">
                      <label htmlFor="reader-translation-select">Translation</label>
                      <ThemedSelect
                        id="reader-translation-select"
                        value={editionId}
                        options={translationSelectOptions}
                        isOpen={openSettingMenu === 'translation'}
                        onOpenChange={(open) => setOpenSettingMenu(open ? 'translation' : null)}
                        ariaLabel="Choose translation edition"
                        onChange={(next) => {
                          setEditionId(next)
                          dispatch(setPreferredEdition(next))
                        }}
                      />
                    </div>

                    <p className="mushaf-settings-hint">
                      <kbd>Space</kbd> play · <kbd>[</kbd> <kbd>]</kbd> ayah · <kbd>←</kbd> <kbd>→</kbd> page
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mushaf-settings-wrap" ref={helpRef}>
            <button
              id="mushaf-help-btn"
              type="button"
              className={cn('mushaf-settings-btn mushaf-help-btn', helpOpen && 'is-open')}
              onClick={() => {
                setBookmarksOpen(false)
                setSettingsOpen(false)
                setHelpOpen((prev) => !prev)
              }}
              aria-expanded={helpOpen}
              aria-label="Help guide"
            >
              <span className="mushaf-settings-label">Help</span>
              <span className="mushaf-settings-icon mushaf-help-icon" aria-hidden="true">
                ?
              </span>
            </button>

            {helpOpen && (
              <div className="mushaf-help-panel" role="dialog" aria-label="Page guide">
                <div className="mushaf-settings-head">
                  <p className="mushaf-popover-title">Quick Guide</p>
                  <button
                    type="button"
                    className="mini-action-btn mushaf-settings-close"
                    onClick={() => setHelpOpen(false)}
                    aria-label="Close help"
                  >
                    ✕
                  </button>
                </div>

                {isYassarnalMode ? (
                  <ul className="mushaf-help-list">
                    <li><strong>← Back:</strong> Return to the Explore page.</li>
                    <li><strong>اب Holy Qur’an:</strong> Switch back to the Mushaf reader.</li>
                    <li><strong>Bookmark icon:</strong> Open your saved lesson pages and jump to one.</li>
                    <li><strong>⚙ Settings:</strong> Jump directly to any lesson.</li>
                    <li><strong>Turn pages:</strong> Click page edges or press <kbd>←</kbd> <kbd>→</kbd>.</li>
                    <li><strong>Save a page:</strong> Click the page ribbon or press <kbd>B</kbd>.</li>
                    <li><strong>Search:</strong> Type a lesson, word (even approximate spelling), or page number.</li>
                  </ul>
                ) : (
                  <div className="mushaf-help-groups">
                    <p className="mushaf-help-group-title">Top Buttons</p>
                    <ul className="mushaf-help-list">
                      <li><strong>← Back:</strong> Return to the Explore page.</li>
                      <li><strong>ا/A Translation:</strong> Show or hide translations for the current page.</li>
                      <li><strong>اب Yassarnal:</strong> Switch to Qa‘idah Yassarnal-Qur’ān lessons in place.</li>
                      <li><strong>Bookmark icon:</strong> Open saved Ayahs and Pages to jump back.</li>
                      <li><strong>⚙ Settings:</strong> Change Mushaf script, Surah, Juz, or translation (hover a language to see its author).</li>
                    </ul>

                    <p className="mushaf-help-group-title">Reading &amp; Audio</p>
                    <ul className="mushaf-help-list">
                      <li><strong>Click an ayah:</strong> Opens the player and plays from that ayah.</li>
                      <li><strong>Drag words:</strong> Select any words (long-press on mobile) to play just that part.</li>
                      <li><strong>Save bookmarks:</strong> Click an ayah number (green underline) or the top page ribbon.</li>
                      <li><strong>Turn pages:</strong> Click page corners/edges or press <kbd>←</kbd> <kbd>→</kbd>.</li>
                      <li><strong>Search:</strong> Accepts close spellings, surah names, <code>2:255</code>, or page numbers.</li>
                    </ul>

                    <p className="mushaf-help-group-title">Audio Bar Controls</p>
                    <ul className="mushaf-help-list">
                      <li><strong>Reciter name:</strong> Switch Makkah/Madinah imams right where you are.</li>
                      <li><strong>Skip buttons:</strong> Jump to previous/next Surah or Ayah.</li>
                      <li><strong>Speed (<code>1x</code>):</strong> Change recitation playback speed.</li>
                      <li><strong>Range:</strong> Loop or play a chosen Surah-to-Surah or Ayah-to-Ayah range.</li>
                      <li><strong>Repeat (<code>1x</code>/<code>3x</code>/<code>∞</code>):</strong> Repeat the current ayah.</li>
                      <li><strong>Hide player:</strong> Click <strong>✕</strong>, or click outside while paused/finished to hide it and clear highlights.</li>
                    </ul>

                    <p className="mushaf-help-keys">
                      <kbd>Space</kbd> play · <kbd>[</kbd> <kbd>]</kbd> ayah · <kbd>←</kbd> <kbd>→</kbd> page · <kbd>T</kbd> translation · <kbd>B</kbd> bookmark
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <header className="mushaf-header">
        <div className="mushaf-title-block">
          {isYassarnalMode ? (
            <>
              <p className="label subpage-kicker">Qa‘idah Yassarnal-Qur’ān</p>
              <h1 className="subpage-title">
                {yassarnalTitleMain}
                {yassarnalTitleSub && <> <em>{yassarnalTitleSub}</em></>}
              </h1>
              <p className="mushaf-meta-line">
                <span className="mushaf-meta-ar" dir="rtl" lang="ar">
                  {yassarnalLesson.arabicTitle}
                </span>
                · Lesson {yassarnalLesson.number === 0 ? 'Intro' : yassarnalLesson.number} ·{' '}
                {isSpread
                  ? `Pages ${yassarnalSpread.rightPage}–${yassarnalSpread.leftPage} of ${TOTAL_YASSARNAL_PAGES}`
                  : `Page ${yassarnalPage} of ${TOTAL_YASSARNAL_PAGES}`}
              </p>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="mushaf-header-tools">
          <form ref={searchRef} className="mushaf-search-wrap" onSubmit={(e) => void handleSearchSubmit(e)}>
            <input
              id="mushaf-search-input"
              type="search"
              className="editorial-search mushaf-search-input"
              placeholder={
                isYassarnalMode
                  ? 'Search lesson, English text, or page #'
                  : 'Search verse, Surah, 2:255, or page #'
              }
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (isYassarnalMode) setSearchOpen(Boolean(e.target.value.trim()))
              }}
              onFocus={() => {
                if (isYassarnalMode) {
                  if (searchQuery.trim()) setSearchOpen(true)
                } else if (searchQuery.trim() && (searchResults.length > 0 || searching)) {
                  setSearchOpen(true)
                }
              }}
              aria-label={
                isYassarnalMode
                  ? "Search Yassarnal Qur'an lessons or page numbers"
                  : 'Search Quran verses, Surahs, or Mushaf page numbers'
              }
            />

            {searchOpen && (
              <div className="mushaf-search-panel" role="region" aria-label="Search results">
                <div className="mushaf-audio-actions" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="mushaf-popover-title" style={{ marginBottom: 0 }}>
                    {isYassarnalMode
                      ? `Results (${yassarnalSearchResults.length})`
                      : searching
                        ? 'Searching Qur’an…'
                        : `Results (${searchResults.length})`}
                  </span>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => setSearchOpen(false)}
                  >
                    Close
                  </button>
                </div>
                {isYassarnalMode ? (
                  yassarnalSearchResults.length === 0 ? (
                    <p className="mushaf-empty-note">
                      No matches found. Try a lesson topic, keyword, or page number 1–{TOTAL_YASSARNAL_PAGES}.
                    </p>
                  ) : (
                    yassarnalSearchResults.map((hit) => (
                      <button
                        key={hit.pageNumber}
                        type="button"
                        className="mushaf-search-item"
                        onClick={() => {
                          goToYassarnalPage(hit.pageNumber)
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
                  )
                ) : !searching && searchResults.length === 0 ? (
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
        </div>
      </header>

      {isYassarnalMode ? (
        <Suspense
          fallback={
            <div className="mushaf-page-skeleton" role="status" aria-label="Loading Yassarnal Qur'an">
              <span className="mushaf-skeleton-ring" />
            </div>
          }
        >
          <YassarnalBook
            currentPage={yassarnalPage}
            isSpread={isSpread}
            bookmarkedPages={yassarnalBookmarks}
            onPageChange={goToYassarnalPage}
            onTogglePageBookmark={handleToggleYassarnalBookmark}
          />
        </Suspense>
      ) : (
        <MushafBook
          currentPage={currentPage}
          isSpread={isSpread}
          edition={activeMushaf}
          bookmarkedPages={bookmarkedPages}
          bookmarkedAyahs={bookmarkedAyahs}
          activeAyahKey={activeAyahKey}
          activeWordHighlight={activeWordHighlight}
          selectionClearNonce={selectionClearNonce}
          onPageChange={(page) => goToPage(page)}
          onTogglePageBookmark={handleTogglePageBookmark}
          onToggleAyahBookmark={handleToggleAyahBookmark}
          onAyahClick={handleMushafAyahClick}
          onWordRangeSelect={handleWordRangeSelect}
        />
      )}

      {!isYassarnalMode && showTranslation && (
        <section
          className="mushaf-companion"
          id="mushaf-translation-panel"
          aria-label="Page translation and verse controls"
        >
          <div className="mushaf-companion-head">
            <div>
              <h2 className="mushaf-companion-title">
                Page Translation
              </h2>
              <p className="mushaf-companion-sub">
                {isSpread
                  ? `Showing verses on Pages ${rightPage} and ${leftPage}`
                  : `Showing verses on Page ${currentPage}`}
                {` · ${activeTranslationEdition.label} (${activeTranslationEdition.language})`}
              </p>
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
                const surahGroups: Array<{
                  surahNumber: number
                  surahEnglishName: string
                  verses: MushafPageVerse[]
                }> = []
                for (const verse of pageVerses) {
                  const last = surahGroups[surahGroups.length - 1]
                  if (last && last.surahNumber === verse.surahNumber) {
                    last.verses.push(verse)
                  } else {
                    surahGroups.push({
                      surahNumber: verse.surahNumber,
                      surahEnglishName: verse.surahEnglishName,
                      verses: [verse],
                    })
                  }
                }
                return (
                  <div key={`comp-col-${pageNum}`} className="mushaf-companion-page-col">
                    <p className="mushaf-companion-col-label">Page {pageNum}</p>
                    {surahGroups.map((group) => (
                      <div key={`comp-s-${pageNum}-${group.surahNumber}`} className="mushaf-companion-surah-group">
                        <h3 className="mushaf-companion-surah-heading">{group.surahEnglishName}</h3>
                        <ol className="mushaf-ayah-list">
                          {group.verses.map((verse) => {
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
                                {verse.translation && (
                                  <p className="ayah-translation-text">
                                    <span className="ayah-num-inline">{verse.ayahNumber}.</span>{' '}
                                    {verse.translation}
                                  </p>
                                )}
                              </li>
                            )
                          })}
                        </ol>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {!isYassarnalMode && (
        <QuranAudioPlayer
          isOpen={audioPlayerOpen}
          activeEdition={activeMushaf}
          initialSurahNumber={currentSurah.number}
          playRequest={audioPlayRequest}
          selectedWordRange={selectedWordRange}
          onClose={handleCloseAudioPlayer}
          onActiveAyahChange={handleActiveAyahChange}
          onActiveWordChange={setActiveWordHighlight}
          onActiveSurahChange={handleActiveSurahChange}
          onPlaybackChange={handlePlaybackChange}
        />
      )}
    </SubpageLayout>
  )
}

export default ReadQuranView
