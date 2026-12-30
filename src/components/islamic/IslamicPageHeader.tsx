import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface IslamicPageHeaderProps {
  kicker: string
  title: ReactNode
  subtitle: string
  backLabel?: string
  backTo?: string
  onBack?: () => void
  rightAction?: ReactNode
}

export function IslamicPageHeader({
  kicker,
  title,
  subtitle,
  backLabel = 'Back to Explore',
  backTo = '/get-started',
  onBack,
  rightAction,
}: IslamicPageHeaderProps) {
  return (
    <>
      <div className="islamic-topbar">
        {onBack ? (
          <button type="button" className="islamic-back-pill" onClick={onBack}>
            <span aria-hidden="true">←</span>
            <span>{backLabel}</span>
          </button>
        ) : (
          <Link to={backTo} className="islamic-back-pill">
            <span aria-hidden="true">←</span>
            <span>{backLabel}</span>
          </Link>
        )}
        {rightAction}
      </div>

      <header className="islamic-header">
        <p className="islamic-kicker">{kicker}</p>
        <h1 className="islamic-title">{title}</h1>
        <svg
          className="islamic-flourish"
          viewBox="0 0 220 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 7c34-6 66 5 104 1s70-6 112 0"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
        <p className="islamic-subtitle">{subtitle}</p>
      </header>
    </>
  )
}
