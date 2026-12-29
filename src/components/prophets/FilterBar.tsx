import { CATEGORY_INFO, CATEGORY_ORDER, ERA_INFO, ERA_ORDER } from '@/lib/prophets'
import type { ProphetCategory, ProphetEra } from '@/types/prophet'
import { cn } from '@/utils/classNames'

export interface FilterBarProps {
  selectedCategory: ProphetCategory | 'all'
  selectedEra: ProphetEra | 'all'
  onCategoryChange: (category: ProphetCategory | 'all') => void
  onEraChange: (era: ProphetEra | 'all') => void
  onReset: () => void
}

export function FilterBar({
  selectedCategory,
  selectedEra,
  onCategoryChange,
  onEraChange,
  onReset,
}: FilterBarProps) {
  const hasFilters = selectedCategory !== 'all' || selectedEra !== 'all'

  return (
    <section aria-label="Filter prophets by category and era" className="qb-filter-bar">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label mr-2" style={{ color: 'var(--gold-text)' }}>
              Category
            </span>
            <div className="pill-toggle-group">
              <button
                type="button"
                onClick={() => onCategoryChange('all')}
                className={cn('pill-btn', selectedCategory === 'all' && 'is-active')}
              >
                All
              </button>
              {CATEGORY_ORDER.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={cn('pill-btn', selectedCategory === cat && 'is-active')}
                >
                  {CATEGORY_INFO[cat].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="label mr-2" style={{ color: 'var(--gold-text)' }}>
              Era
            </span>
            <div className="pill-toggle-group">
              <button
                type="button"
                onClick={() => onEraChange('all')}
                className={cn('pill-btn', selectedEra === 'all' && 'is-active')}
              >
                All
              </button>
              {ERA_ORDER.map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => onEraChange(era)}
                  className={cn('pill-btn', selectedEra === era && 'is-active')}
                >
                  {ERA_INFO[era].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {hasFilters && (
          <button type="button" onClick={onReset} className="pill-btn self-start lg:self-center">
            Reset filters
          </button>
        )}
      </div>
    </section>
  )
}

export default FilterBar
