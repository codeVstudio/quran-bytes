import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { DisclaimerBox } from '@/components/prophets/DisclaimerBox'
import { ProphetGrid } from '@/components/prophets/ProphetGrid'
import { WarningBox } from '@/components/prophets/WarningBox'
import {
  CATEGORY_INFO,
  CATEGORY_ORDER,
  getProphetsByCategory,
  isProphetCategory,
} from '@/lib/prophets'
import { usePageSeo } from '@/lib/seo'
import { cn } from '@/utils/classNames'

export function ProphetsCategoryPage() {
  const { type } = useParams<{ type: string }>()
  const validCategory = isProphetCategory(type) ? type : undefined
  const info = validCategory ? CATEGORY_INFO[validCategory] : undefined

  const prophets = useMemo(
    () => (validCategory ? getProphetsByCategory(validCategory) : []),
    [validCategory],
  )

  usePageSeo(
    info
      ? `${info.title} (${prophets.length}) | Quran Bytes`
      : 'Category Not Found | Quran Bytes',
    info ? info.description : 'Browse prophets in Islam by category.',
  )

  if (!validCategory || !info) {
    return (
      <SubpageLayout>
        <div className="qb-empty-state my-16 max-w-2xl mx-auto">
          <h1 className="font-serif text-3xl" style={{ color: 'var(--ink)' }}>
            Category not found
          </h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Choose one of the four documented categories: Quran, Hadith, Debated, or Not Prophets.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {CATEGORY_ORDER.map((cat) => (
              <Link key={cat} to={`/prophets/category/${cat}`} className="pill-btn">
                {CATEGORY_INFO[cat].label}
              </Link>
            ))}
          </div>
        </div>
      </SubpageLayout>
    )
  }

  return (
    <SubpageLayout>
      <div className="qb-prophets-wrap">
        <div className="subpage-topbar mb-0">
          <Link
            to="/prophets"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-all hover:bg-white"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Prophets</span>
          </Link>
          <Link to="/prophets/featured" className="topbar-secondary-link">
            Featured Stories ↗
          </Link>
        </div>

        <header className="max-w-3xl pb-6" style={{ borderBottom: '1px solid var(--line)' }}>
          <span className={info.badgeClass}>
            {info.label} · {prophets.length} entries
          </span>
          <h1 className="subpage-title mt-3">{info.title}</h1>
          <p className="subpage-subtitle">{info.description}</p>
        </header>

        <div className="pill-toggle-group">
          {CATEGORY_ORDER.map((cat) => (
            <Link
              key={cat}
              to={`/prophets/category/${cat}`}
              className={cn('pill-btn', cat === validCategory && 'is-active')}
            >
              {CATEGORY_INFO[cat].label}
            </Link>
          ))}
        </div>

        {validCategory === 'quran' && (
          <div
            className="rounded-r-xl px-5 py-3.5 text-sm"
            style={{
              background: '#eff2e5',
              border: '1px solid #c6ccba',
              borderLeft: '3px solid var(--green)',
              color: 'var(--green)',
            }}
          >
            <strong>Full Life History Edition:</strong> Select any of the 25 Qur’an-named prophets
            below to read a structured, Wikipedia-style biography with an infobox, table of
            contents, chronological timeline, Qur’anic verses, and references.
          </div>
        )}

        {info.warningTitle && info.warningMessage && (
          <WarningBox title={info.warningTitle} message={info.warningMessage} />
        )}

        <ProphetGrid prophets={prophets} />

        <DisclaimerBox />
      </div>
    </SubpageLayout>
  )
}

export default ProphetsCategoryPage
