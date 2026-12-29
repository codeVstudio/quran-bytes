import { useMemo, useState } from 'react'
import { shuffleArray, splitArabicWords } from '../memorizationText'
import type { MemorizableItem } from '../types'

interface WordOrderMethodProps {
  item: MemorizableItem
  onComplete: (score: number) => void
}

interface WordTile {
  uid: number
  word: string
}

export function WordOrderMethod({ item, onComplete }: WordOrderMethodProps) {
  const originalWords = useMemo(() => splitArabicWords(item.arabic), [item.arabic])
  const [shuffleSeed, setShuffleSeed] = useState(1)
  const [selected, setSelected] = useState<WordTile[]>([])
  const [checked, setChecked] = useState(false)
  const [hintsUsed, setHintsUsed] = useState(0)

  const tiles: WordTile[] = useMemo(
    () =>
      shuffleArray(
        originalWords.map((word, uid) => ({ uid, word })),
        item.id.length * 131 + shuffleSeed * 97,
      ),
    [originalWords, item.id, shuffleSeed],
  )

  const selectedIds = useMemo(() => new Set(selected.map((t) => t.uid)), [selected])
  const remainingTiles = tiles.filter((t) => !selectedIds.has(t.uid))

  const correctCount = selected.reduce(
    (acc, tile, idx) => (tile.word === originalWords[idx] ? acc + 1 : acc),
    0,
  )
  const isAllPlaced = selected.length === originalWords.length
  const scorePct = originalWords.length
    ? Math.round((correctCount / originalWords.length) * 100)
    : 0
  const isPerfect = isAllPlaced && correctCount === originalWords.length

  const handleAddTile = (tile: WordTile) => {
    if (selectedIds.has(tile.uid)) return
    setChecked(false)
    setSelected((prev) => [...prev, tile])
  }

  const handleRemoveTile = (uid: number) => {
    setChecked(false)
    setSelected((prev) => prev.filter((t) => t.uid !== uid))
  }

  const handleReset = () => {
    setSelected([])
    setChecked(false)
    setHintsUsed(0)
  }

  const handleShuffle = () => {
    setSelected([])
    setChecked(false)
    setShuffleSeed((s) => s + 1)
  }

  const handleHint = () => {
    const nextIdx = selected.length
    if (nextIdx >= originalWords.length) return
    const targetWord = originalWords[nextIdx]
    const matchTile = remainingTiles.find((t) => t.word === targetWord)
    if (matchTile) {
      setChecked(false)
      setHintsUsed((h) => h + 1)
      setSelected((prev) => [...prev, matchTile])
    }
  }

  const handleCheck = () => {
    setChecked(true)
    if (isAllPlaced && correctCount === originalWords.length) {
      onComplete(Math.max(50, 100 - hintsUsed * 5))
    } else if (isAllPlaced) {
      onComplete(scorePct)
    }
  }

  return (
    <div className="mem-method-panel">
      <p className="mem-hint">
        Tap the Arabic word tiles in the correct order (right to left). Tap a placed word to move it back.
      </p>

      <div className="mem-controls-row">
        <button type="button" className="mem-btn mem-btn-primary" onClick={handleCheck} disabled={selected.length === 0}>
          Check Answer
        </button>
        <button type="button" className="mem-btn" onClick={handleHint} disabled={remainingTiles.length === 0}>
          Hint ({hintsUsed})
        </button>
        <button type="button" className="mem-btn" onClick={handleShuffle}>
          Shuffle
        </button>
        <button type="button" className="mem-btn" onClick={handleReset} disabled={selected.length === 0}>
          Reset
        </button>
        <span className="mem-progress-pill">
          {selected.length} / {originalWords.length} words
        </span>
      </div>

      <div className="mem-order-tray" dir="rtl" lang="ar" aria-label="Your arranged Arabic sentence">
        {selected.length === 0 ? (
          <span className="mem-tray-placeholder" dir="ltr">
            Tap words below to build the sentence here…
          </span>
        ) : (
          selected.map((tile, idx) => {
            const tileStatus = checked
              ? tile.word === originalWords[idx]
                ? 'is-correct'
                : 'is-wrong'
              : ''
            return (
              <button
                key={tile.uid}
                type="button"
                className={`mem-word-tile is-placed arabic ${tileStatus}`}
                onClick={() => handleRemoveTile(tile.uid)}
              >
                {tile.word}
              </button>
            )
          })
        )}
      </div>

      <div className="mem-word-pool" dir="rtl" lang="ar" aria-label="Shuffled Arabic word tiles">
        {remainingTiles.map((tile) => (
          <button
            key={tile.uid}
            type="button"
            className="mem-word-tile arabic"
            onClick={() => handleAddTile(tile)}
          >
            {tile.word}
          </button>
        ))}
      </div>

      {checked && (
        <div className={`mem-feedback ${isPerfect ? 'is-success' : 'is-warn'}`} role="status">
          <strong>
            {isPerfect
              ? `Excellent! 100% correct${hintsUsed > 0 ? ` (${hintsUsed} hint${hintsUsed > 1 ? 's' : ''} used)` : ''}.`
              : `Score: ${scorePct}% (${correctCount} / ${originalWords.length} words in the right position).`}
          </strong>
          {!isPerfect && (
            <p className="mem-hint" style={{ marginTop: 6 }}>
              Green words are in the right spot; red words need moving. Tap red words to reposition them.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
