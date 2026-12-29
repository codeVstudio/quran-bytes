import { useState } from 'react'
import type { MemorizableItem } from '../types'

interface HideRevealMethodProps {
  item: MemorizableItem
  onComplete: () => void
}

export function HideRevealMethod({ item, onComplete }: HideRevealMethodProps) {
  const [showArabic, setShowArabic] = useState(true)
  const [showTranslit, setShowTranslit] = useState(true)
  const [showTranslation, setShowTranslation] = useState(true)
  const [recallMode, setRecallMode] = useState(false)
  const [completed, setCompleted] = useState(false)

  const handleToggleRecall = () => {
    const next = !recallMode
    setRecallMode(next)
    if (next) {
      setShowArabic(false)
      setShowTranslit(false)
      setShowTranslation(false)
    } else {
      setShowArabic(true)
      setShowTranslit(true)
      setShowTranslation(true)
    }
  }

  const handleShowAll = () => {
    setShowArabic(true)
    setShowTranslit(true)
    setShowTranslation(true)
    setRecallMode(false)
  }

  const handleHideAll = () => {
    setShowArabic(false)
    setShowTranslit(false)
    setShowTranslation(false)
  }

  const handleMarkDone = () => {
    setCompleted(true)
    onComplete()
  }

  return (
    <div className="mem-method-panel">
      <div className="mem-controls-row">
        <button type="button" className="mem-btn" onClick={() => setShowArabic((v) => !v)}>
          {showArabic ? 'Hide Arabic' : 'Reveal Arabic'}
        </button>
        <button type="button" className="mem-btn" onClick={() => setShowTranslit((v) => !v)}>
          {showTranslit ? 'Hide Transliteration' : 'Reveal Transliteration'}
        </button>
        <button type="button" className="mem-btn" onClick={() => setShowTranslation((v) => !v)}>
          {showTranslation ? 'Hide Translation' : 'Reveal Translation'}
        </button>
        <button type="button" className="mem-btn mem-btn-accent" onClick={handleShowAll}>
          Show All
        </button>
        <button type="button" className="mem-btn" onClick={handleHideAll}>
          Hide All
        </button>
        <button
          type="button"
          className={`mem-btn ${recallMode ? 'mem-btn-active' : ''}`}
          onClick={handleToggleRecall}
        >
          {recallMode ? 'Exit Recall Mode' : 'Recall Mode'}
        </button>
      </div>

      {recallMode && !showArabic && (
        <p className="mem-hint">
          Recall Mode active — try reciting from memory, then click any blurred section to check yourself.
        </p>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label={showArabic ? 'Arabic text visible' : 'Click to reveal Arabic text'}
        className={`mem-reveal-card mem-arabic-card ${showArabic ? '' : 'is-concealed'}`}
        onClick={() => !showArabic && setShowArabic(true)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !showArabic) {
            e.preventDefault()
            setShowArabic(true)
          }
        }}
      >
        <span className="mem-field-label">Arabic</span>
        <p className="mem-arabic-text arabic" dir="rtl" lang="ar">
          {item.arabic}
        </p>
        {!showArabic && <span className="mem-conceal-overlay">Click to Reveal Arabic</span>}
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label={showTranslit ? 'Transliteration visible' : 'Click to reveal transliteration'}
        className={`mem-reveal-card ${showTranslit ? '' : 'is-concealed'}`}
        onClick={() => !showTranslit && setShowTranslit(true)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !showTranslit) {
            e.preventDefault()
            setShowTranslit(true)
          }
        }}
      >
        <span className="mem-field-label">Transliteration</span>
        <p className="mem-translit-text">{item.transliteration}</p>
        {!showTranslit && <span className="mem-conceal-overlay">Click to Reveal Transliteration</span>}
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label={showTranslation ? 'Translation visible' : 'Click to reveal translation'}
        className={`mem-reveal-card ${showTranslation ? '' : 'is-concealed'}`}
        onClick={() => !showTranslation && setShowTranslation(true)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !showTranslation) {
            e.preventDefault()
            setShowTranslation(true)
          }
        }}
      >
        <span className="mem-field-label">English Translation</span>
        <p className="mem-translation-text">{item.translation}</p>
        {!showTranslation && <span className="mem-conceal-overlay">Click to Reveal Translation</span>}
      </div>

      <div className="mem-footer-action">
        <button
          type="button"
          className="mem-btn mem-btn-primary"
          onClick={handleMarkDone}
        >
          {completed ? '✓ Practice Logged' : 'I Practiced This — Continue to Rating'}
        </button>
      </div>
    </div>
  )
}
