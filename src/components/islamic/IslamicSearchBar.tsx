import { SearchGlassIcon } from './IslamicIcons'

interface IslamicSearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  ariaLabel: string
}

export function IslamicSearchBar({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: IslamicSearchBarProps) {
  return (
    <div className="islamic-search-wrap">
      <SearchGlassIcon className="islamic-search-icon" />
      <input
        type="search"
        className="islamic-search-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="islamic-search-clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>
  )
}
