import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getEditionRiwayahKey,
  getRiwayahDisplayName,
  type AudioReciter,
  type ReciterCategory,
} from '@/services/quranAudioApi'
import { cn } from '@/utils/classNames'
import type { MushafEdition } from '../mushafEditions'

export interface ReciterPickerProps {
  reciters: AudioReciter[]
  selectedUid: string | null
  activeEdition: MushafEdition
  loading: boolean
  error: string | null
  onSelect: (reciter: AudioReciter) => void
  onRetry: () => void
  onClose: () => void
}

const CATEGORY_TABS: Array<{ id: ReciterCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'haram', label: 'Masjid al-Haram' },
  { id: 'nabawi', label: 'Masjid an-Nabawi' },
]

export function ReciterPicker({
  reciters,
  selectedUid,
  activeEdition,
  loading,
  error,
  onSelect,
  onRetry,
  onClose,
}: ReciterPickerProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ReciterCategory>('all')
  const [matchRiwayah, setMatchRiwayah] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const editionRiwayahKey = useMemo(
    () => getEditionRiwayahKey(activeEdition.id),
    [activeEdition.id],
  )
  const editionRiwayahName = getRiwayahDisplayName(editionRiwayahKey)

  useEffect(() => {
    searchInputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const counts = useMemo(() => {
    const tally: Record<ReciterCategory, number> = {
      all: 0,
      haram: 0,
      nabawi: 0,
      other: 0,
    }
    for (const r of reciters) {
      if (matchRiwayah && r.riwayahKey !== editionRiwayahKey) continue
      tally.all += 1
      tally[r.category] += 1
    }
    return tally
  }, [editionRiwayahKey, matchRiwayah, reciters])

  const riwayahMatchCount = useMemo(
    () => reciters.filter((r) => r.riwayahKey === editionRiwayahKey).length,
    [editionRiwayahKey, reciters],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = reciters.filter((r) => {
      if (matchRiwayah && r.riwayahKey !== editionRiwayahKey) return false
      if (category !== 'all' && r.category !== category) return false
      if (!q) return true
      return (
        r.name.toLowerCase().includes(q) ||
        (r.arabicName?.toLowerCase().includes(q) ?? false) ||
        r.style.toLowerCase().includes(q) ||
        r.riwayahLabel.toLowerCase().includes(q)
      )
    })

    // Gently float riwayah-matching reciters to the top even when filter toggle is off
    if (!matchRiwayah && editionRiwayahKey !== 'hafs') {
      return [...base].sort((a, b) => {
        const aMatch = a.riwayahKey === editionRiwayahKey ? 0 : 1
        const bMatch = b.riwayahKey === editionRiwayahKey ? 0 : 1
        return aMatch - bMatch
      })
    }

    return base
  }, [category, editionRiwayahKey, matchRiwayah, query, reciters])

  return (
    <div className="reciter-picker" role="dialog" aria-label="Select Quran reciter">
      <div className="reciter-picker-head">
        <div className="reciter-picker-title-row">
          <p className="reciter-picker-kicker">Reciters</p>
          <span className="reciter-picker-sub">{reciters.length}</span>
        </div>

        <div className="reciter-picker-head-actions">
          {riwayahMatchCount > 0 && riwayahMatchCount < reciters.length && (
            <label
              className={cn(
                'reciter-riwayah-toggle',
                matchRiwayah && 'is-active',
              )}
              data-mushaf-tip={`Filter to reciters matching ${activeEdition.title} (${editionRiwayahName})`}
            >
              <input
                type="checkbox"
                checked={matchRiwayah}
                onChange={(e) => setMatchRiwayah(e.target.checked)}
              />
              <span>
                Match {editionRiwayahName} ({riwayahMatchCount})
              </span>
            </label>
          )}

          <button
            type="button"
            className="mini-action-btn reciter-picker-close"
            onClick={onClose}
            aria-label="Close reciter picker"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="reciter-picker-controls">
        <input
          ref={searchInputRef}
          type="search"
          className="editorial-search reciter-picker-search"
          placeholder="Search reciters…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search reciters"
        />

        <div className="reciter-picker-tabs" role="tablist" aria-label="Reciter category filter">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              className={cn('reciter-tab-btn', category === tab.id && 'is-active')}
              onClick={() => setCategory(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="reciter-tab-count">{counts[tab.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="reciter-picker-list" role="listbox" aria-label="Available reciters">
        {loading ? (
          <div className="reciter-picker-state" role="status">
            <span className="qap-spinner" aria-hidden="true" />
            <span>Loading reciter directories…</span>
          </div>
        ) : error ? (
          <div className="reciter-picker-state is-error" role="alert">
            <span>{error}</span>
            <button type="button" className="mini-action-btn" onClick={onRetry}>
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="reciter-picker-state">
            <span>
              No reciters match this filter.
              {matchRiwayah ? ' Try turning off Match Riwayah.' : ''}
            </span>
          </div>
        ) : (
          filtered.map((reciter) => {
            const isSelected = reciter.uid === selectedUid
            return (
              <button
                key={reciter.uid}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={cn('reciter-row', isSelected && 'is-selected')}
                onClick={() => {
                  onSelect(reciter)
                  onClose()
                }}
              >
                <div className="reciter-row-main">
                  <span className="reciter-row-name">{reciter.name}</span>
                  {reciter.arabicName && (
                    <span className="reciter-row-ar" dir="rtl" lang="ar">
                      {reciter.arabicName}
                    </span>
                  )}
                </div>

                {(reciter.category === 'haram' || reciter.category === 'nabawi') && (
                  <div className="reciter-row-badges">
                    {reciter.category === 'haram' && (
                      <span className="reciter-badge is-haram">Makkah</span>
                    )}
                    {reciter.category === 'nabawi' && (
                      <span className="reciter-badge is-nabawi">Madinah</span>
                    )}
                  </div>
                )}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

export default ReciterPicker
