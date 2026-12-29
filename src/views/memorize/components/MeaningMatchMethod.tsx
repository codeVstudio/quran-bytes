import { useMemo, useState } from 'react'
import { buildMeaningPairs, shuffleArray } from '../memorizationText'
import type { MemorizableItem } from '../types'

interface MeaningMatchMethodProps {
  item: MemorizableItem
  pool: MemorizableItem[]
  onComplete: (score: number) => void
}

export function MeaningMatchMethod({ item, pool, onComplete }: MeaningMatchMethodProps) {
  const [round, setRound] = useState(1)
  const pairs = useMemo(() => buildMeaningPairs(item, pool), [item, pool])
  const arabicCards = useMemo(
    () => shuffleArray(pairs, item.id.length * 73 + round * 31),
    [pairs, item.id, round],
  )
  const meaningCards = useMemo(
    () => shuffleArray(pairs, item.id.length * 197 + round * 53),
    [pairs, item.id, round],
  )

  const [selectedArabic, setSelectedArabic] = useState<string | null>(null)
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set())
  const [wrongFlash, setWrongFlash] = useState<{ arabic: string; meaning: string } | null>(null)
  const [attempts, setAttempts] = useState(0)

  const allMatched = pairs.length > 0 && matchedIds.size === pairs.length
  const scorePct = attempts > 0 ? Math.min(100, Math.round((pairs.length / attempts) * 100)) : 100

  const handleSelectMeaning = (meaningId: string) => {
    if (!selectedArabic || matchedIds.has(meaningId)) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)

    if (selectedArabic === meaningId) {
      const next = new Set(matchedIds)
      next.add(meaningId)
      setMatchedIds(next)
      setSelectedArabic(null)
      setWrongFlash(null)
      if (next.size === pairs.length) {
        onComplete(Math.min(100, Math.round((pairs.length / nextAttempts) * 100)))
      }
    } else {
      setWrongFlash({ arabic: selectedArabic, meaning: meaningId })
      window.setTimeout(() => setWrongFlash(null), 650)
    }
  }

  const handleRetry = () => {
    setSelectedArabic(null)
    setMatchedIds(new Set())
    setWrongFlash(null)
    setAttempts(0)
    setRound((r) => r + 1)
  }

  return (
    <div className="mem-method-panel">
      <div className="mem-controls-row">
        <span className="mem-progress-pill">
          Matched {matchedIds.size} / {pairs.length}
        </span>
        <span className="mem-progress-pill">Attempts: {attempts}</span>
        <button type="button" className="mem-btn" onClick={handleRetry}>
          Retry / Reshuffle
        </button>
      </div>

      <p className="mem-hint">
        Select an Arabic phrase first, then click its matching English meaning.
      </p>

      <div className="mem-match-grid">
        <div className="mem-match-col" aria-label="Arabic phrases">
          <span className="mem-field-label">Arabic</span>
          {arabicCards.map((card) => {
            const isMatched = matchedIds.has(card.id)
            const isSelected = selectedArabic === card.id
            const isWrong = wrongFlash?.arabic === card.id
            return (
              <button
                key={card.id}
                type="button"
                dir="rtl"
                lang="ar"
                disabled={isMatched}
                className={`mem-match-card arabic ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''} ${isWrong ? 'is-wrong' : ''}`}
                onClick={() => !isMatched && setSelectedArabic(card.id)}
              >
                {card.arabic}
              </button>
            )
          })}
        </div>

        <div className="mem-match-col" aria-label="English meanings">
          <span className="mem-field-label">English Meaning</span>
          {meaningCards.map((card) => {
            const isMatched = matchedIds.has(card.id)
            const isWrong = wrongFlash?.meaning === card.id
            return (
              <button
                key={card.id}
                type="button"
                disabled={isMatched || !selectedArabic}
                className={`mem-match-card ${isMatched ? 'is-matched' : ''} ${isWrong ? 'is-wrong' : ''}`}
                onClick={() => handleSelectMeaning(card.id)}
              >
                {card.meaning}
              </button>
            )
          })}
        </div>
      </div>

      {allMatched && (
        <div className="mem-feedback is-success" role="status">
          <strong>All pairs matched! Accuracy score: {scorePct}%.</strong>
        </div>
      )}
    </div>
  )
}
