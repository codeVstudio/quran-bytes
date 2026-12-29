import { Link } from 'react-router-dom'
import { CATEGORY_INFO, CATEGORY_ORDER, getCategoryCounts } from '@/lib/prophets'
import type { ProphetCategory } from '@/types/prophet'
import { cn } from '@/utils/classNames'
import { ArrowRightIcon } from './ProphetIcons'

export interface CategoryTabsProps {
  activeCategory: ProphetCategory | 'all'
  onSelect: (category: ProphetCategory) => void
}

export function CategoryTabs({ activeCategory, onSelect }: CategoryTabsProps) {
  const counts = getCategoryCounts()

  return (
    <div className="qb-tabs-bar">
      <div role="tablist" aria-label="Prophet categories" className="qb-tabs-scroll">
        {CATEGORY_ORDER.map((category) => {
          const info = CATEGORY_INFO[category]
          const count = counts[category]
          const active = activeCategory === category
          return (
            <button
              key={category}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onSelect(category)}
              className={cn('qb-tab', active && 'is-active')}
            >
              <span>{info.label}</span>
              <span className="qb-tab-count">{count}</span>
            </button>
          )
        })}
      </div>

      {activeCategory !== 'all' && (
        <Link
          to={`/prophets/category/${activeCategory}`}
          className="topbar-secondary-link mb-2"
        >
          <span>Open {CATEGORY_INFO[activeCategory].label} page</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  )
}

export default CategoryTabs
