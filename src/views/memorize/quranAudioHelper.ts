import { useCallback, useEffect, useRef, useState } from 'react'
import { HISN_AUDIO_MAP, PENDING_ZIKR_AUDIO_MAP } from '@/data/hisnAudioMap'

export type QuranReciterId = 'alafasy' | 'dosari'

export const QURAN_RECITERS: Array<{ id: QuranReciterId; label: string; shortLabel: string; baseUrl: string }> = [
  {
    id: 'alafasy',
    label: 'Mishary Rashid Alafasy',
    shortLabel: 'Alafasy',
    baseUrl: 'https://everyayah.com/data/Alafasy_128kbps',
  },
  {
    id: 'dosari',
    label: 'Yasser Al-Dosari',
    shortLabel: 'Al-Dosari',
    baseUrl: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps',
  },
]

const RECITER_STORAGE_KEY = 'qb_quran_reciter'

export function getSavedReciter(): QuranReciterId {
  try {
    const val = localStorage.getItem(RECITER_STORAGE_KEY)
    if (val === 'dosari' || val === 'alafasy') return val
  } catch {
    /* ignore storage errors */
  }
  return 'alafasy'
}

export function setSavedReciter(reciter: QuranReciterId): void {
  try {
    localStorage.setItem(RECITER_STORAGE_KEY, reciter)
  } catch {
    /* ignore storage errors */
  }
}

export interface AyahAudioTrack {
  surah: number
  ayah: number
  key: string
  url: string
  audioSource: 'everyayah' | 'hisn'
  reciterLabel?: string
}

function pad3(n: number): string {
  return String(n).padStart(3, '0')
}

export interface AudioLookupInput {
  id?: string
  source: string
  authenticity?: string
  surahName?: string
  ayahNumber?: string
}

/** IDs whose source notes mention a Qur'anic verse for context/adaptation rather than verbatim full-ayah text. */
const NON_VERBATIM_QURAN_IDS = new Set([
  'zikr-adhkar-56', // Adapted Sunnah thunder dhikr (Qur'an 13:13 is a longer verse)
  'zikr-adhkar-85', // Hadith dua "Allahumma salli 'alayhim" (cf. Qur'an 9:103 is a cross-reference)
])

/**
 * Resolve verified Arabic audio URLs for a Dua or Zikr item:
 * 1. Verbatim Qur'an-sourced entries -> real ayah-by-ayah MP3s from EveryAyah (Alafasy or Yasser Al-Dosari).
 * 2. Matched Hadith-sourced entries -> real MP3 recording from Hisnul Muslim (Hamad ibn Muhammad Al-Durayhim).
 * Returns [] if no verified recording is available (never generates fake audio).
 */
export function getQuranAudioTracksForItem(
  item: AudioLookupInput,
  reciterId: QuranReciterId = getSavedReciter(),
): AyahAudioTrack[] {
  if (item.id && NON_VERBATIM_QURAN_IDS.has(item.id)) {
    return []
  }

  const reciter = QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0]

  // Special multi-surah Qur'anic Zikr: Al-Mu'awwidhat (Al-Ikhlas, Al-Falaq, An-Nas)
  if (item.id === 'zikr-three-quls') {
    const surahs: Array<[number, number]> = [
      [112, 4],
      [113, 5],
      [114, 6],
    ]
    const tracks: AyahAudioTrack[] = []
    for (const [surah, count] of surahs) {
      for (let ayah = 1; ayah <= count; ayah++) {
        tracks.push({
          surah,
          ayah,
          key: `${surah}:${ayah}`,
          url: `${reciter.baseUrl}/${pad3(surah)}${pad3(ayah)}.mp3`,
          audioSource: 'everyayah',
          reciterLabel: reciter.label,
        })
      }
    }
    return tracks
  }

  const sourceText = item.source || ''
  const isCrossRefOnly = /\bcf\.\s*qur['’]?an/i.test(sourceText)
  const isQuran =
    !isCrossRefOnly &&
    (/qur['’]?an/i.test(sourceText) ||
      /qur['’]?anic/i.test(item.authenticity || '') ||
      Boolean(item.surahName && item.ayahNumber))

  if (isQuran) {
    const match = sourceText.match(/(\d+):(\d+)(?:[–-](\d+))?/)
    if (match) {
      const surah = Number(match[1])
      const startAyah = Number(match[2])
      const endAyah = match[3] ? Number(match[3]) : startAyah

      if (
        Number.isFinite(surah) &&
        surah >= 1 &&
        surah <= 114 &&
        Number.isFinite(startAyah) &&
        startAyah >= 1 &&
        Number.isFinite(endAyah) &&
        endAyah >= startAyah
      ) {
        if (/3:191,\s*194/.test(sourceText)) {
          return [191, 194].map((ayah) => ({
            surah: 3,
            ayah,
            key: `3:${ayah}`,
            url: `${reciter.baseUrl}/${pad3(3)}${pad3(ayah)}.mp3`,
            audioSource: 'everyayah' as const,
            reciterLabel: reciter.label,
          }))
        }

        const tracks: AyahAudioTrack[] = []
        for (let ayah = startAyah; ayah <= endAyah && tracks.length < 10; ayah++) {
          tracks.push({
            surah,
            ayah,
            key: `${surah}:${ayah}`,
            url: `${reciter.baseUrl}/${pad3(surah)}${pad3(ayah)}.mp3`,
            audioSource: 'everyayah',
            reciterLabel: reciter.label,
          })
        }
        return tracks
      }
    }
  }

  // Hadith-referred Duas & Zikr with Hisnul Muslim API MP3 (excl. 7 removed mismatches)
  const hisnUrl = item.id ? (HISN_AUDIO_MAP[item.id] ?? PENDING_ZIKR_AUDIO_MAP[item.id]) : undefined
  if (hisnUrl) {
    return [
      {
        surah: 0,
        ayah: 0,
        key: 'Hisnul Muslim',
        url: hisnUrl,
        audioSource: 'hisn',
        reciterLabel: 'Hamad ibn Muhammad Al-Durayhim',
      },
    ]
  }

  return []
}

/** Reusable hook for tap-to-play verified Arabic audio on Dua/Zikr cards. */
export function useQuranAudioPlayer() {
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [reciter, setReciterState] = useState<QuranReciterId>(() => getSavedReciter())
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const stop = useCallback(() => {
    audioRef.current?.pause()
    audioRef.current = null
    setPlayingId(null)
  }, [])

  const setReciter = useCallback(
    (next: QuranReciterId) => {
      setReciterState(next)
      setSavedReciter(next)
      stop()
    },
    [stop],
  )

  const toggleItem = useCallback(
    (id: string, item: AudioLookupInput) => {
      if (playingId === id) {
        stop()
        return
      }
      const tracks = getQuranAudioTracksForItem({ ...item, id: item.id ?? id }, reciter)
      if (!tracks.length) return

      const playIdx = (idx: number) => {
        const track = tracks[idx]
        if (!track) {
          stop()
          return
        }
        audioRef.current?.pause()
        const el = new Audio(track.url)
        el.onended = () => {
          if (idx + 1 < tracks.length) {
            playIdx(idx + 1)
          } else {
            stop()
          }
        }
        el.onerror = () => stop()
        audioRef.current = el
        setPlayingId(id)
        void el.play().catch(() => stop())
      }

      playIdx(0)
    },
    [playingId, reciter, stop],
  )

  useEffect(() => stop, [stop])

  return { playingId, reciter, setReciter, toggleItem, stop }
}
