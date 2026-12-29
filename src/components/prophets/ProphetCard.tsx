import { Link } from 'react-router-dom'
import { CATEGORY_INFO, ERA_INFO, formatProphetShortName } from '@/lib/prophets'
import type { Prophet } from '@/types/prophet'
import { ArrowRightIcon } from './ProphetIcons'

export interface ProphetCardProps {
  prophet: Prophet
  size?: 'sm' | 'md' | 'lg'
}

export function ProphetCard({ prophet, size = 'md' }: ProphetCardProps) {
  const categoryMeta = CATEGORY_INFO[prophet.category]
  const eraMeta = ERA_INFO[prophet.era]
  const displayName = formatProphetShortName(prophet)

  const paddingClass = size === 'sm' ? 'p-4' : size === 'lg' ? 'p-6 md:p-7' : 'p-6'
  const titleClass =
    size === 'sm'
      ? 'text-[19px]'
      : size === 'lg'
        ? 'text-[27px] md:text-[31px]'
        : 'text-[23px] md:text-[26px]'
  const arabicClass =
    size === 'sm'
      ? 'text-xl'
      : size === 'lg'
        ? 'text-3xl md:text-4xl'
        : 'text-2xl md:text-3xl'

  return (
    <Link to={`/prophets/${prophet.slug}`} className={`qb-card ${paddingClass}`}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={categoryMeta.badgeClass}>{categoryMeta.label}</span>
            <span className="qb-badge qb-badge-era">{eraMeta.shortLabel}</span>
          </div>
          {prophet.quranMentions !== undefined && prophet.category === 'quran' && (
            <span className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
              {prophet.quranMentions}× in Qur’an
            </span>
          )}
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className={`font-serif font-medium leading-tight tracking-tight ${titleClass}`}
              style={{ color: 'var(--ink)' }}
            >
              {displayName}
            </h3>
            {prophet.note && (
              <p className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--gold-text)' }}>
                {prophet.note}
              </p>
            )}
          </div>
          <p
            lang="ar"
            dir="rtl"
            className={`shrink-0 font-arabic leading-tight ${arabicClass}`}
            style={{ color: 'var(--green)' }}
          >
            {prophet.arabic}
          </p>
        </div>

        <p
          className={`mt-3 leading-relaxed ${size === 'sm' ? 'text-xs line-clamp-2' : 'text-[13.5px] line-clamp-3'}`}
          style={{ color: '#364034' }}
        >
          {prophet.summary}
        </p>
      </div>

      <div className="qb-card-cta">
        <span>{prophet.category === 'quran' ? 'Read Full Life History' : 'Read Story'}</span>
        <ArrowRightIcon className="w-4 h-4" />
      </div>
    </Link>
  )
}

export default ProphetCard
