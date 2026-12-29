import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { getMemorizableById, getMemorizableItems } from './memorizationData'
import {
  formatShortDate,
  getItemProgress,
  getReviewStatus,
  loadMemorizationStore,
  recordMethodCompleted,
  recordReviewRating,
  toggleInRevision,
  toggleMemorized,
} from './memorizationStorage'
import { HideRevealMethod } from './components/HideRevealMethod'
import { WordOrderMethod } from './components/WordOrderMethod'
import { StepChunkMethod } from './components/StepChunkMethod'
import { FirstLetterMethod } from './components/FirstLetterMethod'
import { MeaningMatchMethod } from './components/MeaningMatchMethod'
import { QuranAyahAudioBar } from './components/QuranAyahAudioBar'
import { getQuranAudioTracksForItem } from './quranAudioHelper'
import type { MemorizationMethod, MemorizationStore, MemorizeKind, ReviewRating } from './types'
import './memorize.css'

const METHODS: Array<{ id: MemorizationMethod; label: string }> = [
  { id: 'hide-reveal', label: 'A. Hide & Reveal' },
  { id: 'word-order', label: 'B. Word Order' },
  { id: 'step-chunk', label: 'C. Step Mode' },
  { id: 'first-letter', label: 'D. First Letter Cue' },
  { id: 'meaning-match', label: 'E. Meaning Match' },
]

export function MemorizationPracticeView() {
  const { kind: rawKind, id = '' } = useParams<{ kind: string; id: string }>()
  const kind: MemorizeKind = rawKind === 'zikr' ? 'zikr' : 'dua'

  const item = useMemo(() => getMemorizableById(kind, id), [kind, id])
  const pool = useMemo(() => getMemorizableItems(kind), [kind])
  const audioTracks = useMemo(() => (item ? getQuranAudioTracksForItem(item) : []), [item])

  const [store, setStore] = useState<MemorizationStore>(() => loadMemorizationStore())
  const [activeMethod, setActiveMethod] = useState<MemorizationMethod>('hide-reveal')
  const [ratingSavedMsg, setRatingSavedMsg] = useState<string | null>(null)
  const [showRatingPrompt, setShowRatingPrompt] = useState(false)

  useEffect(() => {
    setStore(loadMemorizationStore())
    setActiveMethod('hide-reveal')
    setRatingSavedMsg(null)
    setShowRatingPrompt(false)
  }, [kind, id])

  if (!item) {
    return (
      <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
        <div className="mem-empty-state" style={{ marginTop: 40 }}>
          <p>Entry not found.</p>
          <Link to={kind === 'dua' ? '/memorize/duas' : '/memorize/zikr'} className="mem-btn mem-btn-primary">
            Back to {kind === 'dua' ? 'Learn Duas' : 'Learn Zikr'}
          </Link>
        </div>
      </SubpageLayout>
    )
  }

  const progress = getItemProgress(store, kind, item.id)
  const status = getReviewStatus(progress)
  const sectionLabel = kind === 'dua' ? 'Learn Duas' : 'Learn Zikr'
  const sectionPath = kind === 'dua' ? '/memorize/duas' : '/memorize/zikr'

  const handleMethodComplete = (method: MemorizationMethod) => {
    setStore(recordMethodCompleted(kind, item.id, method))
    setShowRatingPrompt(true)
    setRatingSavedMsg(null)
  }

  const handleRate = (rating: ReviewRating) => {
    const updated = recordReviewRating(kind, item.id, rating)
    setStore(updated)
    const p = getItemProgress(updated, kind, item.id)
    const label =
      rating === 'again'
        ? 'Scheduled right away for extra practice.'
        : `Scheduled next review for ${formatShortDate(p?.nextReviewAt)} (${p?.intervalDays} day${p?.intervalDays === 1 ? '' : 's'}).`
    setRatingSavedMsg(`Saved rating "${rating.toUpperCase()}". ${label}`)
  }

  const handleToggleMemorized = () => {
    setStore(toggleMemorized(kind, item.id))
  }

  const handleToggleRevision = () => {
    setStore(toggleInRevision(kind, item.id))
  }

  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      {/* Breadcrumb */}
      <div className="subpage-topbar">
        <nav className="mem-breadcrumb" aria-label="Breadcrumb">
          <Link to="/get-started">Explore</Link>
          <span aria-hidden="true">/</span>
          <Link to="/memorize">Memorization</Link>
          <span aria-hidden="true">/</span>
          <Link to={sectionPath}>{sectionLabel}</Link>
          <span aria-hidden="true">/</span>
          <span>{item.title}</span>
        </nav>
      </div>

      {/* Header & Source Metadata */}
      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">{item.category}</p>
          <h1 className="subpage-title">{item.title}</h1>
          <div className="mem-meta-bar">
            <span className="ayah-ref-pill">{item.source}</span>
            {item.surahName && item.ayahNumber && (
              <span className="mem-badge mem-badge-default">
                Surah {item.surahName} · Ayah {item.ayahNumber}
                {item.juzNumber ? ` · Juz ${item.juzNumber}` : ''}
              </span>
            )}
            {item.authenticity && (
              <span className="mem-badge mem-badge-scheduled">{item.authenticity}</span>
            )}
            {item.recommendedCount && (
              <span className="mem-badge mem-badge-learning">
                Recommended: {item.recommendedCount}×
              </span>
            )}
            <span className={`mem-badge ${progress?.memorized ? 'mem-badge-memorized' : status === 'due' ? 'mem-badge-due' : 'mem-badge-default'}`}>
              {progress?.memorized ? 'Memorized' : status === 'due' ? 'Due for Review' : status === 'learning' ? 'Learning' : status === 'scheduled' ? 'Scheduled' : 'Not Started'}
            </span>
          </div>
          {item.sourceUrl && (
            <p style={{ marginTop: 8, fontSize: 13 }}>
              Primary source:{' '}
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--green)' }}>
                {item.sourceUrl} ↗
              </a>
            </p>
          )}
          {item.note && (
            <p className="mem-hint" style={{ marginTop: 8 }}>
              <strong>Context / Note:</strong> {item.note}
            </p>
          )}
        </div>
      </header>

      {/* Progress & Quick Actions */}
      {audioTracks.length > 0 && (
        <QuranAyahAudioBar tracks={audioTracks} label={item.title} />
      )}

      <div className="mem-controls-row" style={{ marginBottom: 12 }}>
        <button
          type="button"
          className={`mem-btn ${progress?.memorized ? 'mem-btn-primary' : ''}`}
          onClick={handleToggleMemorized}
        >
          {progress?.memorized ? '✓ Memorized' : 'Mark as Memorized'}
        </button>
        <button
          type="button"
          className={`mem-btn ${progress?.inRevision ? 'mem-btn-accent' : ''}`}
          onClick={handleToggleRevision}
        >
          {progress?.inRevision ? 'Remove from Revision' : 'Add to Revision'}
        </button>
        <span className="source-label">
          Last reviewed: {formatShortDate(progress?.lastReviewedAt)} · Next: {formatShortDate(progress?.nextReviewAt)}
        </span>
      </div>

      {/* Method Selector */}
      <div className="mem-method-tabs" role="tablist" aria-label="Memorization methods">
        {METHODS.map((m) => {
          const done = progress?.methodsCompleted.includes(m.id)
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={activeMethod === m.id}
              className={`mem-tab ${activeMethod === m.id ? 'is-active' : ''}`}
              onClick={() => setActiveMethod(m.id)}
            >
              {done ? '✓ ' : ''}
              {m.label}
            </button>
          )
        })}
      </div>

      {/* Active Interactive Learning Activity */}
      <section className="mem-activity-card" aria-label="Active memorization exercise">
        {activeMethod === 'hide-reveal' && (
          <HideRevealMethod item={item} onComplete={() => handleMethodComplete('hide-reveal')} />
        )}
        {activeMethod === 'word-order' && (
          <WordOrderMethod item={item} onComplete={() => handleMethodComplete('word-order')} />
        )}
        {activeMethod === 'step-chunk' && (
          <StepChunkMethod item={item} onComplete={() => handleMethodComplete('step-chunk')} />
        )}
        {activeMethod === 'first-letter' && (
          <FirstLetterMethod item={item} onComplete={() => handleMethodComplete('first-letter')} />
        )}
        {activeMethod === 'meaning-match' && (
          <MeaningMatchMethod
            item={item}
            pool={pool}
            onComplete={() => handleMethodComplete('meaning-match')}
          />
        )}
      </section>

      {/* Post-Practice Review Rating (Spaced Repetition) */}
      <section className="mem-rating-box" aria-label="Review rating">
        <span className="mem-field-label">
          {showRatingPrompt ? 'Practice Complete — Rate Your Recall' : 'Spaced-Repetition Self-Rating'}
        </span>
        <p className="mem-hint">
          How well did you remember this {kind === 'dua' ? 'Dua' : 'Zikr'}? Your rating schedules the next review automatically.
        </p>
        <div className="mem-rating-buttons">
          <button type="button" className="mem-rate-btn is-again" onClick={() => handleRate('again')}>
            <span>Again</span>
            <small>I could not remember it (due now)</small>
          </button>
          <button type="button" className="mem-rate-btn is-good" onClick={() => handleRate('good')}>
            <span>Good</span>
            <small>Remembered with some effort</small>
          </button>
          <button type="button" className="mem-rate-btn is-easy" onClick={() => handleRate('easy')}>
            <span>Easy</span>
            <small>Remembered confidently</small>
          </button>
        </div>
        {ratingSavedMsg && (
          <div className="mem-feedback is-success" style={{ marginTop: 12 }} role="status">
            {ratingSavedMsg}
          </div>
        )}
      </section>
    </SubpageLayout>
  )
}

export default MemorizationPracticeView
