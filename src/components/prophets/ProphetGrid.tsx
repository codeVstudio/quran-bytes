import type { Prophet } from '@/types/prophet'
import { ProphetCard } from './ProphetCard'

export interface ProphetGridProps {
  prophets: Prophet[]
  size?: 'sm' | 'md' | 'lg'
  emptyMessage?: string
  onClearFilters?: () => void
}

export function ProphetGrid({
  prophets,
  size = 'md',
  emptyMessage = 'No prophets match your current search or filter.',
  onClearFilters,
}: ProphetGridProps) {
  if (prophets.length === 0) {
    return (
      <div className="qb-empty-state">
        <p className="font-serif text-2xl" style={{ color: 'var(--ink)' }}>
          {emptyMessage}
        </p>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--muted)' }}>
          Try a different name, Arabic term, category, or era.
        </p>
        {onClearFilters && (
          <button type="button" onClick={onClearFilters} className="qb-solid-btn mt-5">
            Reset search &amp; filters
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {prophets.map((prophet) => (
        <ProphetCard key={prophet.slug} prophet={prophet} size={size} />
      ))}
    </div>
  )
}

export default ProphetGrid
