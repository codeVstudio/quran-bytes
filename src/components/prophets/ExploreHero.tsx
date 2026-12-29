import { SearchBar } from './SearchBar'

export interface ExploreHeroProps {
  searchQuery: string
  onSearchChange: (next: string) => void
  totalCount: number
  visibleCount: number
}

export function ExploreHero({
  searchQuery,
  onSearchChange,
  totalCount,
  visibleCount,
}: ExploreHeroProps) {
  return (
    <header className="qb-prophets-hero">
      <svg className="qb-prophets-hero-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M11 43V22c0-7.5 6.2-11.5 13-17 6.8 5.5 13 9.5 13 17v21Z" />
        <path d="M16.5 43V23.5c0-4.8 3.6-7.8 7.5-11 3.9 3.2 7.5 6.2 7.5 11V43" />
        <path d="M24 5v7.5M14 27h20" />
        <path d="m24 1 2 2-2 2-2-2Z" />
      </svg>

      <div className="max-w-3xl">
        <p className="label subpage-kicker">Prophets in Islam · Guidance &amp; Legacy</p>
        <h1 className="subpage-title">
          Explore the Prophets of <em>Islam</em>
        </h1>
        <p className="subpage-subtitle">
          Their lives, missions, and lessons from the Holy Qur’an, authentic Hadith, and classical
          Tafsir—presented in a calmer space for reflection.
        </p>

        <SearchBar value={searchQuery} onChange={onSearchChange} />

        <p className="mt-3 text-xs font-medium" style={{ color: 'var(--muted)' }}>
          Showing <strong style={{ color: 'var(--green)' }}>{visibleCount}</strong> of {totalCount}{' '}
          documented figures across 4 authentic categories
        </p>
      </div>
    </header>
  )
}

export default ExploreHero
