import { useMemo, useState } from 'react'
import { getFirstLetterCues } from '../memorizationText'
import type { MemorizableItem } from '../types'

interface FirstLetterMethodProps {
  item: MemorizableItem
  onComplete: () => void
}

export function FirstLetterMethod({ item, onComplete }: FirstLetterMethodProps) {
  const cues = useMemo(() => getFirstLetterCues(item.arabic), [item.arabic])
  const [revealed, setRevealed] = useState(false)
  const [showTranslitCue, setShowTranslitCue] = useState(false)
  const [completed, setCompleted] = useState(false)

  const handleReveal = () => {
    setRevealed((r) => !r)
  }

  const handleDone = () => {
    setRevealed(true)
    setCompleted(true)
    onComplete()
  }

  return (
    <div className="mem-method-panel">
      <p className="mem-hint">
        Use only the first Arabic letter of each word to recall the full supplication.
      </p>

      <div className="mem-cue-grid" dir="rtl" lang="ar" aria-label="First letter cues">
        {cues.map((cue, idx) => (
          <span key={idx} className="mem-cue-tile arabic">
            {cue}
          </span>
        ))}
      </div>

      {showTranslitCue && (
        <div className="mem-reveal-card">
          <span className="mem-field-label">Transliteration Cue</span>
          <p className="mem-translit-text">{item.transliteration}</p>
        </div>
      )}

      {revealed && (
        <div className="mem-reveal-card mem-arabic-card">
          <span className="mem-field-label">Full Arabic Text</span>
          <p className="mem-arabic-text arabic" dir="rtl" lang="ar">
            {item.arabic}
          </p>
        </div>
      )}

      <div className="mem-controls-row">
        <button type="button" className="mem-btn mem-btn-accent" onClick={handleReveal}>
          {revealed ? 'Hide Answer' : 'Reveal Answer'}
        </button>
        <button
          type="button"
          className={`mem-btn ${showTranslitCue ? 'mem-btn-active' : ''}`}
          onClick={() => setShowTranslitCue((v) => !v)}
        >
          {showTranslitCue ? 'Hide Transliteration Cue' : 'Show Transliteration Cue'}
        </button>
        <button type="button" className="mem-btn mem-btn-primary" onClick={handleDone}>
          {completed ? '✓ Practice Logged' : 'Mark Recall Complete'}
        </button>
      </div>
    </div>
  )
}
