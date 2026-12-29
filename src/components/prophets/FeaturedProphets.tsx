import { Link } from 'react-router-dom'
import { formatProphetHeading, formatProphetShortName } from '@/lib/prophets'
import type { Prophet } from '@/types/prophet'
import { ArrowRightIcon, StarIcon } from './ProphetIcons'

export interface FeaturedProphetsProps {
  prophets: Prophet[]
  showViewAll?: boolean
}

export function FeaturedProphets({ prophets, showViewAll = true }: FeaturedProphetsProps) {
  if (prophets.length === 0) return null
  const [primary, ...secondary] = prophets

  return (
    <section aria-labelledby="featured-prophets-heading" className="space-y-6">
      <div className="qb-section-head">
        <div>
          <p className="label inline-flex items-center gap-1.5" style={{ color: 'var(--gold-text)' }}>
            <StarIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold)' }} />
            Most Read Stories
          </p>
          <h2 id="featured-prophets-heading" className="qb-section-title mt-1">
            Featured Prophet <em>Stories</em>
          </h2>
        </div>

        {showViewAll && (
          <Link to="/prophets/featured" className="topbar-secondary-link">
            <span>View all {prophets.length} featured</span>
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Primary Featured Hero Card — Deep Forest Emerald Manuscript Panel */}
      <Link to={`/prophets/${primary.slug}`} className="qb-featured-hero">
        <svg className="qb-featured-ornament" viewBox="0 0 180 180" aria-hidden="true">
          <circle cx="90" cy="90" r="78" />
          <rect x="36" y="36" width="108" height="108" rx="4" transform="rotate(45 90 90)" />
          <rect x="48" y="48" width="84" height="84" rx="4" />
        </svg>

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="qb-badge qb-badge-featured-dark">
                <StarIcon className="w-3 h-3" style={{ color: 'var(--gold)' }} />
                Featured Story #{primary.featuredOrder ?? 1}
              </span>
              {primary.quranMentions !== undefined && (
                <span className="qb-badge qb-badge-featured-dark">
                  {primary.quranMentions}× in Qur’an
                </span>
              )}
            </div>

            <h3 className="mt-3.5 font-serif text-4xl md:text-5xl font-normal tracking-tight text-white">
              {formatProphetHeading(primary)}
            </h3>
            <p className="mt-2 font-serif text-xl italic" style={{ color: '#f3dfb0' }}>
              “{primary.featuredTagline || primary.summary}”
            </p>
            <p className="mt-2.5 text-sm md:text-[15px] leading-relaxed text-[#e8e3d6]">
              {primary.summary}
            </p>
            <span className="qb-featured-cta-btn">
              <span>Read Full Life History</span>
              <ArrowRightIcon className="w-4 h-4 transition-transform" />
            </span>
          </div>

          <div className="shrink-0 text-left md:text-right">
            <p
              lang="ar"
              dir="rtl"
              className="font-arabic text-5xl md:text-6xl leading-tight"
              style={{ color: '#f3dfb0' }}
            >
              {primary.arabic}
            </p>
            {primary.honorific && (
              <p lang="ar" dir="rtl" className="mt-1 font-arabic text-lg text-[#d8e0d6]">
                {primary.honorific}
              </p>
            )}
          </div>
        </div>
      </Link>

      {/* Remaining 5 in Responsive 3-Column Manuscript Grid */}
      {secondary.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {secondary.map((prophet) => (
            <Link key={prophet.slug} to={`/prophets/${prophet.slug}`} className="qb-card p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="qb-badge qb-badge-featured">
                      <StarIcon className="w-3 h-3" style={{ color: 'var(--gold)' }} />
                      Featured
                    </span>
                    <h3
                      className="mt-2.5 font-serif text-[26px] font-medium leading-tight tracking-tight"
                      style={{ color: 'var(--ink)' }}
                    >
                      {formatProphetShortName(prophet)}
                    </h3>
                  </div>
                  <p
                    lang="ar"
                    dir="rtl"
                    className="shrink-0 font-arabic text-2xl md:text-3xl"
                    style={{ color: 'var(--green)' }}
                  >
                    {prophet.arabic}
                  </p>
                </div>
                <p className="mt-2.5 text-sm italic font-serif text-[17px]" style={{ color: 'var(--gold-text)' }}>
                  “{prophet.featuredTagline || prophet.summary}”
                </p>
              </div>
              <div className="qb-card-cta">
                <span>Read Story</span>
                <ArrowRightIcon className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

export default FeaturedProphets
