import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface IslamicCategoryCardProps {
  ornament?: ReactNode
  title: string
  description: string
  countLabel: string
  to?: string
  onClick?: () => void
}

export function IslamicCategoryCard({
  ornament,
  title,
  description,
  countLabel,
  to,
  onClick,
}: IslamicCategoryCardProps) {
  const inner = (
    <>
      {ornament && (
        <span className="islamic-card-ornament" aria-hidden="true">
          {ornament}
        </span>
      )}
      <div className="islamic-cat-body">
        <div className="islamic-cat-copy">
          <h2 className="islamic-cat-title">{title}</h2>
          <p className="islamic-cat-desc">{description}</p>
        </div>
      </div>
      <div className="islamic-cat-footer">
        <span>{countLabel}</span>
        <span className="islamic-cat-arrow" aria-hidden="true">
          →
        </span>
      </div>
    </>
  )

  return (
    <li>
      {to ? (
        <Link to={to} className="islamic-cat-card">
          {inner}
        </Link>
      ) : (
        <button type="button" className="islamic-cat-card" onClick={onClick}>
          {inner}
        </button>
      )}
    </li>
  )
}
