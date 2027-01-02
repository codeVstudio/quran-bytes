import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CATEGORY_INFO,
  ERA_INFO,
  formatProphetHeading,
  formatProphetShortName,
  getAdjacentProphets,
} from '@/lib/prophets'
import type { Prophet } from '@/types/prophet'
import type { ProphetWikiArticle } from '@/types/prophetWiki'
import { DisclaimerBox } from './DisclaimerBox'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  ClockIcon,
  LightbulbIcon,
  UsersIcon,
} from './ProphetIcons'

export interface ProphetWikiViewProps {
  prophet: Prophet
  article: ProphetWikiArticle
  onSwitchToTabs?: () => void
}

export function ProphetWikiView({ prophet, article, onSwitchToTabs }: ProphetWikiViewProps) {
  const [scrollProgress, setScrollProgress] = useState(0)
  const [sourcesOpen, setSourcesOpen] = useState(false)

  const heading = formatProphetHeading(prophet)
  const categoryInfo = CATEGORY_INFO[prophet.category]
  const eraInfo = ERA_INFO[prophet.era]
  const { previous, next } = getAdjacentProphets(prophet.slug)

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      if (docHeight <= 0) {
        setScrollProgress(0)
        return
      }
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)))
    }
    window.addEventListener('scroll', updateProgress, { passive: true })
    updateProgress()
    return () => window.removeEventListener('scroll', updateProgress)
  }, [prophet.slug])

  const jumpTo = (id: string) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const chapterPills = [
    ...article.sections.map((s) => ({ id: s.id, label: s.title })),
    { id: 'story-journey', label: 'Key Moments' },
    { id: 'story-verses', label: 'Qur’an Verses' },
    { id: 'story-lessons', label: 'Lessons' },
    { id: 'story-sources', label: 'Sources' },
  ]

  return (
    <article className="qb-story-wrap">
      {/* Subtle Top Reading Progress Line */}
      <div
        className="qb-reading-progress"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      {/* Breadcrumb & Mode Switch */}
      <div className="subpage-topbar mb-0">
        <div
          className="flex flex-wrap items-center gap-2 text-xs font-medium"
          style={{ color: 'var(--muted)' }}
        >
          <Link to="/" className="hover:underline" style={{ color: 'var(--green)' }}>
            Home
          </Link>
          <span aria-hidden="true">›</span>
          <Link to="/prophets" className="hover:underline" style={{ color: 'var(--green)' }}>
            Prophets
          </Link>
          <span aria-hidden="true">›</span>
          <span className="font-semibold" style={{ color: 'var(--ink)' }}>
            {prophet.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onSwitchToTabs && (
            <div className="qb-wiki-mode-toggle">
              <span className="qb-wiki-mode-btn is-active">Full Story</span>
              <button
                type="button"
                onClick={onSwitchToTabs}
                className="qb-wiki-mode-btn"
              >
                Quick Overview
              </button>
            </div>
          )}
          <Link to="/prophets" className="back-link">
            <span aria-hidden="true">←</span> All Stories
          </Link>
        </div>
      </div>

      {/* Immersive Forest-Emerald Islamic Storytelling Hero */}
      <header className="qb-story-hero">
        <svg className="qb-story-hero-arch" viewBox="0 0 180 220" aria-hidden="true">
          <path d="M16 214V98C16 56 54 34 90 8c36 26 74 48 74 90v116" />
          <path d="M40 214V104c0-28 24-46 50-66 26 20 50 38 50 66v110" />
          <circle cx="90" cy="84" r="22" />
          <path d="M90 18v24M90 116v98" />
        </svg>

        <div className="qb-story-hero-grid">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="qb-badge qb-badge-featured-dark">{categoryInfo.label}</span>
              <span className="qb-badge qb-badge-featured-dark">{eraInfo.label}</span>
              <span className="qb-badge qb-badge-featured-dark">
                {article.infobox.quranMentions}
              </span>
            </div>

            <h1 className="qb-story-hero-title">{heading}</h1>
            <p className="qb-story-hero-epithet">{article.infobox.epithet}</p>
            <p className="qb-story-hero-lead">{article.lead}</p>
          </div>

          <div className="qb-story-calligraphy">
            <p lang="ar" dir="rtl" className="qb-story-arabic-name">
              {prophet.arabic}
            </p>
            {prophet.honorific && (
              <p lang="ar" dir="rtl" className="qb-story-arabic-honorific">
                {prophet.honorific}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Clean 4-Card Highlights Strip */}
      <section aria-label="Life highlights" className="qb-story-highlights">
        <div className="qb-story-highlight-card">
          <div className="flex items-center gap-2">
            <ClockIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold-text)' }} />
            <p className="qb-story-highlight-label">Era &amp; Origin</p>
          </div>
          <p className="qb-story-highlight-value">{article.infobox.era}</p>
          <p className="qb-story-highlight-sub">{article.infobox.origin}</p>
        </div>

        <div className="qb-story-highlight-card">
          <div className="flex items-center gap-2">
            <UsersIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold-text)' }} />
            <p className="qb-story-highlight-label">People &amp; Region</p>
          </div>
          <p className="qb-story-highlight-value">{article.infobox.people}</p>
          <p className="qb-story-highlight-sub">{article.infobox.region}</p>
        </div>

        <div className="qb-story-highlight-card">
          <div className="flex items-center gap-2">
            <BookOpenIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold-text)' }} />
            <p className="qb-story-highlight-label">
              {article.infobox.scripture ? 'Scripture & Signs' : 'Major Signs'}
            </p>
          </div>
          <p className="qb-story-highlight-value">
            {article.infobox.scripture || article.infobox.miracles}
          </p>
          {article.infobox.scripture && (
            <p className="qb-story-highlight-sub">{article.infobox.miracles}</p>
          )}
        </div>

        <div className="qb-story-highlight-card">
          <div className="flex items-center gap-2">
            <LightbulbIcon className="w-3.5 h-3.5" style={{ color: 'var(--gold-text)' }} />
            <p className="qb-story-highlight-label">Lineage &amp; Family</p>
          </div>
          <p className="qb-story-highlight-value">{article.infobox.lineage}</p>
          <p className="qb-story-highlight-sub">{article.infobox.relatives}</p>
        </div>
      </section>

      {/* Modern Chapter Quick-Jump Pills */}
      <nav aria-label="Story chapters" className="qb-story-jumpbar">
        {chapterPills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => jumpTo(pill.id)}
            className="qb-story-jump-pill"
          >
            {pill.label}
          </button>
        ))}
      </nav>

      {/* Centered Long-Form Islamic Storytelling Reader */}
      <div className="qb-story-reader">
        {article.sections.map((section, idx) => (
          <section key={section.id} id={section.id} className="scroll-mt-28 qb-story-chapter">
            <p className="qb-story-chapter-kicker">
              Chapter {String(idx + 1).padStart(2, '0')}
            </p>
            <h2 className="qb-story-chapter-title">{section.title}</h2>
            <div className="qb-story-chapter-body">
              {section.paragraphs.map((paragraph, pIdx) => (
                <p
                  key={pIdx}
                  className={
                    idx === 0 && pIdx === 0
                      ? 'qb-story-paragraph is-dropcap'
                      : 'qb-story-paragraph'
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}

        {/* Decorative Divider */}
        <div className="qb-story-divider" aria-hidden="true">
          <span className="qb-story-divider-diamond" />
        </div>

        {/* Visual Journey Moments Timeline (replaces table) */}
        <section id="story-journey" className="scroll-mt-28 space-y-6">
          <div className="text-center">
            <p className="label" style={{ color: 'var(--gold-text)' }}>
              Key Turning Points
            </p>
            <h2 className="qb-section-title mt-1">
              Moments Along the <em>Journey</em>
            </h2>
          </div>

          <div className="qb-journey-list">
            {article.timeline.map((row, rIdx) => (
              <div key={rIdx} className="qb-journey-card">
                <span className="qb-journey-node" aria-hidden="true" />
                <span className="qb-journey-stage">{row.stage}</span>
                <h3 className="qb-journey-event">{row.event}</h3>
                <p className="qb-journey-sig">{row.significance}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Qur'an Verses Gallery */}
        <section id="story-verses" className="scroll-mt-28 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label" style={{ color: 'var(--gold-text)' }}>
                From the Holy Qur’an
              </p>
              <h2 className="qb-section-title mt-1">
                Verses Remembering <em>{prophet.name}</em>
              </h2>
            </div>
            <Link to="/read" className="topbar-secondary-link inline-flex items-center gap-1.5">
              <BookOpenIcon className="w-4 h-4" />
              <span>Open Quran Reader</span>
            </Link>
          </div>

          <div className="space-y-5">
            {prophet.quranVerses.map((verse) => (
              <blockquote key={verse.ref} className="qb-story-verse-card">
                <span className="qb-badge qb-badge-quran">Surah {verse.ref}</span>
                <p lang="ar" dir="rtl" className="qb-story-verse-arabic">
                  {verse.arabic}
                </p>
                <p className="qb-story-verse-translation">“{verse.translation}”</p>
              </blockquote>
            ))}
          </div>
        </section>

        {/* Timeless Lessons Cards */}
        <section id="story-lessons" className="scroll-mt-28 space-y-6">
          <div className="text-center">
            <p className="label" style={{ color: 'var(--gold-text)' }}>
              Reflections for Today
            </p>
            <h2 className="qb-section-title mt-1">
              Timeless <em>Lessons</em>
            </h2>
          </div>

          <div className="qb-lessons-grid">
            {prophet.lessons.map((lesson, lIdx) => (
              <div key={lIdx} className="qb-lesson-card">
                <span className="qb-lesson-num">{lIdx + 1}</span>
                <p className="text-[14.5px] leading-relaxed" style={{ color: '#293227' }}>
                  {lesson}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Prophetic Lineage & Connected Stories */}
        <section className="space-y-5">
          <div className="qb-lineage-banner">
            <div>
              <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>
                Prophetic Lineage &amp; Passing
              </p>
              <p className="mt-1 text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {article.infobox.passing}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              {article.infobox.predecessorSlug && (
                <Link
                  to={`/prophets/${article.infobox.predecessorSlug}`}
                  className="pill-btn"
                >
                  ← {article.infobox.predecessorLabel}
                </Link>
              )}
              {article.infobox.successorSlug && (
                <Link
                  to={`/prophets/${article.infobox.successorSlug}`}
                  className="pill-btn is-active"
                >
                  {article.infobox.successorLabel} →
                </Link>
              )}
            </div>
          </div>

          {article.seeAlso.length > 0 && (
            <div className="space-y-3">
              <p className="label" style={{ color: 'var(--gold-text)' }}>
                Connected Stories
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {article.seeAlso.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/prophets/${item.slug}`}
                    className="qb-seealso-item block"
                  >
                    <p className="font-serif text-xl" style={{ color: 'var(--green)' }}>
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                      {item.relation}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Collapsible Authentic Sources & References */}
        <section id="story-sources" className="scroll-mt-28 qb-sources-box">
          <button
            type="button"
            className="qb-sources-toggle"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((prev) => !prev)}
          >
            <span>Authentic Sources &amp; Qur’anic References ({article.references.length})</span>
            <span style={{ color: 'var(--green)' }}>{sourcesOpen ? 'Hide −' : 'View +'}</span>
          </button>
          {sourcesOpen && (
            <div className="qb-sources-body">
              <ol
                className="mt-4 space-y-2.5 text-xs sm:text-[13.5px] leading-relaxed"
                style={{ color: 'var(--muted)' }}
              >
                {article.references.map((ref) => (
                  <li key={ref.number} className="flex gap-2.5">
                    <span className="shrink-0 font-bold" style={{ color: 'var(--gold-text)' }}>
                      {ref.number}.
                    </span>
                    <span>{ref.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>

      {/* Previous / Next Story Navigation */}
      <nav aria-label="Previous and next prophet" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {previous ? (
          <Link to={`/prophets/${previous.slug}`} className="qb-nav-card">
            <ArrowLeftIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--green)' }} />
            <div className="min-w-0">
              <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>
                Previous Story
              </p>
              <p className="truncate font-serif text-xl" style={{ color: 'var(--ink)' }}>
                {formatProphetShortName(previous)}
              </p>
            </div>
          </Link>
        ) : (
          <div className="hidden sm:block" />
        )}

        {next ? (
          <Link to={`/prophets/${next.slug}`} className="qb-nav-card justify-end text-right">
            <div className="min-w-0">
              <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>
                Next Story
              </p>
              <p className="truncate font-serif text-xl" style={{ color: 'var(--ink)' }}>
                {formatProphetShortName(next)}
              </p>
            </div>
            <ArrowRightIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--green)' }} />
          </Link>
        ) : (
          <div className="hidden sm:block" />
        )}
      </nav>

      <DisclaimerBox />
    </article>
  )
}

export default ProphetWikiView
