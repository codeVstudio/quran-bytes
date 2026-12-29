import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'

interface ReadCategoryCard {
  id: string
  to: string
  kicker: string
  arabicTitle: string
  title: string
  description: string
  meta: string
  cta: string
}

const READ_CATEGORIES: ReadCategoryCard[] = [
  {
    id: 'quran',
    to: '/read',
    kicker: 'Holy Qur’an · 604 Pages',
    arabicTitle: 'القرآن الكريم',
    title: 'Quran',
    description:
      'Read the authentic Madinah Mushaf in a serene two-page spread with Mushaf editions (including Yassarnal Quran), Surah/Juz navigation, translation, audio recitation, search, and bookmarks.',
    meta: '114 Surahs · 30 Juz · 8 Editions',
    cta: 'Open Quran →',
  },
  {
    id: 'yassarnal-quran',
    to: '/yassarnal-quran',
    kicker: 'Qur’anic Primer · 89 Pages',
    arabicTitle: 'يسّرنا القرآن',
    title: 'Yassarnal Quran',
    description:
      'Learn Qur’anic reading step by step from the Arabic alphabet through Lessons 1–40 in the same warm parchment open-book reader.',
    meta: '40 Lessons · English Notes',
    cta: 'Open Yassarnal Quran →',
  },
]

export function ReadQuranCategoriesView() {
  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      <div className="subpage-topbar">
        <Link to="/get-started" className="back-link">
          <span aria-hidden="true">←</span> Back to Explore
        </Link>
        <Link to="/translation" className="topbar-secondary-link">
          Open Translation View ↗
        </Link>
      </div>

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">Explore · Read Quran</p>
          <h1 className="subpage-title">
            Choose a <em>Reading Path</em>
          </h1>
          <p className="tool-meta">
            Select between the complete Madinah Mushaf and Qa‘idah Yassarnal-Qur’ān.
          </p>
        </div>
      </header>

      <ul className="dua-grid" aria-label="Read Quran categories">
        {READ_CATEGORIES.map((cat) => (
          <li key={cat.id} className="dua-card">
            <Link
              to={cat.to}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
                width: '100%',
                height: '100%',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div>
                <div className="ayah-card-meta">
                  <span className="ayah-ref-pill">{cat.kicker}</span>
                  <span
                    className="arabic"
                    dir="rtl"
                    lang="ar"
                    style={{ fontSize: 20, color: 'var(--green)' }}
                  >
                    {cat.arabicTitle}
                  </span>
                </div>
                <h2 className="dua-card-title" style={{ marginTop: 14 }}>
                  {cat.title}
                </h2>
                <p className="dua-card-translation">{cat.description}</p>
              </div>
              <div className="dua-card-footer">
                <span className="source-label">{cat.meta}</span>
                <span className="authenticity-tag">{cat.cta}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </SubpageLayout>
  )
}

export default ReadQuranCategoriesView
