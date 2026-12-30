import { useEffect, useRef, useState } from 'react'
import type { AyahAudioTrack } from '../quranAudioHelper'

interface QuranAyahAudioBarProps {
  tracks: AyahAudioTrack[]
  label: string
}

export function QuranAyahAudioBar({ tracks, label }: QuranAyahAudioBarProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1)
  const [repeat, setRepeat] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const currentTrack = tracks[activeIndex] ?? tracks[0]

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      audioRef.current = null
    }
  }, [])

  useEffect(() => {
    audioRef.current?.pause()
    setActiveIndex(0)
    setIsPlaying(false)
    setErrorMsg(null)
  }, [tracks])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed
    }
  }, [speed])

  if (!currentTrack) return null

  const playTrackAt = (index: number) => {
    const track = tracks[index]
    if (!track) return
    audioRef.current?.pause()
    const el = new Audio(track.url)
    el.playbackRate = speed
    el.onended = () => {
      if (index + 1 < tracks.length) {
        setActiveIndex(index + 1)
        playTrackAt(index + 1)
      } else if (repeat) {
        setActiveIndex(0)
        playTrackAt(0)
      } else {
        setIsPlaying(false)
      }
    }
    el.onerror = () => {
      setIsPlaying(false)
      setErrorMsg('Audio could not be loaded. Check your internet connection and try again.')
    }
    audioRef.current = el
    setActiveIndex(index)
    setErrorMsg(null)
    setIsPlaying(true)
    void el.play().catch(() => {
      setIsPlaying(false)
      setErrorMsg('Browser blocked playback — click Play again.')
    })
  }

  const handleTogglePlay = () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
      return
    }
    playTrackAt(activeIndex)
  }

  return (
    <div
      className="mem-audio-bar"
      role="region"
      aria-label={`Qur'an audio recitation for ${label}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px 14px',
        padding: '12px 16px',
        marginBottom: 16,
        borderRadius: 14,
        border: '1px solid rgba(30, 77, 59, 0.2)',
        background: 'rgba(252, 249, 241, 0.92)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--green, #1e4d3b)' }}>
          {currentTrack.audioSource === 'hisn'
            ? 'Arabic Audio Recitation · Hisnul Muslim'
            : `Qur’an Recitation · Ayah ${currentTrack.key}${tracks.length > 1 ? ` (${activeIndex + 1}/${tracks.length})` : ''}`}
        </span>
        <span style={{ fontSize: 11, color: 'var(--ink-muted, #5c635c)' }}>
          {currentTrack.audioSource === 'hisn'
            ? 'Hamad ibn Muhammad Al-Durayhim · hisnmuslim.com'
            : `${currentTrack.reciterLabel || 'Mishary Rashid Alafasy'} · EveryAyah`}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="mem-btn mem-btn-primary"
          onClick={handleTogglePlay}
        >
          {isPlaying ? '❚❚ Pause' : '▶ Play Recitation'}
        </button>

        <button
          type="button"
          className="mem-btn"
          onClick={() => setSpeed((s) => (s === 0.75 ? 1 : s === 1 ? 1.25 : 0.75))}
        >
          {speed}×
        </button>

        <button
          type="button"
          className={`mem-btn ${repeat ? 'mem-btn-active' : ''}`}
          onClick={() => setRepeat((r) => !r)}
          aria-pressed={repeat}
        >
          Repeat
        </button>
      </div>

      {errorMsg && (
        <p style={{ width: '100%', margin: 0, fontSize: 12, color: '#9c2f24' }} role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  )
}
