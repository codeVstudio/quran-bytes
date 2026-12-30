import { useCallback, useEffect, useRef, useState } from 'react'
import { HISN_AUDIO_MAP } from '@/data/hisnAudioMap'

const RECITER_BASE = 'https://everyayah.com/data/Alafasy_128kbps'

export interface AyahAudioTrack {
  surah: number
  ayah: number
  key: string
  url: string
  audioSource: 'everyayah' | 'hisn'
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
 * 1. Verbatim Qur'an-sourced entries -> real ayah-by-ayah MP3s from EveryAyah (Mishary Rashid Alafasy).
 * 2. Directly verified Hadith-sourced entries -> real MP3 recording from HISN_AUDIO_MAP.
 * Returns [] if no verified recording is available (never generates fake audio).
 */
export function getQuranAudioTracksForItem(item: AudioLookupInput): AyahAudioTrack[] {
  if (item.id && NON_VERBATIM_QURAN_IDS.has(item.id)) {
    return []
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
            url: `${RECITER_BASE}/${pad3(3)}${pad3(ayah)}.mp3`,
            audioSource: 'everyayah' as const,
          }))
        }

        const tracks: AyahAudioTrack[] = []
        for (let ayah = startAyah; ayah <= endAyah && tracks.length < 10; ayah++) {
          tracks.push({
            surah,
            ayah,
            key: `${surah}:${ayah}`,
            url: `${RECITER_BASE}/${pad3(surah)}${pad3(ayah)}.mp3`,
            audioSource: 'everyayah',
          })
        }
        return tracks
      }
    }
  }

  // Fallback for Hadith-referred Duas & Zikr with a verified Hisnul Muslim recording
  if (item.id && HISN_AUDIO_MAP[item.id]) {
    return [
      {
        surah: 0,
        ayah: 0,
        key: 'Hisnul Muslim',
        url: HISN_AUDIO_MAP[item.id],
        audioSource: 'hisn',
      },
    ]
  }

  return []
}

/** Reusable hook for tap-to-play verified Arabic audio on Dua/Zikr cards. */
export function useQuranAudioPlayer() {
  const [playingId, setPlayingId] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const stop = useCallback(() => {
    audioRef.current?.pause()
    audioRef.current = null
    setPlayingId(null)
  }, [])

  const toggleItem = useCallback(
    (id: string, item: AudioLookupInput) => {
      if (playingId === id) {
        stop()
        return
      }
      const tracks = getQuranAudioTracksForItem({ ...item, id: item.id ?? id })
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
    [playingId, stop],
  )

  useEffect(() => stop, [stop])

  return { playingId, toggleItem, stop }
}
