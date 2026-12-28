import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { HADITH_CATEGORIES, type HadithCategory } from '@/data/hadithCatalog'

export function HadithView() {
  const [selectedCategory, setSelectedCategory] = useState<HadithCategory | null>(null)
  const [search, setSearch] = useState('')

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return HADITH_CATEGORIES
    return HADITH_CATEGORIES.filter(
      (cat) =>
        cat.title.toLowerCase().includes(q) ||
        cat.arabicTitle.includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.source.toLowerCase().includes(q),
    )
  }, [search])

  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      <div className="subpage-topbar">
        {selectedCategory ? (
          <button
            type="button"
            className="back-link"
            onClick={() => setSelectedCategory(null)}
          >
            <span aria-hidden="true">←</span> Back to Categories
          </button>
        ) : (
          <Link to="/get-started" className="back-link">
            <span aria-hidden="true">←</span> Back to Explore
          </Link>
        )}
        <Link to="/dua-hadith" className="topbar-secondary-link">
          Open Duas ↗
        </Link>
      </div>

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">
            {selectedCategory ? 'Hadith Category' : 'Sunnah.com Verified Categories'}
          </p>
          <h1 className="subpage-title">
            {selectedCategory ? (
              selectedCategory.title
            ) : (
              <>
                Authentic <em>Hadith</em>
              </>
            )}
          </h1>
          <p className="tool-meta">
            {selectedCategory
              ? `${selectedCategory.description} · ${selectedCategory.source}`
              : 'Browse Prophetic Hadith categories verified against Sunnah.com collections.'}
          </p>
        </div>
      </header>

      {!selectedCategory ? (
        <>
          <section className="filter-toolbar" aria-label="Search Hadith categories">
            <input
              type="search"
              className="editorial-search"
              placeholder="Search Hadith categories (e.g. Faith, Prayer, Knowledge)…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search Hadith categories"
            />
          </section>

          {filteredCategories.length === 0 ? (
            <div className="state-card">
              <h2>No categories match “{search}”</h2>
              <p>Try clearing your search term to view all Hadith categories.</p>
              <button
                type="button"
                className="solid-btn-inline"
                onClick={() => setSearch('')}
              >
                Reset Search
              </button>
            </div>
          ) : (
            <ul className="dua-grid" aria-label="Hadith categories">
              {filteredCategories.map((cat) => (
                <li key={cat.id} className="dua-card">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      all: 'unset',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                      width: '100%',
                      height: '100%',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div className="ayah-card-meta">
                        <span className="ayah-ref-pill">Sunnah.com</span>
                        <span
                          className="arabic"
                          dir="rtl"
                          lang="ar"
                          style={{ fontSize: 18, color: 'var(--green)' }}
                        >
                          {cat.arabicTitle}
                        </span>
                      </div>
                      <h2 className="dua-card-title" style={{ marginTop: 12 }}>
                        {cat.title}
                      </h2>
                      <p className="dua-card-translation">{cat.description}</p>
                    </div>
                    <div className="dua-card-footer">
                      <span className="source-label">Content coming soon</span>
                      <span className="authenticity-tag">Open →</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className="state-card">
          <h2>{selectedCategory.title}</h2>
          <p>
            Verified Sunnah.com narrations for this category will be added here soon.
          </p>
          <button
            type="button"
            className="solid-btn-inline"
            onClick={() => setSelectedCategory(null)}
          >
            ← Back to Categories
          </button>
        </div>
      )}
    </SubpageLayout>
  )
}

export default HadithView
