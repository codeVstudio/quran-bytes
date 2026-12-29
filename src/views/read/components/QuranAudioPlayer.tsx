import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildEveryAyahUrl,
  buildMp3QuranSurahUrl,
  fetchAyahAudioByChapter,
  fetchChapterAudioFiles,
  fetchChapterVerseMeta,
  fetchChapterVersePages,
  fetchHfVerseAudioByChapter,
  fetchMergedReciters,
  fetchMp3QuranAyahTimings,
  fetchPrimaryReciters,
  fetchQuranComChapterWordTimings,
  fetchQuranSoftwareSurahTimings,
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
  type WordSelectionRange,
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
  range?: AudioRangeConfig
  nonce: number
}

function findSegmentStartMs(segments: readonly NormalizedSegment[], wordIdx: number): number {
  if (segments.length === 0) return 0
  for (const seg of segments) {
    if (wordIdx >= seg.startIdx && wordIdx < seg.endIdx) return seg.startMs
  }
  const after = segments.find((seg) => seg.startIdx >= wordIdx)
  return after ? after.startMs : segments[0].startMs
}

function findSegmentEndMs(segments: readonly NormalizedSegment[], wordIdx: number): number | null {
  if (segments.length === 0) return null
  let best: NormalizedSegment | null = null
  for (const seg of segments) {
    if (wordIdx >= seg.startIdx && wordIdx < seg.endIdx) {
      best = seg
    } else if (seg.endIdx - 1 <= wordIdx) {
      best = seg
    }
  }
  return best ? best.endMs : segments[segments.length - 1].endMs
}

export interface QuranAudioPlayerProps {
  isOpen: boolean
  alwaysVisible?: boolean
  activeEdition: MushafEdition
  initialSurahNumber: number
  playRequest: AudioPlayRequest | null
  selectedWordRange?: WordSelectionRange | null
  onClose?: () => void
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

function stripMediaFragment(url: string): string {
  const hashIdx = url.indexOf('#')
  return hashIdx >= 0 ? url.slice(0, hashIdx) : url
}

function withStartFragment(url: string, startMs: number): string {
  const base = stripMediaFragment(url)
  return startMs > 0 ? `${base}#t=${(startMs / 1000).toFixed(2)}` : base
}

function isAudioTimeSeekable(audio: HTMLAudioElement, targetSec: number): boolean {
  if (audio.seekable.length === 0) return false
  for (let i = 0; i < audio.seekable.length; i += 1) {
    if (
      targetSec >= audio.seekable.start(i) - 0.05 &&
      targetSec <= audio.seekable.end(i) + 0.05
    ) {
      return true
    }
  }
  return false
}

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
  alwaysVisible = false,
  activeEdition,
  initialSurahNumber,
  playRequest,
  selectedWordRange,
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
  const lastActiveWordRef = useRef<{ verseKey: string; wordIdx: number } | null>(null)
  const pendingStartSeekWordRef = useRef<{ verseKey: string; wordIdx: number } | null>(null)
  const rangeEndHandledRef = useRef(false)
  const pendingAyahSeekMsRef = useRef<number | null>(null)
  const seekAttemptsRef = useRef<{ key: string; count: number }>({ key: '', count: 0 })
  const timedAyahEndHandledRef = useRef<number>(-1)
  const handleEndedRef = useRef<() => void>(() => {})

  const mergedLoadedRef = useRef(false)
  const [reciters, setReciters] = useState<AudioReciter[]>([])
  const [recitersLoading, setRecitersLoading] = useState(false)
  const [recitersError, setRecitersError] = useState<string | null>(null)
  const [selectedReciter, setSelectedReciter] = useState<AudioReciter | null>(null)
  const selectedReciterRef = useRef<AudioReciter | null>(selectedReciter)
  selectedReciterRef.current = selectedReciter
  const selectedReciterUid = selectedReciter?.uid ?? null
  const [pickerOpen, setPickerOpen] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)
  const [range, setRange] = useState<AudioRangeConfig>({ kind: 'none' })
  const rangeRef = useRef<AudioRangeConfig>(range)
  rangeRef.current = range

  const mode: PlaybackMode =
    selectedReciter && !selectedReciter.supportsAyahByAyah ? 'surah' : 'ayah'
  const [surahNumber, setSurahNumber] = useState<number>(initialSurahNumber)
  const [speed, setSpeed] = useState<number>(1)
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true)
  const [repeatMode, setRepeatMode] = useState<AyahRepeatMode>(1)
  const repeatModeRef = useRef<AyahRepeatMode>(repeatMode)
  repeatModeRef.current = repeatMode

  const chapterFilesRef = useRef<ChapterAudioFile[]>([])
  const [ayahFiles, setAyahFiles] = useState<AyahAudioFile[]>([])
  const [versePageMap, setVersePageMap] = useState<Record<string, number>>({})
  const [playingBismillah, setPlayingBismillah] = useState<boolean>(false)
  const playingBismillahRef = useRef<boolean>(playingBismillah)
  playingBismillahRef.current = playingBismillah
  const [currentAyahIndex, setCurrentAyahIndex] = useState<number>(0)
  const currentAyahIndexRef = useRef<number>(currentAyahIndex)
  currentAyahIndexRef.current = currentAyahIndex
  const [currentSrc, setCurrentSrc] = useState<string>('')

  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const surahMeta = useMemo(() => getSurahByNumber(surahNumber), [surahNumber])
  const currentAyah = mode === 'ayah' ? ayahFiles[currentAyahIndex] ?? null : null
  const currentAyahRef = useRef<AyahAudioFile | null>(currentAyah)
  currentAyahRef.current = currentAyah
  const lastKnownVerseKeyRef = useRef<string | null>(null)
  if (currentAyah?.verseKey) {
    lastKnownVerseKeyRef.current = currentAyah.verseKey
  }

  const seekToAyahStart = useCallback((file: AyahAudioFile, keepPlaying: boolean) => {
    timedAyahEndHandledRef.current = -1
    if (file.startMs === undefined) {
      pendingAyahSeekMsRef.current = null
      setCurrentSrc(file.url)
      return
    }
    const audio = audioRef.current
    if (audio && stripMediaFragment(audio.src) === stripMediaFragment(file.url) && audio.readyState >= 1) {
      pendingAyahSeekMsRef.current = null
      setCurrentSrc(file.url)
      audio.currentTime = file.startMs / 1000
      if (keepPlaying) {
        void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
      }
    } else {
      pendingAyahSeekMsRef.current = file.startMs
      // Native W3C Media Fragment guarantees browsers start byte-range fetch at the exact ayah
      setCurrentSrc(withStartFragment(file.url, file.startMs))
    }
  }, [])

  const pickDefaultReciter = (list: AudioReciter[], prev: AudioReciter | null): AudioReciter | null => {
    // Keep the exact same object reference when the current reciter is still available
    // so merging the full reciter directory never reloads audio or resets to ayah 1.
    if (prev && list.some((r) => r.uid === prev.uid)) {
      return prev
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

  // Respond to external play requests (e.g., toolbar "Listen", ayah click, or drag-selected word range)
  useEffect(() => {
    if (!playRequest || lastHandledNonceRef.current === playRequest.nonce) return
    lastHandledNonceRef.current = playRequest.nonce
    pendingAutoPlayRef.current = true
    rangeEndHandledRef.current = false

    const hasExplicitRange = Boolean(playRequest.range)
    const explicitAyahRange =
      playRequest.range?.kind === 'ayah' ? playRequest.range : null

    if (playRequest.range) {
      setRange(playRequest.range)
    } else if (
      playRequest.ayahKey &&
      rangeRef.current.kind === 'ayah' &&
      (rangeRef.current.fromWordIdx !== undefined || rangeRef.current.toWordIdx !== undefined)
    ) {
      // Plain click on a single ayah clears an older word-snippet selection
      setRange({ kind: 'none' })
    }

    if (explicitAyahRange?.fromWordIdx !== undefined) {
      pendingStartSeekWordRef.current = {
        verseKey: `${explicitAyahRange.fromSurah}:${explicitAyahRange.fromAyah}`,
        wordIdx: explicitAyahRange.fromWordIdx,
      }
    } else {
      pendingStartSeekWordRef.current = null
    }

    setSurahNumber(playRequest.surahNumber)
    if (playRequest.ayahKey) {
      desiredAyahKeyRef.current = playRequest.ayahKey
    }
    if (playRequest.ayahKey || playRequest.mode === 'ayah' || hasExplicitRange) {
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
          const skipBismillah = explicitAyahRange?.fromWordIdx !== undefined
          if (
            !skipBismillah &&
            idx === 0 &&
            surahNumber !== 1 &&
            surahNumber !== 9 &&
            bismillahUrlRef.current
          ) {
            setPlayingBismillah(true)
            setCurrentSrc(bismillahUrlRef.current)
          } else {
            const targetFile = ayahFiles[idx]
            setPlayingBismillah(false)
            timedAyahEndHandledRef.current = -1
            const audio = audioRef.current
            if (
              audio &&
              stripMediaFragment(audio.src) === stripMediaFragment(targetFile.url) &&
              audio.readyState >= 1
            ) {
              setCurrentSrc(targetFile.url)
              if (explicitAyahRange?.fromWordIdx !== undefined && targetFile.segments?.length) {
                const segs = normalizeRecitationSegments(targetFile.segments)
                audio.currentTime = findSegmentStartMs(segs, explicitAyahRange.fromWordIdx) / 1000
                pendingStartSeekWordRef.current = null
                pendingAyahSeekMsRef.current = null
              } else if (targetFile.startMs !== undefined) {
                audio.currentTime = targetFile.startMs / 1000
                pendingAyahSeekMsRef.current = null
              } else {
                audio.currentTime = 0
              }
              void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
            } else if (explicitAyahRange?.fromWordIdx !== undefined && targetFile.segments?.length) {
              const segs = normalizeRecitationSegments(targetFile.segments)
              const startMs = findSegmentStartMs(segs, explicitAyahRange.fromWordIdx)
              setCurrentSrc(withStartFragment(targetFile.url, startMs))
            } else if (targetFile.startMs !== undefined) {
              pendingAyahSeekMsRef.current = targetFile.startMs
              setCurrentSrc(withStartFragment(targetFile.url, targetFile.startMs))
            } else {
              setCurrentSrc(targetFile.url)
            }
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
      if (!desiredAyahKeyRef.current) {
        setCurrentAyahIndex(0)
      }
    }
  }, [onActiveWordChange, selectedReciter])

  // Load audio whenever player is open and reciter UID / surah / mode changes
  useEffect(() => {
    const activeReciter = selectedReciterRef.current
    if (!isOpen || !activeReciter || !selectedReciterUid) return

    let cancelled = false
    const run = async () => {
      if (mode === 'surah') {
        if (activeReciter.source === 'quran-com') {
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          fallbackAttemptedRef.current = false
          setCurrentTime(0)
          setDuration(0)
          try {
            const files = await fetchChapterAudioFiles(activeReciter.id)
            if (cancelled) return
            chapterFilesRef.current = files
            const match = files.find((f) => f.chapterNumber === surahNumber)
            if (match?.audioUrl) {
              setCurrentSrc(match.audioUrl)
              return
            }
            const fbUrl = await findMp3QuranFallbackUrl(activeReciter, surahNumber)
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
            const fbUrl = await findMp3QuranFallbackUrl(activeReciter, surahNumber)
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
          await loadSurahStream(activeReciter, surahNumber)
        }
      } else {
        // Ayah-by-ayah playback priority (ALL 13 current Haramain imams have real per-ayah audio + word timestamps):
        // 0. Hugging Face `zaibihsn/Quranic-Recitation-Data` (zero-bleed per-ayah Opus + acoustic word timestamps)
        if (activeReciter.hfFolder) {
          const hfFolder = activeReciter.hfFolder
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          repeatCountRef.current = 0
          timedAyahEndHandledRef.current = -1
          pendingAyahSeekMsRef.current = null
          if (
            pendingStartSeekWordRef.current &&
            Number(pendingStartSeekWordRef.current.verseKey.split(':')[0]) !== surahNumber
          ) {
            pendingStartSeekWordRef.current = null
          }
          setCurrentTime(0)
          setDuration(0)

          try {
            const needsBismillahLookup = surahNumber !== 1 && surahNumber !== 9
            const [files, pageMap, fatihahFiles] = await Promise.all([
              fetchHfVerseAudioByChapter(hfFolder, surahNumber),
              fetchChapterVersePages(surahNumber).catch(() => ({} as Record<string, number>)),
              needsBismillahLookup
                ? fetchHfVerseAudioByChapter(hfFolder, 1).catch(() => [])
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
            if (bismillahAyah) {
              bismillahUrlRef.current = bismillahAyah.url
            } else if (surahNumber === 1) {
              bismillahUrlRef.current = files.find((f) => f.verseKey === '1:1')?.url ?? null
            }
            const skipBismillah = pendingStartSeekWordRef.current !== null
            const targetFile = files[idx]
            const pendingWord = pendingStartSeekWordRef.current
            const hasWordSeek =
              pendingWord !== null &&
              pendingWord.verseKey === targetFile.verseKey &&
              Boolean(targetFile.segments?.length)
            if (!skipBismillah && idx === 0 && bismillahAyah) {
              setPlayingBismillah(true)
              setCurrentSrc(bismillahAyah.url)
            } else if (hasWordSeek && pendingWord) {
              const segs = normalizeRecitationSegments(targetFile.segments)
              const startMs = findSegmentStartMs(segs, pendingWord.wordIdx)
              setPlayingBismillah(false)
              setCurrentSrc(withStartFragment(targetFile.url, startMs))
            } else {
              setPlayingBismillah(false)
              setCurrentSrc(targetFile.url)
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
          return
        }

        // 1. Real recorded word timestamps (quran.software/timings/v1 OR Quran.com chapter_recitations)
        if (activeReciter.qsRecordingId || activeReciter.qcChapterSegmentsId) {
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          repeatCountRef.current = 0
          timedAyahEndHandledRef.current = -1
          if (
            pendingStartSeekWordRef.current &&
            Number(pendingStartSeekWordRef.current.verseKey.split(':')[0]) !== surahNumber
          ) {
            pendingStartSeekWordRef.current = null
          }
          setCurrentTime(0)
          setDuration(0)

          try {
            const [timed, pageMap] = await Promise.all([
              activeReciter.qsRecordingId
                ? fetchQuranSoftwareSurahTimings(activeReciter.qsRecordingId, surahNumber)
                : fetchQuranComChapterWordTimings(
                    activeReciter.qcChapterSegmentsId as number,
                    surahNumber,
                  ),
              fetchChapterVersePages(surahNumber).catch(() => ({} as Record<string, number>)),
            ])
            if (cancelled) return
            if (timed.ayahs.length === 0) {
              throw new Error('Word timings are unavailable for this surah.')
            }
            const files = timed.ayahs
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
            setPlayingBismillah(false)
            const hasWordSeekForTarget =
              pendingStartSeekWordRef.current?.verseKey === files[idx].verseKey
            if (hasWordSeekForTarget && pendingStartSeekWordRef.current) {
              pendingAyahSeekMsRef.current = null
              const segs = normalizeRecitationSegments(files[idx].segments)
              const wordStartMs = findSegmentStartMs(segs, pendingStartSeekWordRef.current.wordIdx)
              setCurrentSrc(withStartFragment(timed.audioUrl, wordStartMs))
            } else {
              seekToAyahStart(files[idx], pendingAutoPlayRef.current)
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
          return
        }

        // 2. EveryAyah.com individual ayah MP3s (instant, zero-drift ayah sync; no fake guessed word pop-out)
        if (activeReciter.everyAyahFolder) {
          const folder = activeReciter.everyAyahFolder
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          repeatCountRef.current = 0
          timedAyahEndHandledRef.current = -1
          pendingAyahSeekMsRef.current = null
          setCurrentTime(0)
          setDuration(0)

          try {
            const verseMeta = await fetchChapterVerseMeta(surahNumber)
            if (cancelled) return
            const surahInfo = getSurahByNumber(surahNumber)
            const files: AyahAudioFile[] = []
            for (let a = 1; a <= surahInfo.numberOfAyahs; a += 1) {
              const verseKey = `${surahNumber}:${a}`
              files.push({
                verseKey,
                surahNumber,
                ayahNumber: a,
                url: buildEveryAyahUrl(folder, surahNumber, a),
                verseText: verseMeta.textMap[verseKey],
              })
            }
            setVersePageMap((prev) => ({ ...prev, ...verseMeta.pageMap }))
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
            const bismillahUrl = buildEveryAyahUrl(folder, 1, 1)
            bismillahUrlRef.current = bismillahUrl
            const skipBismillah =
              pendingStartSeekWordRef.current !== null ||
              surahNumber === 1 ||
              surahNumber === 9
            if (!skipBismillah && idx === 0) {
              setPlayingBismillah(true)
              setCurrentSrc(bismillahUrl)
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
          return
        }

        // 2. Quran.com v4 (word segments) OR MP3Quran `ayat_timing`
        if (activeReciter.source === 'mp3quran' && activeReciter.mp3TimingReadId) {
          const moshaf = activeReciter.mp3QuranMoshaf
          if (!moshaf) return
          setIsLoadingStream(true)
          setError(null)
          setNotice(null)
          repeatCountRef.current = 0
          timedAyahEndHandledRef.current = -1
          // Preserve pendingStartSeekWordRef if it targets this exact surah (e.g. drag-selected range)
          if (
            pendingStartSeekWordRef.current &&
            Number(pendingStartSeekWordRef.current.verseKey.split(':')[0]) !== surahNumber
          ) {
            pendingStartSeekWordRef.current = null
          }
          setCurrentTime(0)
          setDuration(0)

          try {
            if (moshaf.surahList.length > 0 && !moshaf.surahList.includes(surahNumber)) {
              throw new Error(
                `${activeReciter.name} does not include Surah ${surahNumber}.`,
              )
            }
            const surahUrl = buildMp3QuranSurahUrl(moshaf, surahNumber)
            if (!surahUrl) throw new Error('Unable to build surah audio URL.')
            const [timings, verseMeta] = await Promise.all([
              fetchMp3QuranAyahTimings(activeReciter.mp3TimingReadId, surahNumber),
              fetchChapterVerseMeta(surahNumber).catch(() => ({
                pageMap: {} as Record<string, number>,
                textMap: {} as Record<string, string>,
              })),
            ])
            if (cancelled) return
            if (timings.length === 0) {
              throw new Error('Ayah-by-ayah timings are unavailable for this surah.')
            }
            const files: AyahAudioFile[] = timings.map((t) => ({
              verseKey: `${surahNumber}:${t.ayah}`,
              surahNumber,
              ayahNumber: t.ayah,
              url: surahUrl,
              startMs: t.startMs,
              endMs: t.endMs,
            }))
            setVersePageMap((prev) => ({ ...prev, ...verseMeta.pageMap }))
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
            setPlayingBismillah(false)
            const hasWordSeekForTarget =
              pendingStartSeekWordRef.current?.verseKey === files[idx].verseKey
            // When starting at ayah 1 without a mid-ayah word seek, start from 0 so the imam's own Bismillah plays cleanly
            if (hasWordSeekForTarget) {
              pendingAyahSeekMsRef.current = null
              setCurrentSrc(surahUrl)
            } else if (idx === 0) {
              pendingAyahSeekMsRef.current = null
              setCurrentSrc(surahUrl)
            } else {
              seekToAyahStart(files[idx], pendingAutoPlayRef.current)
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
          return
        }

        if (activeReciter.ayahRecitationId === null) {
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
            fetchAyahAudioByChapter(activeReciter.ayahRecitationId, surahNumber),
            fetchChapterVersePages(surahNumber).catch(() => ({} as Record<string, number>)),
            needsBismillahLookup
              ? fetchAyahAudioByChapter(activeReciter.ayahRecitationId, 1).catch(() => [])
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
          const skipBismillah = pendingStartSeekWordRef.current !== null
          const targetFile = files[idx]
          const pendingWord = pendingStartSeekWordRef.current
          const hasWordSeek =
            pendingWord !== null &&
            pendingWord.verseKey === targetFile.verseKey &&
            Boolean(targetFile.segments?.length)
          if (!skipBismillah && idx === 0 && bismillahAudioUrl) {
            setPlayingBismillah(true)
            setCurrentSrc(bismillahAudioUrl)
          } else if (hasWordSeek && pendingWord) {
            const segs = normalizeRecitationSegments(targetFile.segments)
            const startMs = findSegmentStartMs(segs, pendingWord.wordIdx)
            setPlayingBismillah(false)
            setCurrentSrc(withStartFragment(targetFile.url, startMs))
          } else {
            setPlayingBismillah(false)
            setCurrentSrc(targetFile.url)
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
  }, [isOpen, loadSurahStream, mode, seekToAyahStart, selectedReciterUid, surahNumber])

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

  const ayahFilesRef = useRef<AyahAudioFile[]>(ayahFiles)
  ayahFilesRef.current = ayahFiles

  const applyPendingStartSeek = useCallback(() => {
    const audio = audioRef.current
    if (!audio || audio.readyState < 1 || audio.seeking) return false
    // Always prioritize exact word-level seek (drag-selected range) over whole-ayah start seek
    const pending = pendingStartSeekWordRef.current
    const vKey = activeWordVerseKeyRef.current
    const segs = activeSegmentsRef.current
    if (pending && pending.verseKey === vKey) {
      if (segs.length === 0) {
        // Imam has no word-level timestamps for this ayah — clear stale word seek so playback starts cleanly at the ayah
        pendingStartSeekWordRef.current = null
      } else {
        const rawTargetSec = findSegmentStartMs(segs, pending.wordIdx) / 1000
        const targetSec =
          Number.isFinite(audio.duration) && audio.duration > 0 && rawTargetSec >= audio.duration - 0.05
            ? Math.max(0, audio.duration - 0.25)
            : rawTargetSec
        const isSeekable = isAudioTimeSeekable(audio, targetSec)
        const attemptKey = `${stripMediaFragment(audio.src)}|${targetSec.toFixed(2)}`
        const attempts = seekAttemptsRef.current.key === attemptKey ? seekAttemptsRef.current.count : 0
        if (Math.abs(audio.currentTime - targetSec) <= 0.25) {
          pendingStartSeekWordRef.current = null
          pendingAyahSeekMsRef.current = null
          seekAttemptsRef.current = { key: '', count: 0 }
          return true
        }
        // Wait until the browser's seekable range actually covers targetSec (prevents clamping to 0:00 & looping)
        if (!isSeekable) {
          if (audio.readyState >= 3 && attempts >= 3) {
            pendingStartSeekWordRef.current = null
            seekAttemptsRef.current = { key: '', count: 0 }
            return true
          }
          return false
        }
        if (attempts >= 3) {
          pendingStartSeekWordRef.current = null
          seekAttemptsRef.current = { key: '', count: 0 }
          return true
        }
        seekAttemptsRef.current = { key: attemptKey, count: attempts + 1 }
        rangeEndHandledRef.current = false
        timedAyahEndHandledRef.current = -1
        try {
          audio.currentTime = targetSec
        } catch {
          return false
        }
        return false // Still seeking — caller must wait for onSeeked before calling play()
      }
    }
    const pendingMs = pendingAyahSeekMsRef.current
    if (pendingMs !== null) {
      const targetSec = pendingMs / 1000
      if (Math.abs(audio.currentTime - targetSec) <= 0.75) {
        pendingAyahSeekMsRef.current = null
        seekAttemptsRef.current = { key: '', count: 0 }
        return true
      }
      if (!isAudioTimeSeekable(audio, targetSec)) {
        return false
      }
      const attemptKey = `${stripMediaFragment(audio.src)}|ms:${targetSec.toFixed(2)}`
      const attempts = seekAttemptsRef.current.key === attemptKey ? seekAttemptsRef.current.count : 0
      if (attempts >= 3) {
        pendingAyahSeekMsRef.current = null
        seekAttemptsRef.current = { key: '', count: 0 }
        return true
      }
      seekAttemptsRef.current = { key: attemptKey, count: attempts + 1 }
      timedAyahEndHandledRef.current = -1
      try {
        audio.currentTime = targetSec
      } catch {
        return false
      }
      return false // Still seeking — caller must wait for onSeeked before calling play()
    }
    return true
  }, [])

  const syncWordNow = useCallback(() => {
    const audio = audioRef.current
    const currFile = currentAyahRef.current
    if (!audio || !currFile) return
    // Guard against stale audio.currentTime from the previous ayah or an in-flight seek
    if (stripMediaFragment(audio.src) !== stripMediaFragment(currFile.url) || audio.readyState < 1 || audio.seeking) return

    if (pendingAyahSeekMsRef.current !== null) {
      applyPendingStartSeek()
      return
    }

    if (pendingStartSeekWordRef.current?.verseKey === activeWordVerseKeyRef.current) {
      applyPendingStartSeek()
      return
    }

    // Track timed full-surah ayah boundaries (MP3Quran `ayat_timing`)
    if (currFile.endMs !== undefined && !playingBismillahRef.current) {
      const ms = audio.currentTime * 1000
      // Directly lock active ayah to live playback time during normal continuous playback
      if (repeatModeRef.current === 1 && rangeRef.current.kind !== 'ayah') {
        const files = ayahFilesRef.current
        const liveIdx = files.findIndex(
          (f) => f.startMs !== undefined && f.endMs !== undefined && ms >= f.startMs && ms < f.endMs,
        )
        if (liveIdx >= 0 && liveIdx !== currentAyahIndexRef.current) {
          timedAyahEndHandledRef.current = -1
          setCurrentAyahIndex(liveIdx)
          return
        }
      }
      if (
        ms >= currFile.endMs - 15 &&
        timedAyahEndHandledRef.current !== currFile.ayahNumber
      ) {
        timedAyahEndHandledRef.current = currFile.ayahNumber
        handleEndedRef.current()
        return
      }
      // Fall through so word-by-word pop-out & drag-select range cutoff run for timed imams too
    }

    const segs = activeSegmentsRef.current
    const vKey = activeWordVerseKeyRef.current
    if (!vKey || segs.length === 0) {
      if (lastWordKeyRef.current !== '') {
        lastWordKeyRef.current = ''
        onActiveWordChange?.(null)
      }
      return
    }

    if (pendingStartSeekWordRef.current?.verseKey === vKey && audio.readyState >= 1) {
      applyPendingStartSeek()
    }

    const ms = audio.currentTime * 1000

    // Enforce exact end-word cutoff for drag-selected word ranges
    const activeRange = rangeRef.current
    if (
      activeRange.kind === 'ayah' &&
      activeRange.toWordIdx !== undefined &&
      !playingBismillahRef.current &&
      !rangeEndHandledRef.current &&
      vKey === `${activeRange.toSurah}:${activeRange.toAyah}`
    ) {
      const endMs = findSegmentEndMs(segs, activeRange.toWordIdx)
      if (endMs !== null && ms >= endMs + 40) {
        rangeEndHandledRef.current = true
        if (activeRange.loop) {
          const startKey = `${activeRange.fromSurah}:${activeRange.fromAyah}`
          const startWord = activeRange.fromWordIdx ?? 0
          if (startKey === vKey) {
            const startMs = findSegmentStartMs(segs, startWord)
            audio.currentTime = startMs / 1000
            rangeEndHandledRef.current = false
            void audio.play().catch(() => setIsPlaying(false))
            return
          }
          pendingAutoPlayRef.current = true
          pendingStartSeekWordRef.current =
            activeRange.fromWordIdx !== undefined
              ? { verseKey: startKey, wordIdx: startWord }
              : null
          const files = ayahFilesRef.current
          if (files[0]?.surahNumber === activeRange.fromSurah) {
            const startIdx = Math.max(0, files.findIndex((f) => f.verseKey === startKey))
            setPlayingBismillah(false)
            setCurrentAyahIndex(startIdx)
            setCurrentSrc(files[startIdx].url)
          } else {
            desiredAyahKeyRef.current = startKey
            setSurahNumber(activeRange.fromSurah)
          }
          return
        }
        pendingAutoPlayRef.current = false
        audio.pause()
        setIsPlaying(false)
        return
      }
    }

    const hit = findActiveWordHighlight(segs, ms, vKey)
    if (hit) {
      lastActiveWordRef.current = { verseKey: hit.verseKey, wordIdx: hit.startIdx }
    }
    const nextKey = hit ? `${hit.verseKey}:${hit.startIdx}-${hit.endIdx}` : ''
    if (nextKey !== lastWordKeyRef.current) {
      lastWordKeyRef.current = nextKey
      onActiveWordChange?.(hit)
    }
  }, [applyPendingStartSeek, onActiveWordChange])

  // Clear stale word highlight immediately when switching verses
  useEffect(() => {
    lastWordKeyRef.current = ''
    if (lastActiveWordRef.current?.verseKey !== activeWordVerseKey && activeWordVerseKey) {
      lastActiveWordRef.current = null
    }
    onActiveWordChange?.(null)
  }, [activeWordVerseKey, onActiveWordChange])

  // Continuous rAF loop while playing (tracks both word segments & timed ayah boundaries)
  const hasTimedAyah = currentAyah?.endMs !== undefined
  useEffect(() => {
    if (
      !isOpen ||
      mode !== 'ayah' ||
      (!hasTimedAyah && (!activeWordVerseKey || activeSegments.length === 0))
    ) {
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
  }, [activeSegments, activeWordVerseKey, currentSrc, hasTimedAyah, isOpen, isPlaying, mode, syncWordNow])

  // Clear active word highlight on unmount
  useEffect(() => {
    return () => {
      onActiveWordChange?.(null)
    }
  }, [onActiveWordChange])

  // Sync <audio> src & auto-play when requested (never start playing at 0:00 while a seek is pending)
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSrc || !isOpen) return
    if (stripMediaFragment(audio.src) !== stripMediaFragment(currentSrc)) {
      audio.src = currentSrc
      audio.playbackRate = speed
      rangeEndHandledRef.current = false
      seekAttemptsRef.current = { key: '', count: 0 }
      audio.load()
    }
    const hasPendingSeek =
      pendingStartSeekWordRef.current !== null || pendingAyahSeekMsRef.current !== null
    if (pendingAutoPlayRef.current && !hasPendingSeek) {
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

  // Sync drag-selected word range directly into the always-shown audio bar (ready when Play is pressed)
  const lastSelectionRef = useRef<WordSelectionRange | null | undefined>(undefined)
  useEffect(() => {
    if (lastSelectionRef.current === selectedWordRange) return
    lastSelectionRef.current = selectedWordRange
    if (!selectedWordRange) {
      if (
        rangeRef.current.kind === 'ayah' &&
        (rangeRef.current.fromWordIdx !== undefined || rangeRef.current.toWordIdx !== undefined)
      ) {
        pendingStartSeekWordRef.current = null
        rangeEndHandledRef.current = false
        setRange({ kind: 'none' })
      }
      return
    }

    const startKey = selectedWordRange.from.verseKey
    const nextRange: AudioRangeConfig = {
      kind: 'ayah',
      fromSurah: selectedWordRange.from.surahNumber,
      fromAyah: selectedWordRange.from.ayahNumber,
      fromWordIdx: selectedWordRange.from.wordIdx,
      toSurah: selectedWordRange.to.surahNumber,
      toAyah: selectedWordRange.to.ayahNumber,
      toWordIdx: selectedWordRange.to.wordIdx,
      loop: rangeRef.current.kind === 'ayah' ? rangeRef.current.loop : false,
    }
    setRange(nextRange)
    pendingAyahSeekMsRef.current = null
    pendingStartSeekWordRef.current = {
      verseKey: startKey,
      wordIdx: selectedWordRange.from.wordIdx,
    }
    rangeEndHandledRef.current = false
    pendingAutoPlayRef.current = false
    setPlayingBismillah(false)

    if (selectedReciter && !selectedReciter.supportsAyahByAyah) {
      const ayahReady = reciters.find((r) => r.supportsAyahByAyah)
      if (ayahReady) setSelectedReciter(ayahReady)
    }

    if (
      mode === 'ayah' &&
      surahNumber === selectedWordRange.from.surahNumber &&
      ayahFiles.length > 0 &&
      ayahFiles[0].surahNumber === selectedWordRange.from.surahNumber
    ) {
      const idx = ayahFiles.findIndex((f) => f.verseKey === startKey)
      if (idx >= 0) {
        desiredAyahKeyRef.current = null
        setCurrentAyahIndex(idx)
        const targetFile = ayahFiles[idx]
        if (targetFile.startMs !== undefined && !targetFile.segments?.length) {
          seekToAyahStart(targetFile, false)
        } else {
          const audio = audioRef.current
          const targetSegs = normalizeRecitationSegments(targetFile.segments)
          const wordStartMs = findSegmentStartMs(targetSegs, selectedWordRange.from.wordIdx)
          if (
            audio &&
            stripMediaFragment(audio.src) === stripMediaFragment(targetFile.url) &&
            audio.readyState >= 1 &&
            audio.seekable.length > 0
          ) {
            setCurrentSrc(targetFile.url)
            const targetSec = wordStartMs / 1000
            if (Math.abs(audio.currentTime - targetSec) > 0.2) {
              audio.currentTime = targetSec
            } else {
              pendingStartSeekWordRef.current = null
            }
            pendingAyahSeekMsRef.current = null
          } else {
            setCurrentSrc(withStartFragment(targetFile.url, wordStartMs))
          }
        }
      }
    } else {
      desiredAyahKeyRef.current = startKey
      setSurahNumber(selectedWordRange.from.surahNumber)
    }
  }, [ayahFiles, mode, reciters, seekToAyahStart, selectedReciter, selectedWordRange, surahNumber])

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
        // Never fall back to the full-surah stream loader while in ayah-by-ayah mode
        if (mode === 'surah') {
          void loadSurahStream(selectedReciter, surahNumber)
        }
      }
      return
    }
    try {
      pendingAutoPlayRef.current = true
      rangeEndHandledRef.current = false
      const hasPendingSeek =
        pendingStartSeekWordRef.current !== null || pendingAyahSeekMsRef.current !== null
      if (hasPendingSeek) {
        const readyToPlay = applyPendingStartSeek()
        if (!readyToPlay) {
          // Wait for onSeeked to fire at the exact ayah/word before emitting audio
          return
        }
      } else {
        // When replaying or starting a drag-selected word range, always jump back to the selected start word
        const activeRange = rangeRef.current
        const currFile = currentAyahRef.current
        if (
          activeRange.kind === 'ayah' &&
          activeRange.fromWordIdx !== undefined &&
          currFile &&
          currFile.verseKey === `${activeRange.fromSurah}:${activeRange.fromAyah}` &&
          currFile.segments?.length &&
          audio.readyState >= 1
        ) {
          const segs = normalizeRecitationSegments(currFile.segments)
          const startSec = findSegmentStartMs(segs, activeRange.fromWordIdx) / 1000
          const isSameVerseRange =
            activeRange.toSurah === activeRange.fromSurah &&
            activeRange.toAyah === activeRange.fromAyah
          const endSec =
            isSameVerseRange && activeRange.toWordIdx !== undefined
              ? (findSegmentEndMs(segs, activeRange.toWordIdx) ?? Infinity) / 1000
              : Infinity
          if (audio.currentTime < startSec - 0.1 || audio.currentTime >= endSec - 0.05) {
            pendingStartSeekWordRef.current = {
              verseKey: currFile.verseKey,
              wordIdx: activeRange.fromWordIdx,
            }
            audio.currentTime = startSec
            return
          }
        }
      }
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
    rangeEndHandledRef.current = false
    pendingStartSeekWordRef.current =
      nextRange.fromWordIdx !== undefined
        ? { verseKey: startKey, wordIdx: nextRange.fromWordIdx }
        : null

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
        seekToAyahStart(ayahFiles[idx], true)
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
    seekToAyahStart(ayahFiles[nextIdx], isPlaying)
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
          seekToAyahStart(ayahFiles[0], true)
        } else {
          setIsPlaying(false)
        }
        return
      }
      repeatCountRef.current += 1
      if (repeatMode === 'inf' || repeatCountRef.current < repeatMode) {
        const audio = audioRef.current
        if (audio) {
          timedAyahEndHandledRef.current = -1
          const startSec =
            currentAyah?.startMs !== undefined ? currentAyah.startMs / 1000 : 0
          audio.currentTime = startSec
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
              seekToAyahStart(ayahFiles[startIdx], true)
            } else {
              desiredAyahKeyRef.current = startKey
              setSurahNumber(range.fromSurah)
            }
          } else {
            pendingAutoPlayRef.current = false
            audioRef.current?.pause()
            setIsPlaying(false)
          }
          return
        }
      }

      if (currentAyahIndex + 1 < ayahFiles.length) {
        const nextIdx = currentAyahIndex + 1
        const nextFile = ayahFiles[nextIdx]
        pendingAutoPlayRef.current = true
        rangeEndHandledRef.current = false
        timedAyahEndHandledRef.current = -1
        setCurrentAyahIndex(nextIdx)
        // Timed full-surah streams already share the same playing <audio> element — advance without reloading!
        if (
          nextFile.startMs === undefined ||
          stripMediaFragment(currentSrc) !== stripMediaFragment(nextFile.url)
        ) {
          seekToAyahStart(nextFile, true)
        }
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
  handleEndedRef.current = handleEnded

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
      pendingAyahSeekMsRef.current = null
      pendingStartSeekWordRef.current = null
      audioRef.current.currentTime = targetTime
      setCurrentTime(targetTime)
      timedAyahEndHandledRef.current = -1
      // Snap active ayah to match scrubbed timestamp on timed full-surah streams
      if (ayahFiles[0]?.startMs !== undefined) {
        const ms = targetTime * 1000
        const matchIdx = ayahFiles.findIndex(
          (f) => f.startMs !== undefined && f.endMs !== undefined && ms >= f.startMs && ms <= f.endMs,
        )
        if (matchIdx >= 0 && matchIdx !== currentAyahIndex) {
          setCurrentAyahIndex(matchIdx)
        }
      }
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
    if (selectedReciter.hfFolder) {
      const hfFolder = selectedReciter.hfFolder
      setIsLoadingStream(true)
      setPlayingBismillah(false)
      void fetchHfVerseAudioByChapter(hfFolder, surahNumber)
        .then((files) => {
          setAyahFiles(files)
          const idx = Math.min(currentAyahIndex, Math.max(0, files.length - 1))
          if (files[idx]) setCurrentSrc(files[idx].url)
        })
        .catch(() => setError('Unable to load ayah audio right now.'))
        .finally(() => setIsLoadingStream(false))
    } else if (
      mode === 'ayah' &&
      selectedReciter.source === 'mp3quran' &&
      selectedReciter.mp3TimingReadId &&
      selectedReciter.mp3QuranMoshaf
    ) {
      const moshaf = selectedReciter.mp3QuranMoshaf
      const surahUrl = buildMp3QuranSurahUrl(moshaf, surahNumber)
      if (!surahUrl) {
        setError('Unable to build surah audio URL.')
        return
      }
      setIsLoadingStream(true)
      setPlayingBismillah(false)
      void Promise.all([
        fetchMp3QuranAyahTimings(selectedReciter.mp3TimingReadId, surahNumber),
        fetchChapterVerseMeta(surahNumber).catch(() => ({
          pageMap: {} as Record<string, number>,
          textMap: {} as Record<string, string>,
        })),
      ])
        .then(([timings, verseMeta]) => {
          const files: AyahAudioFile[] = timings.map((t) => ({
            verseKey: `${surahNumber}:${t.ayah}`,
            surahNumber,
            ayahNumber: t.ayah,
            url: surahUrl,
            startMs: t.startMs,
            endMs: t.endMs,
          }))
          setVersePageMap((prev) => ({ ...prev, ...verseMeta.pageMap }))
          setAyahFiles(files)
          const idx = Math.min(currentAyahIndex, Math.max(0, files.length - 1))
          if (files[idx]) seekToAyahStart(files[idx], true)
        })
        .catch(() => setError('Unable to load ayah audio right now.'))
        .finally(() => setIsLoadingStream(false))
    } else if (mode === 'ayah' && selectedReciter.ayahRecitationId !== null) {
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
    onClose?.()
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
        preload={mode === 'ayah' ? 'auto' : 'metadata'}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime)
          syncWordNow()
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget
          setDuration(el.duration || 0)
          el.playbackRate = speed
          const ready = applyPendingStartSeek()
          if (ready && pendingAutoPlayRef.current && el.paused) {
            void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
          }
        }}
        onProgress={(e) => {
          const el = e.currentTarget
          if (pendingStartSeekWordRef.current === null && pendingAyahSeekMsRef.current === null) {
            return
          }
          const ready = applyPendingStartSeek()
          if (ready && pendingAutoPlayRef.current && el.paused) {
            void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
          }
        }}
        onCanPlay={(e) => {
          const el = e.currentTarget
          const ready = applyPendingStartSeek()
          if (ready && pendingAutoPlayRef.current && el.paused) {
            void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
          }
        }}
        onCanPlayThrough={(e) => {
          const el = e.currentTarget
          if (pendingStartSeekWordRef.current === null && pendingAyahSeekMsRef.current === null) {
            return
          }
          const ready = applyPendingStartSeek()
          if (ready && pendingAutoPlayRef.current && el.paused) {
            void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
          }
        }}
        onPlay={() => {
          setIsPlaying(true)
          rangeEndHandledRef.current = false
          const ready = applyPendingStartSeek()
          if (ready) {
            syncWordNow()
          }
        }}
        onPlaying={() => {
          setIsPlaying(true)
          syncWordNow()
        }}
        onSeeked={() => {
          rangeEndHandledRef.current = false
          const audio = audioRef.current
          if (audio && pendingAyahSeekMsRef.current !== null) {
            if (Math.abs(audio.currentTime - pendingAyahSeekMsRef.current / 1000) <= 1.5) {
              pendingAyahSeekMsRef.current = null
              seekAttemptsRef.current = { key: '', count: 0 }
            }
          }
          if (audio && pendingStartSeekWordRef.current) {
            const segs = activeSegmentsRef.current
            if (segs.length > 0 && pendingStartSeekWordRef.current.verseKey === activeWordVerseKeyRef.current) {
              const targetSec = findSegmentStartMs(segs, pendingStartSeekWordRef.current.wordIdx) / 1000
              if (Math.abs(audio.currentTime - targetSec) <= 1.5) {
                pendingStartSeekWordRef.current = null
                seekAttemptsRef.current = { key: '', count: 0 }
              }
            }
          }
          if (pendingAyahSeekMsRef.current !== null || pendingStartSeekWordRef.current !== null) {
            // Do not re-enter applyPendingStartSeek synchronously from onSeeked — wait for onProgress / onCanPlayThrough
            return
          }
          if (audio && pendingAutoPlayRef.current && audio.paused) {
            void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
          }
          syncWordNow()
        }}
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
            const resumeKey = currentAyahRef.current?.verseKey ?? lastKnownVerseKeyRef.current
            if (resumeKey) {
              desiredAyahKeyRef.current = resumeKey
            }
            const targetSupportsWords =
              rec.source === 'quran-com' ||
              Boolean(rec.hfFolder) ||
              Boolean(rec.qsRecordingId) ||
              Boolean(rec.qcChapterSegmentsId)
            const audio = audioRef.current
            const activeRange = rangeRef.current
            const liveWordForResume =
              resumeKey && lastActiveWordRef.current?.verseKey === resumeKey
                ? lastActiveWordRef.current.wordIdx
                : null
            if (targetSupportsWords && resumeKey && liveWordForResume !== null && liveWordForResume > 0) {
              // Resume at the exact word the previous imam was reciting
              pendingStartSeekWordRef.current = {
                verseKey: resumeKey,
                wordIdx: liveWordForResume,
              }
            } else if (
              targetSupportsWords &&
              activeRange.kind === 'ayah' &&
              activeRange.fromWordIdx !== undefined &&
              resumeKey === `${activeRange.fromSurah}:${activeRange.fromAyah}`
            ) {
              pendingStartSeekWordRef.current = {
                verseKey: resumeKey,
                wordIdx: activeRange.fromWordIdx,
              }
            } else {
              pendingStartSeekWordRef.current = null
            }
            if (audio) {
              audio.pause()
              audio.removeAttribute('src')
              audio.load()
            }
            pendingAutoPlayRef.current = isPlaying
            timedAyahEndHandledRef.current = -1
            rangeEndHandledRef.current = false
            pendingAyahSeekMsRef.current = null
            seekAttemptsRef.current = { key: '', count: 0 }
            setCurrentSrc('')
            setSelectedReciter(rec)
            setError(null)
            setNotice(null)
            setPlayingBismillah(false)
            if (!rec.supportsAyahByAyah && range.kind === 'ayah') {
              setRange({ kind: 'none' })
            }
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

          {!alwaysVisible && (
            <button
              type="button"
              className="qap-icon-btn qap-close-btn"
              onClick={handleClose}
              aria-label="Close audio player"
              title="Close player"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export default QuranAudioPlayer
