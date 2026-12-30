import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArchIcon,
  IslamicPageBackground,
  IslamicQuoteBanner,
} from '@/components/islamic'
import { CategoryTabs } from '@/components/prophets/CategoryTabs'
import { DisclaimerBox } from '@/components/prophets/DisclaimerBox'
import { ExploreHero } from '@/components/prophets/ExploreHero'
import { FeaturedProphets } from '@/components/prophets/FeaturedProphets'
import { FilterBar } from '@/components/prophets/FilterBar'
import { ProphetGrid } from '@/components/prophets/ProphetGrid'
import { QuickStats } from '@/components/prophets/QuickStats'
import { WarningBox } from '@/components/prophets/WarningBox'
import {
  CATEGORY_INFO,
  filterProphets,
  getAllProphets,
  getFeaturedProphets,
  isProphetCategory,
  isProphetEra,
} from '@/lib/prophets'
import { usePageSeo } from '@/lib/seo'
import type { ProphetCategory, ProphetEra } from '@/types/prophet'

export function ProphetsExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const rawCategory = searchParams.get('category') ?? undefined
  const rawEra = searchParams.get('era') ?? undefined
  const searchQuery = searchParams.get('q') ?? ''

  const selectedCategory: ProphetCategory | 'all' = isProphetCategory(rawCategory)
    ? rawCategory
    : 'all'
  const selectedEra: ProphetEra | 'all' = isProphetEra(rawEra) ? rawEra : 'all'

  usePageSeo(
    'Prophets in Islam — 25 Named in Quran & Others | Quran Bytes',
    'Complete guide to prophets in Islam: 25 named in the Quran, additional prophets from hadith and tafsir, with life history, Quran verses, and lessons.',
  )

  const allProphets = useMemo(() => getAllProphets(), [])
  const featuredProphets = useMemo(() => getFeaturedProphets(), [])

  const filteredProphets = useMemo(
    () =>
      filterProphets({
        category: selectedCategory,
        era: selectedEra,
        search: searchQuery,
      }),
    [selectedCategory, selectedEra, searchQuery],
  )

  const updateParams = (updates: {
    category?: ProphetCategory | 'all'
    era?: ProphetEra | 'all'
    q?: string
  }) => {
    const next = new URLSearchParams(searchParams)
    if (updates.category !== undefined) {
      if (updates.category === 'all') next.delete('category')
      else next.set('category', updates.category)
    }
    if (updates.era !== undefined) {
      if (updates.era === 'all') next.delete('era')
      else next.set('era', updates.era)
    }
    if (updates.q !== undefined) {
      if (!updates.q.trim()) next.delete('q')
      else next.set('q', updates.q)
    }
    setSearchParams(next, { replace: true })
  }

  const handleReset = () => {
    setSearchParams({}, { replace: true })
  }

  const showWarning =
    selectedCategory !== 'all' &&
    selectedCategory !== 'quran' &&
    CATEGORY_INFO[selectedCategory].warningTitle &&
    CATEGORY_INFO[selectedCategory].warningMessage

  const isDefaultView =
    selectedCategory === 'all' && selectedEra === 'all' && !searchQuery.trim()

  return (
    <IslamicPageBackground>
      <div className="qb-prophets-wrap">
        <ExploreHero
          searchQuery={searchQuery}
          onSearchChange={(q) => updateParams({ q })}
          totalCount={allProphets.length}
          visibleCount={filteredProphets.length}
        />

        <QuickStats />

        {isDefaultView && <FeaturedProphets prophets={featuredProphets} />}

        <FilterBar
          selectedCategory={selectedCategory}
          selectedEra={selectedEra}
          onCategoryChange={(category) => updateParams({ category })}
          onEraChange={(era) => updateParams({ era })}
          onReset={handleReset}
        />

        <section aria-label="Prophets in Islam directory" className="space-y-6">
          <div className="qb-section-head">
            <div>
              <p className="label" style={{ color: 'var(--gold-text)' }}>
                Categorised Directory
              </p>
              <h2 className="qb-section-title mt-1">
                {selectedCategory === 'all' ? (
                  <>
                    Prophets in <em>Islam</em>
                  </>
                ) : (
                  CATEGORY_INFO[selectedCategory].title
                )}
              </h2>
              <p className="qb-section-desc">
                {selectedCategory === 'all'
                  ? 'Clearly organized by Qur’an-named (25), Hadith/Tafsir, debated figures, and non-prophet clarifications.'
                  : CATEGORY_INFO[selectedCategory].description}
              </p>
            </div>
            <span className="qb-badge qb-badge-era">{filteredProphets.length} shown</span>
          </div>

          <CategoryTabs
            activeCategory={selectedCategory}
            onSelect={(cat) => updateParams({ category: cat })}
          />

          {showWarning && (
            <WarningBox
              title={CATEGORY_INFO[selectedCategory].warningTitle!}
              message={CATEGORY_INFO[selectedCategory].warningMessage!}
            />
          )}

          <ProphetGrid prophets={filteredProphets} onClearFilters={handleReset} />
        </section>

        <DisclaimerBox />
      </div>
      <IslamicQuoteBanner
        icon={<ArchIcon />}
        quote="And We have already sent messengers before you; among them are those whose stories We have related to you."
        reference="Qur’an 40:78"
      />
    </IslamicPageBackground>
  )
}

export default ProphetsExplorePage
