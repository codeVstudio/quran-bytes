import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/utils/classNames'

export interface ThemedSelectOption {
  value: string
  label: string
  tooltip?: string
}

export interface ThemedSelectProps {
  id: string
  value: string
  options: ThemedSelectOption[]
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onChange: (value: string) => void
  ariaLabel?: string
  direction?: 'down' | 'up'
}

export function ThemedSelect({
  id,
  value,
  options,
  isOpen,
  onOpenChange,
  onChange,
  ariaLabel,
  direction = 'down',
}: ThemedSelectProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const selected = options.find((opt) => opt.value === value) ?? options[0]
  const [hoverTip, setHoverTip] = useState<{
    text: string
    x: number
    y: number
    placeLeft: boolean
  } | null>(null)

  const showTip = useCallback((el: HTMLElement, text?: string) => {
    if (!text) {
      setHoverTip(null)
      return
    }
    const rect = el.getBoundingClientRect()
    const placeLeft = rect.left > 180
    setHoverTip({
      text,
      x: placeLeft ? rect.left : rect.left + rect.width / 2,
      y: placeLeft ? rect.top + rect.height / 2 : rect.top,
      placeLeft,
    })
  }, [])

  const hideTip = useCallback(() => setHoverTip(null), [])

  useEffect(() => {
    if (!isOpen || !listRef.current) return
    const activeEl = listRef.current.querySelector<HTMLElement>('[aria-selected="true"]')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) setHoverTip(null)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onOpenChange(false)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [isOpen, onOpenChange])

  return (
    <div className={cn('mushaf-tsel', isOpen && 'is-open', direction === 'up' && 'is-up')}>
      <button
        id={id}
        type="button"
        className="mushaf-tsel-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        data-mushaf-tip={selected?.tooltip}
        onClick={() => {
          hideTip()
          onOpenChange(!isOpen)
        }}
        onPointerEnter={(e) => {
          if (!isOpen) showTip(e.currentTarget, selected?.tooltip)
        }}
        onPointerLeave={hideTip}
      >
        <span className="mushaf-tsel-value">{selected?.label ?? ''}</span>
        <span className="mushaf-tsel-chevron" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6l4 4 4-4" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <div
          ref={listRef}
          className="mushaf-tsel-menu"
          role="listbox"
          aria-labelledby={id}
          onPointerLeave={hideTip}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-mushaf-tip={opt.tooltip}
                className={cn('mushaf-tsel-option', isSelected && 'is-selected')}
                onPointerEnter={(e) => showTip(e.currentTarget, opt.tooltip)}
                onPointerLeave={hideTip}
                onFocus={(e) => showTip(e.currentTarget, opt.tooltip)}
                onBlur={hideTip}
                onClick={() => {
                  hideTip()
                  onChange(opt.value)
                  onOpenChange(false)
                }}
              >
                <span className="mushaf-tsel-option-label">{opt.label}</span>
                {isSelected && (
                  <span className="mushaf-tsel-check" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {hoverTip && (
        <div
          className="mushaf-hover-tooltip"
          style={{
            left: hoverTip.x,
            top: hoverTip.y,
            zIndex: 80,
            transform: hoverTip.placeLeft
              ? 'translate(calc(-100% - 8px), -50%)'
              : 'translate(-50%, calc(-100% - 8px))',
          }}
          role="tooltip"
        >
          {hoverTip.text}
        </div>
      )}
    </div>
  )
}

export default ThemedSelect
