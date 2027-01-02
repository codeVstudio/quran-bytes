import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'
import { getSurahByNumber, MUSHAF_SURAHS } from '../mushafCatalog'
import ThemedSelect from './ThemedSelect'

export type AudioRangeConfig =
  | { kind: 'none' }
  | { kind: 'surah'; fromSurah: number; toSurah: number; loop: boolean }
  | {
      kind: 'ayah'
      fromSurah: number
      fromAyah: number
      fromWordIdx?: number
      toSurah: number
      toAyah: number
      toWordIdx?: number
      loop: boolean
    }

export function compareVerseRefs(
  s1: number,
  a1: number,
  s2: number,
  a2: number,
): number {
  if (s1 !== s2) return s1 - s2
  return a1 - a2
}

export function formatRangeChipLabel(range: AudioRangeConfig): string {
  if (range.kind === 'surah') {
    const label =
      range.fromSurah === range.toSurah
        ? `S${range.fromSurah}`
        : `S${range.fromSurah}–S${range.toSurah}`
    return range.loop ? `↻ ${label}` : label
  }
  if (range.kind === 'ayah') {
    const hasWords = range.fromWordIdx !== undefined || range.toWordIdx !== undefined
    let label: string
    if (hasWords) {
      const fw = (range.fromWordIdx ?? 0) + 1
      const tw = (range.toWordIdx ?? 0) + 1
      label =
        range.fromSurah === range.toSurah && range.fromAyah === range.toAyah
          ? fw === tw
            ? `${range.fromSurah}:${range.fromAyah} (w${fw})`
            : `${range.fromSurah}:${range.fromAyah} (w${fw}–${tw})`
          : `${range.fromSurah}:${range.fromAyah} w${fw}–${range.toSurah}:${range.toAyah} w${tw}`
    } else {
      label =
        range.fromSurah === range.toSurah && range.fromAyah === range.toAyah
          ? `${range.fromSurah}:${range.fromAyah}`
          : `${range.fromSurah}:${range.fromAyah}–${range.toSurah}:${range.toAyah}`
    }
    return range.loop ? `↻ ${label}` : label
  }
  return 'Range'
}

export interface AudioRangePanelProps {
  range: AudioRangeConfig
  currentSurah: number
  currentAyahNumber: number
  defaultTab: 'surah' | 'ayah'
  onApply: (next: AudioRangeConfig) => void
  onClose: () => void
}

function clampAyah(surah: number, value: number): number {
  const max = getSurahByNumber(surah).numberOfAyahs
  if (!Number.isFinite(value)) return 1
  return Math.max(1, Math.min(max, Math.round(value)))
}

export function AudioRangePanel({
  range,
  currentSurah,
  currentAyahNumber,
  defaultTab,
  onApply,
  onClose,
}: AudioRangePanelProps) {
  const [tab, setTab] = useState<'surah' | 'ayah'>(() =>
    range.kind === 'none' ? defaultTab : range.kind,
  )
  const [fromSurah, setFromSurah] = useState<number>(() =>
    range.kind === 'none' ? currentSurah : range.fromSurah,
  )
  const [toSurah, setToSurah] = useState<number>(() =>
    range.kind === 'none' ? currentSurah : range.toSurah,
  )
  const [fromAyah, setFromAyah] = useState<number>(() =>
    range.kind === 'ayah' ? range.fromAyah : Math.max(1, currentAyahNumber || 1),
  )
  const [toAyah, setToAyah] = useState<number>(() => {
    if (range.kind === 'ayah') return range.toAyah
    const max = getSurahByNumber(currentSurah).numberOfAyahs
    return Math.min(max, Math.max(1, (currentAyahNumber || 1) + 4))
  })
  const [loop, setLoop] = useState<boolean>(() =>
    range.kind === 'none' ? false : range.loop,
  )
  const [openMenu, setOpenMenu] = useState<'from' | 'to' | null>(null)
  const openMenuRef = useRef<'from' | 'to' | null>(null)
  openMenuRef.current = openMenu

  const surahOptions = useMemo(
    () =>
      MUSHAF_SURAHS.map((s) => ({
        value: String(s.number),
        label: `${s.number}. ${s.englishName}`,
      })),
    [],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openMenuRef.current) return
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const fromSurahMeta = getSurahByNumber(fromSurah)
  const toSurahMeta = getSurahByNumber(toSurah)

  const handleFromSurahChange = (nextFrom: number) => {
    const safeFrom = Math.max(1, Math.min(114, nextFrom))
    setFromSurah(safeFrom)
    const nextFromAyah = clampAyah(safeFrom, fromAyah)
    setFromAyah(nextFromAyah)
    if (safeFrom > toSurah) {
      setToSurah(safeFrom)
      setToAyah(getSurahByNumber(safeFrom).numberOfAyahs)
    } else if (tab === 'ayah' && safeFrom === toSurah && nextFromAyah > toAyah) {
      setToAyah(nextFromAyah)
    }
  }

  const handleToSurahChange = (nextTo: number) => {
    const safeTo = Math.max(1, Math.min(114, nextTo))
    setToSurah(safeTo)
    const nextToAyah = clampAyah(safeTo, toAyah)
    setToAyah(nextToAyah)
    if (safeTo < fromSurah) {
      setFromSurah(safeTo)
      setFromAyah(1)
    } else if (tab === 'ayah' && safeTo === fromSurah && nextToAyah < fromAyah) {
      setFromAyah(nextToAyah)
    }
  }

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault()
    if (tab === 'surah') {
      const f = Math.max(1, Math.min(114, fromSurah))
      const t = Math.max(f, Math.min(114, toSurah))
      onApply({ kind: 'surah', fromSurah: f, toSurah: t, loop })
    } else {
      const fS = Math.max(1, Math.min(114, fromSurah))
      const tS = Math.max(fS, Math.min(114, toSurah))
      const fA = clampAyah(fS, fromAyah)
      let tA = clampAyah(tS, toAyah)
      if (fS === tS && tA < fA) tA = fA
      onApply({
        kind: 'ayah',
        fromSurah: fS,
        fromAyah: fA,
        toSurah: tS,
        toAyah: tA,
        loop,
      })
    }
    onClose()
  }

  return (
    <form
      className="qap-range-panel"
      role="dialog"
      aria-label="Playback range"
      onSubmit={handleApply}
    >
      <div className="qap-range-head">
        <div className="qap-range-head-left">
          <p className="reciter-picker-kicker">Range</p>
          <div className="qap-range-tabs" role="tablist" aria-label="Range mode">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'surah'}
              className={cn('reciter-tab-btn qap-range-tab', tab === 'surah' && 'is-active')}
              onClick={() => setTab('surah')}
            >
              Surah
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'ayah'}
              className={cn('reciter-tab-btn qap-range-tab', tab === 'ayah' && 'is-active')}
              onClick={() => setTab('ayah')}
            >
              Ayah
            </button>
          </div>
        </div>

        <button
          type="button"
          className="mini-action-btn qap-range-close"
          onClick={onClose}
          aria-label="Close range panel"
        >
          ✕
        </button>
      </div>

      <div className="qap-range-grid">
        <div className="qap-range-field">
          <label htmlFor="qap-range-from-surah">From</label>
          <div className="qap-range-inputs">
            <ThemedSelect
              id="qap-range-from-surah"
              value={String(fromSurah)}
              options={surahOptions}
              isOpen={openMenu === 'from'}
              onOpenChange={(open) => setOpenMenu(open ? 'from' : null)}
              onChange={(val) => handleFromSurahChange(Number(val))}
              ariaLabel="Starting surah"
              direction="up"
            />

            {tab === 'ayah' && (
              <div className="qap-range-ayah-wrap">
                <span>:</span>
                <input
                  id="qap-range-from-ayah"
                  type="number"
                  min={1}
                  max={fromSurahMeta.numberOfAyahs}
                  className="qap-range-ayah-input"
                  value={fromAyah}
                  onChange={(e) => setFromAyah(Number(e.target.value))}
                  onBlur={() => {
                    const clamped = clampAyah(fromSurah, fromAyah)
                    setFromAyah(clamped)
                    if (fromSurah === toSurah && clamped > toAyah) setToAyah(clamped)
                  }}
                  aria-label="Starting ayah number"
                />
                <span className="qap-range-ayah-max">/ {fromSurahMeta.numberOfAyahs}</span>
              </div>
            )}
          </div>
        </div>

        <div className="qap-range-field">
          <label htmlFor="qap-range-to-surah">To</label>
          <div className="qap-range-inputs">
            <ThemedSelect
              id="qap-range-to-surah"
              value={String(toSurah)}
              options={surahOptions}
              isOpen={openMenu === 'to'}
              onOpenChange={(open) => setOpenMenu(open ? 'to' : null)}
              onChange={(val) => handleToSurahChange(Number(val))}
              ariaLabel="Ending surah"
              direction="up"
            />

            {tab === 'ayah' && (
              <div className="qap-range-ayah-wrap">
                <span>:</span>
                <input
                  id="qap-range-to-ayah"
                  type="number"
                  min={1}
                  max={toSurahMeta.numberOfAyahs}
                  className="qap-range-ayah-input"
                  value={toAyah}
                  onChange={(e) => setToAyah(Number(e.target.value))}
                  onBlur={() => {
                    const clamped = clampAyah(toSurah, toAyah)
                    if (fromSurah === toSurah && clamped < fromAyah) {
                      setToAyah(fromAyah)
                    } else {
                      setToAyah(clamped)
                    }
                  }}
                  aria-label="Ending ayah number"
                />
                <span className="qap-range-ayah-max">/ {toSurahMeta.numberOfAyahs}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="qap-range-foot">
        <label className={cn('reciter-riwayah-toggle', loop && 'is-active')}>
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => setLoop(e.target.checked)}
          />
          <span>Loop range</span>
        </label>

        <div className="qap-range-actions">
          {range.kind !== 'none' && (
            <button
              type="button"
              className="mini-action-btn"
              onClick={() => {
                onApply({ kind: 'none' })
                onClose()
              }}
            >
              Clear
            </button>
          )}
          <button type="submit" className="qap-range-apply-btn">
            Apply &amp; Play
          </button>
        </div>
      </div>
    </form>
  )
}

export default AudioRangePanel
