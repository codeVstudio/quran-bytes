import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { getCategoriesForKind, getMemorizableItems } from './memorizationData'
import { getItemProgress, getReviewStatus, loadMemorizationStore } from './memorizationStorage'
import type { MemorizationStore, MemorizeKind, ReviewStatus } from './types'
import './memorize.css'

interface MemorizationListViewProps {
  kind: MemorizeKind
}

const STATUS_BADGE: Record<ReviewStatus, { label: string; cls: string }> = {
  memorized: { label: 'Memorized', cls: 'mem-badge-memorized' },
  due: { label: 'Due', cls: 'mem-badge-due' },
  scheduled: { label: 'Scheduled', cls: 'mem-badge-scheduled' },
  learning: { label: 'Learning', cls: 'mem-badge-learning' },
  'not-started': { label: 'Not Started', cls: 'mem-badge-default' },
}

export function MemorizationListView({ kind }: MemorizationListViewProps) {
  const [store, setStore] = useState<MemorizationStore>(() => loadMemorizationStore())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus | 'revision'>('all')

  useEffect(() => {
    setStore(loadMemorizationStore())
    setCategory('All')
    setSearch('')
    setStatusFilter('all')
  }, [kind])

  const items = useMemo(() => getMemorizableItems(kind), [kind])
  const categories = useMemo(() => getCategoriesForKind(kind), [kind])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      const progress = getItemProgress(store, kind, item.id)
      const status = getReviewStatus(progress)
      if (statusFilter === 'revision' && !progress?.inRevision) return false
      if (statusFilter !== 'all' && statusFilter !== 'revision' && status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.arabic.includes(q)
      )
    })
  }, [items, category, search, statusFilter, store, kind])

  const sectionTitle = kind === 'dua' ? 'Learn Duas' : 'Learn Zikr'

  return (
    <SubpageLayout shellClassName="dua-hadith-shell" hideFooter>
      <div className="subpage-topbar">
        <nav className="mem-breadcrumb" aria-label="Breadcrumb">
          <Link to="/get-started">Explore</Link>
          <span aria-hidden="true">/</span>
          <Link to="/memorize">Memorization</Link>
          <span aria-hidden="true">/</span>
          <span>{sectionTitle}</span>
        </nav>
      </div>

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">Explore · Memorization · {sectionTitle}</p>
          <h1 className="subpage-title">
            {kind === 'dua' ? (
              <>
                Learn <em>Duas</em>
              </>
            ) : (
              <>
                Learn <em>Zikr</em>
              </>
            )}
          </h1>
          <p className="tool-meta">
            Showing {filtered.length} of {items.length} authentic entries. Select any item to open all 5 interactive memorization methods.
          </p>
        </div>
      </header>

      <div className="mem-filters">
        <input
          type="search"
          className="mem-input"
          placeholder={`Search ${kind === 'dua' ? 'Duas' : 'Zikr'} by title, meaning, Arabic, or reference…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={`Search ${sectionTitle}`}
        />
        <select
          className="mem-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          className="mem-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReviewStatus | 'revision')}
          aria-label="Filter by memorization status"
        >
          <option value="all">All Statuses</option>
          <option value="memorized">Memorized</option>
          <option value="due">Due for Review</option>
          <option value="revision">In Revision</option>
          <option value="learning">Learning</option>
          <option value="not-started">Not Started</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="mem-empty-state">No matching entries found. Try adjusting your search or filters.</div>
      ) : (
        <ul className="dua-grid">
          {filtered.map((item) => {
            const progress = getItemProgress(store, kind, item.id)
            const status = getReviewStatus(progress)
            const badge = STATUS_BADGE[status]
            return (
              <li key={item.id} className="dua-card">
                <Link
                  to={`/memorize/${kind}/${item.id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    height: '100%',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div>
                    <div className="ayah-card-meta">
                      <span className="ayah-ref-pill">{item.category}</span>
                      <span className={`mem-badge ${badge.cls}`}>{badge.label}</span>
                    </div>
                    <h2 className="dua-card-title" style={{ marginTop: 10 }}>
                      {item.title}
                    </h2>
                    <p className="mem-arabic-preview arabic" dir="rtl" lang="ar">
                      {item.arabic.length > 90 ? `${item.arabic.slice(0, 90)}…` : item.arabic}
                    </p>
                    <p className="dua-card-translation">{item.translation}</p>
                  </div>
                  <div className="dua-card-footer">
                    <span className="source-label">{item.source}</span>
                    <span className="authenticity-tag">Practice →</span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </SubpageLayout>
  )
}

export function MemorizationDuasListView() {
  return <MemorizationListView kind="dua" />
}

export function MemorizationZikrListView() {
  return <MemorizationListView kind="zikr" />
}

export default MemorizationListView
