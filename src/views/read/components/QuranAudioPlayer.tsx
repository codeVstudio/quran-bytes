import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildMp3QuranSurahUrl,
  fetchAyahAudioByChapter,
  fetchChapterAudioFiles,
  fetchChapterVersePages,
  fetchMergedReciters,
  fetchPrimaryReciters,
  findMp3QuranFallbackUrl,
  type AudioReciter,
  type AyahAudioFile,
  type ChapterAudioFile,
} from '@/services/quranAudioApi'
import { cn } from '@/utils/classNames'
import { getSurahByNumber } from '../mushafCatalog'
import type { MushafEdition } from '../mushafEditions'
import {
  findActiveWordHighlight,
  normalizeRecitationSegments,
  type ActiveWordHighlight,
  type NormalizedSegment,
} from '../utils/arabicWordTokens'
import AudioRangePanel, {
  compareVerseRefs,
  formatRangeChipLabel,
  type AudioRangeConfig,
} from './AudioRangePanel'
import ReciterPicker from './ReciterPicker'

export type PlaybackMode = 'surah' | 'ayah'
export type AyahRepeatMode = 1 | 3 | 'inf'

export interface AudioPlayRequest {
  surahNumber: number
  mode?: PlaybackMode
  ayahKey?: string
  nonce: number
}

export interface QuranAudioPlayerProps {
  isOpen: boolean
  activeEdition: MushafEdition
  initialSurahNumber: number
  playRequest: AudioPlayRequest | null
  onClose: () => void
  onActiveAyahChange?: (verseKey: string | null, pageNumber?: number) => void
  onActiveWordChange?: (highlight: ActiveWordHighlight | null) => void
  onActiveSurahChange?: (surahNumber: number, startPage: number) => void
  onPlaybackChange?: (isPlaying: boolean, surahNumber: number) => void
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const
const REPEAT_OPTIONS: Array<{ value: AyahRepeatMode; label: string }> = [
  { value: 1, label: '1x' },
  { value: 3, label: '3x' },
  { value: 'inf', label: '∞' },
]

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const total = Math.floor(sec)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

export function QuranAudioPlayer({
  isOpen,
  activeEdition,
  initialSurahNumber,
  playRequest,
  onClose,
  onActiveAyahChange,
  onActiveWordChange,
  onActiveSurahChange,
  onPlaybackChange,
}: QuranAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const fallbackAttemptedRef = useRef(false)
  const repeatCountRef = useRef(0)
  const pendingAutoPlayRef = useRef(false)
  const lastHandledNonceRef = useRef<number | null>(null)
  const desiredAyahKeyRef = useRef<string | null>(null)
  const bismillahUrlRef = useRef<string | null>(null)
  const lastWordKeyRef = useRef<string>('')

  const mergedLoadedRef = useRef(false)
  const [reciters, setReciters] = useState<AudioReciter[]>([])
  const [recitersLoading, setRecitersLoading] = useState(false)
  const [recitersError, setRecitersError] = useState<string | null>(null)
  const [selectedReciter, setSelectedReciter] = useState<AudioReciter | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)
  const [range, setRange] = useState<AudioRangeConfig>({ kind: 'none' })

  const mode: PlaybackMode =
    selectedReciter && !selectedReciter.supportsAyahByAyah ? 'surah' : 'ayah'
  const [surahNumber, setSurahNumber] = useState<number>(initialSurahNumber)
  const [speed, setSpeed] = useState<number>(1)
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true)
  const [repeatMode, setRepeatMode] = useState<AyahRepeatMode>(1)

  const chapterFilesRef = useRef<ChapterAudioFile[]>([])
  const [ayahFiles, setAyahFiles] = useState<AyahAudioFile[]>([])
  const [versePageMap, setVersePageMap] = useState<Record<string, number>>({})
  const [playingBismillah, setPlayingBismillah] = useState<boolean>(false)
  const [currentAyahIndex, setCurrentAyahIndex] = useState<number>(0)
  const [currentSrc, setCurrentSrc] = useState<string>('')

  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const surahMeta = useMemo(() => getSurahByNumber(surahNumber), [surahNumber])
  const currentAyah = mode === 'ayah' ? ayahFiles[currentAyahIndex] ?? null : null

  const pickDefaultReciter = (list: AudioReciter[], prev: AudioReciter | null): AudioReciter | null => {
    if (prev && list.some((r) => r.uid === prev.uid)) {
      return list.find((r) => r.uid === prev.uid) ?? prev
    }
    const alafasy = list.find((r) => r.source === 'quran-com' && /afasy/i.test(r.name))
    const firstPrimary = list.find((r) => r.source === 'quran-com')
    return alafasy ?? firstPrimary ?? list[0] ?? null
  }

  const loadFullReciters = useCallback(async () => {
    if (mergedLoadedRef.current) return
    setRecitersLoading(true)
    setRecitersError(null)
    try {
      const result = await fetchMergedReciters()
      mergedLoadedRef.current = true
      setReciters(result.reciters)
      setSelectedReciter((prev) => pickDefaultReciter(result.reciters, prev))
    } catch (err) {
      setRecitersError(
        err instanceof Error ? err.message : 'Unable to load reciters right now.',
      )
    } finally {
      setRecitersLoading(false)
    }
  }, [])

  const loadReciters = useCallback(async () => {
    setRecitersLoading(true)
    setRecitersError(null)
    try {
      // Load lightweight primary directory first for instant playback; fall back immediately if empty
      const primary = await fetchPrimaryReciters()
      if (primary.length > 0) {
        setReciters(primary)
        setSelectedReciter((prev) => pickDefaultReciter(primary, prev))
        setRecitersLoading(false)
        return
      }
      await loadFullReciters()
    } catch {
      await loadFullReciters()
    }
  }, [loadFullReciters])

  // Lazily fetch full merged directory (incl. MP3Quran) only when user opens the reciter picker
  useEffect(() => {
    if (pickerOpen && !mergedLoadedRef.current) {
      void loadFullReciters()
    }
  }, [loadFullReciters, pickerOpen])

  // Fetch merged reciter directory when player opens for the first time
  useEffect(() => {
    if (isOpen && reciters.length === 0 && !recitersLoading) {
      void loadReciters()
    }
  }, [isOpen, loadReciters, reciters.length, recitersLoading])

  // Respond to external play requests (e.g., toolbar "Listen" or companion panel ayah "Play")
  useEffect(() => {
    if (!playRequest || lastHandledNonceRef.current === playRequest.nonce) return
    lastHandledNonceRef.current = playRequest.nonce
    pendingAutoPlayRef.current = true
    setSurahNumber(playRequest.surahNumber)
    if (playRequest.ayahKey) {
      desiredAyahKeyRef.current = playRequest.ayahKey
    }
    if (playRequest.ayahKey || playRequest.mode === 'ayah') {
      if (selectedReciter && !selectedReciter.supportsAyahByAyah) {
        // Silently switch to a reciter supporting ayah-by-ayah when user taps a specific verse
        const ayahReady = reciters.find((r) => r.supportsAyahByAyah)
        if (ayahReady) {
          setSelectedReciter(ayahReady)
        } else {
          setNotice('Ayah-by-Ayah playback is not available for this reciter.')
          return
        }
      }
      if (
        mode === 'ayah' &&
        playRequest.surahNumber === surahNumber &&
        playRequest.ayahKey &&
        ayahFiles.length > 0 &&
        ayahFiles[0].surahNumber === surahNumber
      ) {
        const idx = ayahFiles.findIndex((f) => f.verseKey === playRequest.ayahKey)
        if (idx >= 0) {
          desiredAyahKeyRef.current = null
          repeatCountRef.current = 0
          setCurrentAyahIndex(idx)
          if (idx === 0 && surahNumber !== 1 && surahNumber !== 9 && bismillahUrlRef.current) {
            setPlayingBismillah(true)
            setCurrentSrc(bismillahUrlRef.current)
          } else {
            setPlayingBismillah(false)
            setCurrentSrc(ayahFiles[idx].url)
          }
        }
      }
    }
  }, [ayahFiles, mode, playRequest, reciters, selectedReciter, surahNumber])

  // Always keep Mushaf synced to the active surah while playing in Full Surah mode
  useEffect(() => {
    if (!isOpen || mode !== 'surah' || !isPlaying) return
    onActiveSurahChange?.(surahNumber, getSurahByNumber(surahNumber).startPage)
  }, [isOpen, isPlaying, mode, onActiveSurahChange, surahNumber])

  // Notify parent when active ayah changes (auto-follow pages while playing; never snap back while paused)
  useEffect(() => {
    if (!isOpen || mode !== 'ayah' || !currentAyah) {
      onActiveAyahChange?.(null)
      return
    }
    if (currentAyah.surahNumber !== surahNumber) {
      return
    }
    const followPage = isPlaying ? versePageMap[currentAyah.verseKey] : undefined
    if (playingBismillah) {
      onActiveAyahChange?.(null, followPage)
      return
    }
    onActiveAyahChange?.(currentAyah.verseKey, followPage)
  }, [currentAyah, isOpen, isPlaying, mode, onActiveAyahChange, playingBismillah, surahNumber, versePageMap])

  useEffect(() => {
    onPlaybackChange?.(isPlaying, surahNumber)
  }, [isPlaying, onPlaybackChange, surahNumber])

  // Cleanup active ayah highlight on unmount
  useEffect(() => {
    return () => {
      onActiveAyahChange?.(null)
    }
  }, [onActiveAyahChange])

  // Keep native playbackRate synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed
    }
  }, [speed, currentSrc])

  // Load chapter audio list or single-surah MP3Quran stream
  const loadSurahStream = useCallback(
    async (reciter: AudioReciter, targetSurah: number) => {
      setIsLoadingStream(true)
      setError(null)
      setNotice(null)
      fallbackAttemptedRef.current = false
      setCurrentTime(0)
      setDuration(0)

      try {
        if (reciter.source === 'quran-com') {
          const cached = chapterFilesRef.current
          const files =
            cached.length > 0 && cached[0] && reciter.uid.startsWith('qc:')
              ? cached
              : await fetchChapterAudioFiles(reciter.id)
          chapterFilesRef.current = files
          const match = files.find((f) => f.chapterNumber === targetSurah)
          if (match?.audioUrl) {
            setCurrentSrc(match.audioUrl)
            return
          }
          // Primary didn't have this surah -> silently fall back
          const fbUrl = await findMp3QuranFallbackUrl(reciter, targetSurah)
          if (fbUrl) {
            fallbackAttemptedRef.current = true
            setCurrentSrc(fbUrl)
            return
          }
          throw new Error(`Audio for Surah ${targetSurah} is unavailable for this reciter.`)
        } else {
          if (!reciter.mp3QuranMoshaf) {
            throw new Error('Missing stream metadata for this reciter.')
          }
          const { surahList } = reciter.mp3QuranMoshaf
          if (surahList.length > 0 && !surahList.includes(targetSurah)) {
            throw new Error(
              `${reciter.name} does not include Surah ${targetSurah} in this edition.`,
            )
          }
          const url = buildMp3QuranSurahUrl(reciter.mp3QuranMoshaf, targetSurah)
          if (!url) throw new Error('Unable to build surah audio URL.')
          setCurrentSrc(url)
        }
      } catch (err) {
        if (reciter.source === 'quran-com') {
          const fbUrl = await findMp3QuranFallbackUrl(reciter, targetSurah)
          if (fbUrl) {
            fallbackAttemptedRef.current = true
            setCurrentSrc(fbUrl)
            return
          }
        }
        setCurrentSrc('')
        setIsPlaying(false)
        setError(err instanceof Error ? err.message : 'Unable to load surah audio.')
      } finally {
        setIsLoadingStream(false)
      }
    },
    [],
  )

  // Clear cached chapterFiles when reciter changes
  const prevReciterUidRef = useRef<string | null>(null)
  useEffect(() => {
    if (!selectedReciter) return
    if (prevReciterUidRef.current !== selectedReciter.uid) {
      prevReciterUidRef.current = selectedReciter.uid
      chapterFilesRef.current = []
      setAyahFiles([])
      bismillahUrlRef.current = null
      setPlayingBismillah(false)
      onActiveWordChange?.(null)
      setCurrentAyahIndex(0)
    }
  }, [onActiveWordChange, selectedReciter])

  // Load audio whenever player is open and reciter / surah / mode changes
  useEffect(() => {
    if (!isOpen || !selectedReciter) return

    let cancelled = false
    const run = async () => {
      if (mode === 'surah') {
        if (selectedReciter.source === 'quran-com') {
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          fallbackAttemptedRef.current = false
          setCurrentTime(0)
          setDuration(0)
          try {
            const files = await fetchChapterAudioFiles(selectedReciter.id)
            if (cancelled) return
            chapterFilesRef.current = files
            const match = files.find((f) => f.chapterNumber === surahNumber)
            if (match?.audioUrl) {
              setCurrentSrc(match.audioUrl)
              return
            }
            const fbUrl = await findMp3QuranFallbackUrl(selectedReciter, surahNumber)
            if (cancelled) return
            if (fbUrl) {
              fallbackAttemptedRef.current = true
              setCurrentSrc(fbUrl)
              return
            }
            throw new Error(`Surah ${surahNumber} audio is unavailable for this reciter.`)
          } catch (err) {
            if (cancelled) return
            // Silently fall back only if primary audio is unavailable
            const fbUrl = await findMp3QuranFallbackUrl(selectedReciter, surahNumber)
            if (cancelled) return
            if (fbUrl) {
              fallbackAttemptedRef.current = true
              setCurrentSrc(fbUrl)
            } else {
              setCurrentSrc('')
              setIsPlaying(false)
              setError(err instanceof Error ? err.message : 'Unable to load surah audio.')
            }
          } finally {
            if (!cancelled) setIsLoadingStream(false)
          }
        } else {
          await loadSurahStream(selectedReciter, surahNumber)
        }
      } else {
        // Always play ayah-by-ayah when available
        if (selectedReciter.ayahRecitationId === null) {
          return
        }

        setIsLoadingStream(true)
        setError(null)
        setNotice(null)
        repeatCountRef.current = 0
        setCurrentTime(0)
        setDuration(0)

        try {
          const needsBismillahLookup = surahNumber !== 1 && surahNumber !== 9
          const [files, pageMap, fatihahFiles] = await Promise.all([
            fetchAyahAudioByChapter(selectedReciter.ayahRecitationId, surahNumber),
            fetchChapterVersePages(surahNumber).catch(() => ({} as Record<string, number>)),
            needsBismillahLookup
              ? fetchAyahAudioByChapter(selectedReciter.ayahRecitationId, 1).catch(() => [])
              : Promise.resolve([]),
          ])
          if (cancelled) return
          if (files.length === 0) {
            throw new Error('No ayah audio files returned for this surah.')
          }
          setVersePageMap((prev) => ({ ...prev, ...pageMap }))
          setAyahFiles(files)
          const targetKey = desiredAyahKeyRef.current
          const matchesCurrentSurah =
            Boolean(targetKey) && Number(targetKey?.split(':')[0]) === surahNumber
          const foundIdx =
            matchesCurrentSurah && targetKey
              ? files.findIndex((f) => f.verseKey === targetKey)
              : -1
          const idx = foundIdx >= 0 ? foundIdx : 0
          if (matchesCurrentSurah) {
            desiredAyahKeyRef.current = null
          }
          setCurrentAyahIndex(idx)
          const bismillahAyah = needsBismillahLookup
            ? fatihahFiles.find((f) => f.verseKey === '1:1') ?? null
            : null
          const bismillahAudioUrl = bismillahAyah?.url ?? null
          if (bismillahAyah) {
            bismillahUrlRef.current = bismillahAyah.url
          } else if (surahNumber === 1) {
            const first = files.find((f) => f.verseKey === '1:1')
            bismillahUrlRef.current = first?.url ?? null
          }
          if (idx === 0 && bismillahAudioUrl) {
            setPlayingBismillah(true)
            setCurrentSrc(bismillahAudioUrl)
          } else {
            setPlayingBismillah(false)
            setCurrentSrc(files[idx].url)
          }
        } catch (err) {
          if (cancelled) return
          setAyahFiles([])
          setPlayingBismillah(false)
          setCurrentSrc('')
          setIsPlaying(false)
          setError(err instanceof Error ? err.message : 'Unable to load ayah audio.')
        } finally {
          if (!cancelled) setIsLoadingStream(false)
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [isOpen, loadSurahStream, mode, selectedReciter, surahNumber])

  // High-frequency (60fps) word-by-word tracking from recitation millisecond segments
  const activeSegments = useMemo<NormalizedSegment[]>(() => {
    if (mode !== 'ayah' || playingBismillah) return []
    return normalizeRecitationSegments(currentAyah?.segments)
  }, [currentAyah, mode, playingBismillah])

  const activeWordVerseKey = playingBismillah ? '' : currentAyah?.verseKey ?? ''
  const activeSegmentsRef = useRef<NormalizedSegment[]>(activeSegments)
  const activeWordVerseKeyRef = useRef<string>(activeWordVerseKey)
  activeSegmentsRef.current = activeSegments
  activeWordVerseKeyRef.current = activeWordVerseKey

  const syncWordNow = useCallback(() => {
    const audio = audioRef.current
    const segs = activeSegmentsRef.current
    const vKey = activeWordVerseKeyRef.current
    if (!audio || !vKey || segs.length === 0) {
      if (lastWordKeyRef.current !== '') {
        lastWordKeyRef.current = ''
        onActiveWordChange?.(null)
      }
      return
    }
    const ms = audio.currentTime * 1000
    const hit = findActiveWordHighlight(segs, ms, vKey)
    const nextKey = hit ? `${hit.verseKey}:${hit.startIdx}-${hit.endIdx}` : ''
    if (nextKey !== lastWordKeyRef.current) {
      lastWordKeyRef.current = nextKey
      onActiveWordChange?.(hit)
    }
  }, [onActiveWordChange])

  // Clear stale word highlight immediately when switching verses
  useEffect(() => {
    lastWordKeyRef.current = ''
    onActiveWordChange?.(null)
  }, [activeWordVerseKey, onActiveWordChange])

  // Continuous rAF loop while playing (never terminates on transient buffering)
  useEffect(() => {
    if (!isOpen || mode !== 'ayah' || !activeWordVerseKey || activeSegments.length === 0) {
      return
    }

    syncWordNow()
    if (!isPlaying) return

    let rafId = 0
    const tick = () => {
      syncWordNow()
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [activeSegments, activeWordVerseKey, currentSrc, isOpen, isPlaying, mode, syncWordNow])

  // Clear active word highlight on unmount
  useEffect(() => {
    return () => {
      onActiveWordChange?.(null)
    }
  }, [onActiveWordChange])

  // Sync <audio> src & auto-play when requested
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSrc || !isOpen) return
    if (audio.src !== currentSrc) {
      audio.src = currentSrc
      audio.playbackRate = speed
      audio.load()
    }
    if (pendingAutoPlayRef.current) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true)
          setError(null)
        })
        .catch(() => {
          // Browser autoplay policy may pause until user clicks Play
          setIsPlaying(false)
        })
    }
  }, [currentSrc, isOpen, speed])

  const handleTogglePlay = async () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      pendingAutoPlayRef.current = false
      audio.pause()
      setIsPlaying(false)
      return
    }
    if (!currentSrc) {
      if (selectedReciter) {
        pendingAutoPlayRef.current = true
        void loadSurahStream(selectedReciter, surahNumber)
      }
      return
    }
    try {
      pendingAutoPlayRef.current = true
      await audio.play()
      setIsPlaying(true)
      setError(null)
    } catch {
      setError('Unable to start audio playback in this browser.')
    }
  }

  const handleApplyRange = (nextRange: AudioRangeConfig) => {
    setRange(nextRange)
    setError(null)
    setNotice(null)
    if (nextRange.kind === 'none') return

    pendingAutoPlayRef.current = true
    repeatCountRef.current = 0

    if (nextRange.kind === 'surah') {
      setPlayingBismillah(false)
      if (surahNumber === nextRange.fromSurah) {
        if (audioRef.current && currentSrc) {
          audioRef.current.currentTime = 0
          void audioRef.current.play().catch(() => setIsPlaying(false))
        }
      } else {
        setSurahNumber(nextRange.fromSurah)
      }
      return
    }

    // Ayah -> Ayah range
    if (selectedReciter && !selectedReciter.supportsAyahByAyah) {
      const ayahReady = reciters.find((r) => r.supportsAyahByAyah)
      if (ayahReady) {
        setSelectedReciter(ayahReady)
      } else {
        setNotice('Ayah-by-Ayah range is not available right now.')
        setRange({ kind: 'none' })
        return
      }
    }

    const startKey = `${nextRange.fromSurah}:${nextRange.fromAyah}`

    if (
      mode === 'ayah' &&
      surahNumber === nextRange.fromSurah &&
      ayahFiles.length > 0 &&
      ayahFiles[0].surahNumber === nextRange.fromSurah
    ) {
      const idx = Math.max(
        0,
        ayahFiles.findIndex((f) => f.verseKey === startKey),
      )
      desiredAyahKeyRef.current = null
      setCurrentAyahIndex(idx)
      if (
        idx === 0 &&
        nextRange.fromSurah !== 1 &&
        nextRange.fromSurah !== 9 &&
        bismillahUrlRef.current
      ) {
        setPlayingBismillah(true)
        setCurrentSrc(bismillahUrlRef.current)
      } else {
        setPlayingBismillah(false)
        setCurrentSrc(ayahFiles[idx].url)
      }
    } else {
      desiredAyahKeyRef.current = startKey
      setSurahNumber(nextRange.fromSurah)
    }
  }

  const handleStepSurah = (delta: number) => {
    const minSurah = range.kind === 'none' ? 1 : range.fromSurah
    const maxSurah = range.kind === 'none' ? 114 : range.toSurah
    const next = Math.max(minSurah, Math.min(maxSurah, surahNumber + delta))
    if (next === surahNumber) return
    desiredAyahKeyRef.current = null
    lastWordKeyRef.current = ''
    setPlayingBismillah(false)
    pendingAutoPlayRef.current = isPlaying
    setSurahNumber(next)
    onActiveSurahChange?.(next, getSurahByNumber(next).startPage)
  }

  const handleStepAyah = (delta: number) => {
    if (ayahFiles.length === 0) return
    const currAyahNum = ayahFiles[currentAyahIndex]?.ayahNumber ?? 1
    if (range.kind === 'ayah') {
      if (
        delta < 0 &&
        compareVerseRefs(surahNumber, currAyahNum, range.fromSurah, range.fromAyah) <= 0
      ) {
        return
      }
      if (
        delta > 0 &&
        !playingBismillah &&
        compareVerseRefs(surahNumber, currAyahNum, range.toSurah, range.toAyah) >= 0
      ) {
        return
      }
    }
    if (playingBismillah) {
      if (delta > 0) {
        repeatCountRef.current = 0
        pendingAutoPlayRef.current = isPlaying
        setPlayingBismillah(false)
        setCurrentAyahIndex(0)
        setCurrentSrc(ayahFiles[0].url)
        onActiveAyahChange?.(
          ayahFiles[0].verseKey,
          versePageMap[ayahFiles[0].verseKey],
        )
        return
      }
      const minSurah = range.kind === 'surah' ? range.fromSurah : 1
      if (surahNumber > minSurah) {
        setPlayingBismillah(false)
        pendingAutoPlayRef.current = isPlaying
        setSurahNumber(surahNumber - 1)
      }
      return
    }
    const nextIdx = currentAyahIndex + delta
    if (nextIdx < 0) {
      const minSurah = range.kind === 'surah' ? range.fromSurah : 1
      if (surahNumber > minSurah) {
        pendingAutoPlayRef.current = isPlaying
        setSurahNumber(surahNumber - 1)
      }
      return
    }
    if (nextIdx >= ayahFiles.length) {
      const maxSurah =
        range.kind === 'surah'
          ? range.toSurah
          : range.kind === 'ayah'
            ? range.toSurah
            : 114
      if (surahNumber < maxSurah) {
        pendingAutoPlayRef.current = isPlaying
        setSurahNumber(surahNumber + 1)
      }
      return
    }
    repeatCountRef.current = 0
    pendingAutoPlayRef.current = isPlaying
    setPlayingBismillah(false)
    setCurrentAyahIndex(nextIdx)
    setCurrentSrc(ayahFiles[nextIdx].url)
    onActiveAyahChange?.(
      ayahFiles[nextIdx].verseKey,
      versePageMap[ayahFiles[nextIdx].verseKey],
    )
  }

  const handleEnded = () => {
    if (mode === 'ayah') {
      if (playingBismillah) {
        repeatCountRef.current = 0
        pendingAutoPlayRef.current = true
        setPlayingBismillah(false)
        if (ayahFiles[0]) {
          setCurrentAyahIndex(0)
          setCurrentSrc(ayahFiles[0].url)
        } else {
          setIsPlaying(false)
        }
        return
      }
      repeatCountRef.current += 1
      if (repeatMode === 'inf' || repeatCountRef.current < repeatMode) {
        const audio = audioRef.current
        if (audio) {
          audio.currentTime = 0
          void audio.play().catch(() => setIsPlaying(false))
        }
        return
      }
      repeatCountRef.current = 0

      // Enforce Ayah -> Ayah range end/loop
      if (range.kind === 'ayah') {
        const currAyahNum = ayahFiles[currentAyahIndex]?.ayahNumber ?? 1
        if (compareVerseRefs(surahNumber, currAyahNum, range.toSurah, range.toAyah) >= 0) {
          if (range.loop) {
            pendingAutoPlayRef.current = true
            const startKey = `${range.fromSurah}:${range.fromAyah}`
            if (range.fromSurah === surahNumber && ayahFiles[0]?.surahNumber === surahNumber) {
              const startIdx = Math.max(
                0,
                ayahFiles.findIndex((f) => f.verseKey === startKey),
              )
              setCurrentAyahIndex(startIdx)
              setCurrentSrc(ayahFiles[startIdx].url)
            } else {
              desiredAyahKeyRef.current = startKey
              setSurahNumber(range.fromSurah)
            }
          } else {
            pendingAutoPlayRef.current = false
            setIsPlaying(false)
          }
          return
        }
      }

      if (currentAyahIndex + 1 < ayahFiles.length) {
        const nextIdx = currentAyahIndex + 1
        pendingAutoPlayRef.current = true
        setCurrentAyahIndex(nextIdx)
        setCurrentSrc(ayahFiles[nextIdx].url)
        return
      }

      if (range.kind === 'ayah' && surahNumber < range.toSurah) {
        pendingAutoPlayRef.current = true
        setSurahNumber(surahNumber + 1)
        return
      }

      if (range.kind === 'surah') {
        if (surahNumber < range.toSurah) {
          pendingAutoPlayRef.current = true
          setSurahNumber(surahNumber + 1)
        } else if (range.loop) {
          pendingAutoPlayRef.current = true
          setSurahNumber(range.fromSurah)
        } else {
          pendingAutoPlayRef.current = false
          setIsPlaying(false)
        }
        return
      }

      if (autoPlayNext && surahNumber < 114) {
        pendingAutoPlayRef.current = true
        setSurahNumber(surahNumber + 1)
        return
      }
      pendingAutoPlayRef.current = false
      setIsPlaying(false)
      onActiveAyahChange?.(null)
      return
    }

    // Full Surah mode
    if (range.kind === 'surah') {
      if (surahNumber < range.toSurah) {
        pendingAutoPlayRef.current = true
        setSurahNumber(surahNumber + 1)
      } else if (range.loop) {
        pendingAutoPlayRef.current = true
        setSurahNumber(range.fromSurah)
      } else {
        pendingAutoPlayRef.current = false
        setIsPlaying(false)
      }
      return
    }

    if (autoPlayNext && surahNumber < 114) {
      pendingAutoPlayRef.current = true
      setSurahNumber(surahNumber + 1)
    } else {
      pendingAutoPlayRef.current = false
      setIsPlaying(false)
    }
  }

  const handleAudioError = async () => {
    // Stream-level fallback for Full Surah mode on primary Quran.com URLs
    if (
      mode === 'surah' &&
      selectedReciter &&
      selectedReciter.source === 'quran-com' &&
      !fallbackAttemptedRef.current
    ) {
      fallbackAttemptedRef.current = true
      const fbUrl = await findMp3QuranFallbackUrl(selectedReciter, surahNumber)
      if (fbUrl && fbUrl !== currentSrc) {
        pendingAutoPlayRef.current = true
        setCurrentSrc(fbUrl)
        return
      }
    }
    setIsPlaying(false)
    setNotice(null)
    setError('Audio stream unavailable right now. Please retry or pick another reciter.')
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = Number(e.target.value)
    if (audioRef.current && Number.isFinite(targetTime)) {
      audioRef.current.currentTime = targetTime
      setCurrentTime(targetTime)
      syncWordNow()
    }
  }

  const handleRetry = () => {
    setError(null)
    setNotice(null)
    fallbackAttemptedRef.current = false
    if (!selectedReciter) {
      void loadReciters()
      return
    }
    pendingAutoPlayRef.current = true
    if (mode === 'ayah' && selectedReciter.ayahRecitationId !== null) {
      setIsLoadingStream(true)
      setPlayingBismillah(false)
      void fetchAyahAudioByChapter(selectedReciter.ayahRecitationId, surahNumber)
        .then((files) => {
          setAyahFiles(files)
          const idx = Math.min(currentAyahIndex, Math.max(0, files.length - 1))
          if (files[idx]) setCurrentSrc(files[idx].url)
        })
        .catch(() => setError('Unable to load ayah audio right now.'))
        .finally(() => setIsLoadingStream(false))
    } else {
      void loadSurahStream(selectedReciter, surahNumber)
    }
  }

  const handleClose = () => {
    pendingAutoPlayRef.current = false
    audioRef.current?.pause()
    setIsPlaying(false)
    setPlayingBismillah(false)
    setPickerOpen(false)
    setRangeOpen(false)
    onActiveAyahChange?.(null)
    onClose()
  }

  if (!isOpen) {
    return null
  }

  const currAyahNumber = currentAyah?.ayahNumber ?? 1
  const isPrevSurahDisabled =
    range.kind === 'none' ? surahNumber <= 1 : surahNumber <= range.fromSurah
  const isNextSurahDisabled =
    range.kind === 'none' ? surahNumber >= 114 : surahNumber >= range.toSurah
  const isPrevAyahDisabled =
    range.kind === 'ayah'
      ? compareVerseRefs(surahNumber, currAyahNumber, range.fromSurah, range.fromAyah) <= 0
      : currentAyahIndex <= 0 && surahNumber <= 1
  const isNextAyahDisabled =
    range.kind === 'ayah'
      ? !playingBismillah &&
        compareVerseRefs(surahNumber, currAyahNumber, range.toSurah, range.toAyah) >= 0
      : currentAyahIndex >= ayahFiles.length - 1 && surahNumber >= 114

  return (
    <section className="qap-dock" aria-label="Quran audio player">
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime)
          syncWordNow()
        }}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0)
          e.currentTarget.playbackRate = speed
        }}
        onPlay={() => {
          setIsPlaying(true)
          syncWordNow()
        }}
        onPlaying={() => {
          setIsPlaying(true)
          syncWordNow()
        }}
        onSeeked={syncWordNow}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onError={() => void handleAudioError()}
      />

      {pickerOpen && (
        <ReciterPicker
          reciters={reciters}
          selectedUid={selectedReciter?.uid ?? null}
          activeEdition={activeEdition}
          loading={recitersLoading}
          error={recitersError}
          onSelect={(rec) => {
            setSelectedReciter(rec)
            setError(null)
            setNotice(null)
            setPlayingBismillah(false)
            if (!rec.supportsAyahByAyah && range.kind === 'ayah') {
              setRange({ kind: 'none' })
            }
            pendingAutoPlayRef.current = true
          }}
          onRetry={() => void loadFullReciters()}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {rangeOpen && (
        <AudioRangePanel
          range={range}
          currentSurah={surahNumber}
          currentAyahNumber={currAyahNumber}
          defaultTab="ayah"
          onApply={handleApplyRange}
          onClose={() => setRangeOpen(false)}
        />
      )}

      {(notice || error) && (
        <div className={cn('qap-banner', error && 'is-error')} role={error ? 'alert' : 'status'}>
          <span>{error ?? notice}</span>
          {error && (
            <button type="button" className="mini-action-btn" onClick={handleRetry}>
              Retry
            </button>
          )}
        </div>
      )}

      <div className="qap-bar">
        <div className="qap-meta">
          <button
            type="button"
            className={cn('qap-reciter-btn', pickerOpen && 'is-open')}
            onClick={() => {
              setRangeOpen(false)
              setPickerOpen((prev) => !prev)
            }}
            aria-expanded={pickerOpen}
          >
            <span className="qap-surah-label">
              {surahMeta.number}. {surahMeta.englishName}
              {mode === 'ayah' && playingBismillah
                ? ' · Bismillah'
                : mode === 'ayah' && currentAyah
                  ? ` · ${currentAyah.verseKey}`
                  : ''}
            </span>
            <span className="qap-reciter-name">
              {recitersLoading
                ? 'Loading reciters…'
                : selectedReciter
                  ? selectedReciter.name
                  : 'Select reciter'}
              <span aria-hidden="true"> ▾</span>
            </span>
          </button>
        </div>

        <div className="qap-transport">
          <button
            type="button"
            className="qap-icon-btn"
            onClick={() => handleStepSurah(-1)}
            disabled={isPrevSurahDisabled}
            aria-label="Previous chapter"
            title="Previous Surah"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="2" y="3" width="2" height="10" rx="0.6" />
              <path d="M13.5 3.3a.6.6 0 0 0-.9-.52L4.8 7.48a.6.6 0 0 0 0 1.04l7.8 4.7a.6.6 0 0 0 .9-.52V3.3Z" />
            </svg>
          </button>

          {mode === 'ayah' && (
            <button
              type="button"
              className="qap-icon-btn"
              onClick={() => handleStepAyah(-1)}
              disabled={isPrevAyahDisabled}
              aria-label="Previous ayah"
              title="Previous Ayah"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M7.6 3.5a.55.55 0 0 0-.84-.47L1.4 7.53a.55.55 0 0 0 0 .94l5.36 4.5a.55.55 0 0 0 .84-.47V3.5Z" />
                <path d="M14.4 3.5a.55.55 0 0 0-.84-.47L8.2 7.53a.55.55 0 0 0 0 .94l5.36 4.5a.55.55 0 0 0 .84-.47V3.5Z" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="qap-play-btn"
            onClick={() => void handleTogglePlay()}
            disabled={isLoadingStream}
            aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
          >
            {isLoadingStream ? (
              <span className="qap-spinner is-light" aria-hidden="true" />
            ) : isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M4 2.6a.6.6 0 0 1 .9-.52l8.6 5.4a.6.6 0 0 1 0 1.04l-8.6 5.4a.6.6 0 0 1-.9-.52V2.6Z" />
              </svg>
            )}
          </button>

          {mode === 'ayah' && (
            <button
              type="button"
              className="qap-icon-btn"
              onClick={() => handleStepAyah(1)}
              disabled={isNextAyahDisabled}
              aria-label="Next ayah"
              title="Next Ayah"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M1.6 3.5a.55.55 0 0 1 .84-.47l5.36 4.5a.55.55 0 0 1 0 .94l-5.36 4.5a.55.55 0 0 1-.84-.47V3.5Z" />
                <path d="M8.4 3.5a.55.55 0 0 1 .84-.47l5.36 4.5a.55.55 0 0 1 0 .94l-5.36 4.5a.55.55 0 0 1-.84-.47V3.5Z" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="qap-icon-btn"
            onClick={() => handleStepSurah(1)}
            disabled={isNextSurahDisabled}
            aria-label="Next chapter"
            title="Next Surah"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2.5 3.3a.6.6 0 0 1 .9-.52l7.8 4.7a.6.6 0 0 1 0 1.04l-7.8 4.7a.6.6 0 0 1-.9-.52V3.3Z" />
              <rect x="12" y="3" width="2" height="10" rx="0.6" />
            </svg>
          </button>

          <div className="qap-progress-wrap">
            <span className="qap-time">{formatTime(currentTime)}</span>
            <input
              type="range"
              className="qap-progress"
              min={0}
              max={duration > 0 ? duration : 0}
              step={0.5}
              value={Math.min(currentTime, duration > 0 ? duration : 0)}
              onChange={handleSeek}
              aria-label="Audio seek progress"
            />
            <span className="qap-time">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="qap-options">
          <select
            className="qap-mini-select"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Playback speed"
            title="Playback speed"
          >
            {SPEED_OPTIONS.map((val) => (
              <option key={val} value={val}>
                {val}x
              </option>
            ))}
          </select>

          <button
            type="button"
            className={cn('qap-chip-btn', (range.kind !== 'none' || rangeOpen) && 'is-active')}
            onClick={() => {
              setPickerOpen(false)
              setRangeOpen((prev) => !prev)
            }}
            aria-expanded={rangeOpen}
            title="Play a Surah-to-Surah or Ayah-to-Ayah range"
          >
            {formatRangeChipLabel(range)}
          </button>

          {mode === 'ayah' ? (
            <button
              type="button"
              className={cn('qap-chip-btn', repeatMode !== 1 && 'is-active')}
              onClick={() => {
                const idx = REPEAT_OPTIONS.findIndex((o) => o.value === repeatMode)
                setRepeatMode(REPEAT_OPTIONS[(idx + 1) % REPEAT_OPTIONS.length].value)
              }}
              title="Repeat current ayah"
              aria-label={`Repeat ayah: ${repeatMode}`}
            >
              Repeat {REPEAT_OPTIONS.find((o) => o.value === repeatMode)?.label}
            </button>
          ) : (
            <button
              type="button"
              className={cn('qap-chip-btn', autoPlayNext && 'is-active')}
              onClick={() => setAutoPlayNext((prev) => !prev)}
              aria-pressed={autoPlayNext}
              title="Auto-play next surah"
            >
              Auto-next
            </button>
          )}

          {mode === 'surah' && currentSrc && (
            <a
              className="qap-chip-btn qap-download-link"
              href={currentSrc}
              target="_blank"
              rel="noopener noreferrer"
              download={`surah-${String(surahNumber).padStart(3, '0')}.mp3`}
              title="Download current surah MP3"
              aria-label="Download current surah MP3"
            >
              ↓ MP3
            </a>
          )}

          <button
            type="button"
            className="qap-icon-btn qap-close-btn"
            onClick={handleClose}
            aria-label="Close audio player"
            title="Close player"
          >
            ✕
          </button>
        </div>
      </div>
    </section>
  )
}

export default QuranAudioPlayer
