import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { DisclaimerBox } from '@/components/prophets/DisclaimerBox'
import { ProphetCard } from '@/components/prophets/ProphetCard'
import { StarIcon } from '@/components/prophets/ProphetIcons'
import { getFeaturedProphets } from '@/lib/prophets'
import { usePageSeo } from '@/lib/seo'

export function ProphetsFeaturedPage() {
  const featured = useMemo(() => getFeaturedProphets(), [])

  usePageSeo(
    'Featured Prophet Stories | Quran Bytes',
    'Read the six most-read prophet stories from the Holy Qur’an: Ibrahim, Musa, Yusuf, Isa, Muhammad ﷺ, and Nuh.',
  )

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
          <Link to="/prophets/category/quran" className="topbar-secondary-link">
            25 Qur’an-Named ↗
          </Link>
        </div>

        <header className="max-w-3xl pb-6" style={{ borderBottom: '1px solid var(--line)' }}>
          <p className="label subpage-kicker inline-flex items-center gap-1.5">
            <StarIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold)' }} />
            Most Read Stories
          </p>
          <h1 className="subpage-title">
            Featured <em>Prophets</em> in Islam
          </h1>
          <p className="subpage-subtitle">
            Six foundational stories from the Holy Qur’an—rich with patience, trust, mercy, and
            timeless guidance for daily life.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((prophet) => (
            <ProphetCard key={prophet.slug} prophet={prophet} size="lg" />
          ))}
        </div>

        <DisclaimerBox />
      </div>
    </SubpageLayout>
  )
}

export default ProphetsFeaturedPage
