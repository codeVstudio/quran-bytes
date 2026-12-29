import { SearchIcon, XIcon } from './ProphetIcons'

export interface SearchBarProps {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  className?: string
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search prophet name, Arabic, or lesson...',
  className = '',
}: SearchBarProps) {
  return (
    <div className={`qb-search-wrap ${className}`}>
      <label htmlFor="prophet-search" className="sr-only">
        Search prophets in Islam
      </label>
      <span className="qb-search-icon">
        <SearchIcon className="w-[18px] h-[18px]" />
      </span>
      <input
        id="prophet-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="qb-search-input"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="qb-search-clear"
        >
          <XIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

export default SearchBar
