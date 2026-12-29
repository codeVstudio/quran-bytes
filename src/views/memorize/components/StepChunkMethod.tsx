import { useMemo, useState } from 'react'
import { buildArabicChunks } from '../memorizationText'
import type { MemorizableItem } from '../types'

interface StepChunkMethodProps {
  item: MemorizableItem
  onComplete: () => void
}

export function StepChunkMethod({ item, onComplete }: StepChunkMethodProps) {
  const chunks = useMemo(() => buildArabicChunks(item.arabic, 3), [item.arabic])
  const [step, setStep] = useState(1)
  const [completed, setCompleted] = useState(false)

  const total = Math.max(1, chunks.length)
  const progressPct = Math.round((step / total) * 100)

  const handleNext = () => {
    if (step < total) {
      setStep((s) => s + 1)
    } else if (!completed) {
      setCompleted(true)
      onComplete()
    }
  }

  const handlePrev = () => {
    setStep((s) => Math.max(1, s - 1))
  }

  const handleRepeat = () => {
    setStep(1)
  }

  return (
    <div className="mem-method-panel">
      <div className="mem-step-header">
        <span className="mem-progress-pill">
          Chunk {step} / {total}
        </span>
        <div className="mem-progress-bar" aria-hidden="true">
          <div className="mem-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="mem-chunks-stage" dir="rtl" lang="ar">
        {chunks.slice(0, step).map((chunk, idx) => (
          <span
            key={idx}
            className={`mem-chunk-pill arabic ${idx === step - 1 ? 'is-latest' : ''}`}
          >
            {chunk}
          </span>
        ))}
      </div>

      <div className="mem-controls-row">
        <button type="button" className="mem-btn" onClick={handlePrev} disabled={step <= 1}>
          ← Previous
        </button>
        <button type="button" className="mem-btn mem-btn-primary" onClick={handleNext}>
          {step < total ? 'Next Chunk →' : completed ? '✓ Completed' : 'Finish Practice ✓'}
        </button>
        <button type="button" className="mem-btn" onClick={handleRepeat}>
          Repeat from Start
        </button>
      </div>

      <p className="mem-hint">
        Read each revealed phrase aloud together with the previous ones to build smooth recall.
      </p>
    </div>
  )
}
