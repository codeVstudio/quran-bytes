import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatProphetHeading, formatProphetShortName, getAdjacentProphets } from '@/lib/prophets'
import type { Prophet } from '@/types/prophet'
import type { ProphetWikiArticle } from '@/types/prophetWiki'
import { DisclaimerBox } from './DisclaimerBox'
import { ArrowLeftIcon, ArrowRightIcon, BookOpenIcon } from './ProphetIcons'

export interface ProphetWikiViewProps {
  prophet: Prophet
  article: ProphetWikiArticle
  onSwitchToTabs?: () => void
}

export function ProphetWikiView({ prophet, article, onSwitchToTabs }: ProphetWikiViewProps) {
  const [tocOpen, setTocOpen] = useState(true)
  const heading = formatProphetHeading(prophet)
  const { previous, next } = getAdjacentProphets(prophet.slug)

  const tocItems: { id: string; label: string }[] = [
    ...article.sections.map((s) => ({ id: s.id, label: s.title })),
    { id: 'timeline', label: 'Chronological Timeline' },
    { id: 'quran-verses', label: 'Quranic Verses' },
    { id: 'lessons', label: 'Key Lessons' },
    { id: 'see-also', label: 'See Also' },
    { id: 'references', label: 'References & Sources' },
  ]

  const jumpTo = (id: string) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const infoboxRows: { label: string; value: string }[] = [
    { label: 'Classification', value: article.infobox.classification },
    { label: 'Epithet / Title', value: article.infobox.epithet },
    { label: 'Origin', value: article.infobox.origin },
    { label: 'Era', value: article.infobox.era },
    { label: 'Region', value: article.infobox.region },
    { label: 'People Sent To', value: article.infobox.people },
    { label: 'Lineage', value: article.infobox.lineage },
    { label: 'Notable Family', value: article.infobox.relatives },
    ...(article.infobox.scripture ? [{ label: 'Scripture', value: article.infobox.scripture }] : []),
    { label: 'Major Signs', value: article.infobox.miracles },
    { label: 'Qur’an Mentions', value: article.infobox.quranMentions },
    { label: 'Passing / Status', value: article.infobox.passing },
  ]

  return (
    <article className="space-y-6">
      {/* Subpage Topbar */}
      <nav aria-label="Breadcrumb" className="subpage-topbar mb-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>
          <Link to="/" className="hover:underline" style={{ color: 'var(--green)' }}>
            Home
          </Link>
          <span aria-hidden="true">›</span>
          <Link to="/prophets" className="hover:underline" style={{ color: 'var(--green)' }}>
            Prophets
          </Link>
          <span aria-hidden="true">›</span>
          <Link to="/prophets/category/quran" className="hover:underline" style={{ color: 'var(--green)' }}>
            25 Quran-Named
          </Link>
          <span aria-hidden="true">›</span>
          <span className="font-semibold" style={{ color: 'var(--ink)' }}>
            {prophet.name}
          </span>
        </div>

        <Link to="/prophets" className="back-link">
          <span aria-hidden="true">←</span> Back to Prophets
        </Link>
      </nav>

      {/* Main Manuscript Encyclopedia Sheet */}
      <div className="qb-wiki-sheet">
        <header className="qb-wiki-header">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="label" style={{ color: 'var(--gold-text)' }}>
              Full Life History · Quran Bytes Encyclopedia
            </p>
            <div className="qb-wiki-mode-toggle">
              <span className="qb-wiki-mode-btn is-active">Full Article</span>
              {onSwitchToTabs && (
                <button
                  type="button"
                  onClick={onSwitchToTabs}
                  className="qb-wiki-mode-btn"
                >
                  Tabbed Summary
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="qb-wiki-title">{heading}</h1>
              <p className="mt-1.5 text-sm md:text-[15px]" style={{ color: 'var(--muted)' }}>
                {article.subtitle}
              </p>
            </div>
            <p
              lang="ar"
              dir="rtl"
              className="shrink-0 font-arabic text-3xl md:text-4xl leading-snug"
              style={{ color: 'var(--green)' }}
            >
              {prophet.arabic} {prophet.honorific ?? ''}
            </p>
          </div>
        </header>

        {/* 2-Column Wikipedia Layout: Right Sticky Infobox + Left Article Body */}
        <div className="mt-7 flex flex-col gap-8 lg:flex-row-reverse lg:items-start">
          {/* Infobox */}
          <aside
            aria-label={`${heading} biography infobox`}
            className="qb-wiki-infobox w-full shrink-0 lg:sticky lg:top-28 lg:w-[320px] xl:w-[348px]"
          >
            <div className="qb-wiki-infobox-head">
              <h2 className="font-serif text-2xl font-normal tracking-tight text-white">
                {heading}
              </h2>
              <p lang="ar" dir="rtl" className="mt-0.5 font-arabic text-2xl" style={{ color: '#f3dfb0' }}>
                {prophet.arabic}
              </p>
              {prophet.honorific && (
                <p lang="ar" dir="rtl" className="font-arabic text-sm text-[#dbe3d8]">
                  {prophet.honorific}
                </p>
              )}
            </div>

            <dl>
              {infoboxRows.map((row) => (
                <div key={row.label} className="qb-wiki-infobox-row">
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>

            {(article.infobox.predecessorSlug || article.infobox.successorSlug) && (
              <div className="qb-wiki-infobox-foot">
                <p
                  className="label text-center"
                  style={{ fontSize: '10px', color: 'var(--gold-text)' }}
                >
                  Prophetic Succession
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs font-semibold">
                  {article.infobox.predecessorSlug ? (
                    <Link
                      to={`/prophets/${article.infobox.predecessorSlug}`}
                      className="hover:underline"
                      style={{ color: 'var(--green)' }}
                    >
                      ← {article.infobox.predecessorLabel}
                    </Link>
                  ) : (
                    <span style={{ color: 'var(--muted)' }}>First Prophet</span>
                  )}
                  {article.infobox.successorSlug ? (
                    <Link
                      to={`/prophets/${article.infobox.successorSlug}`}
                      className="text-right hover:underline"
                      style={{ color: 'var(--green)' }}
                    >
                      {article.infobox.successorLabel} →
                    </Link>
                  ) : (
                    <span className="text-right" style={{ color: 'var(--muted)' }}>
                      Final Prophet
                    </span>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* Main Article Column */}
          <div className="min-w-0 flex-1 space-y-8">
            <p className="text-[15.5px] md:text-[16.5px] leading-[1.85]" style={{ color: 'var(--ink)' }}>
              {article.lead}
            </p>

            {/* Collapsible Table of Contents */}
            <nav aria-label="Table of contents" className="qb-wiki-toc">
              <div className="flex items-center justify-between gap-4">
                <h2 className="label" style={{ color: 'var(--ink)' }}>
                  Contents
                </h2>
                <button
                  type="button"
                  onClick={() => setTocOpen((prev) => !prev)}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--green)' }}
                >
                  [{tocOpen ? 'hide' : 'show'}]
                </button>
              </div>
              {tocOpen && (
                <ol className="mt-3 space-y-1.5 text-[13.5px]">
                  {tocItems.map((item, idx) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => jumpTo(item.id)}
                        className="text-left hover:underline"
                        style={{ color: 'var(--green)' }}
                      >
                        <span className="mr-2 font-semibold" style={{ color: 'var(--gold-text)' }}>
                          {idx + 1}.
                        </span>
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </nav>

            {/* Numbered Encyclopedia Narrative Sections */}
            {article.sections.map((section, idx) => (
              <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
                <h2 className="qb-wiki-h2">
                  <span
                    className="mr-2 font-sans text-sm font-semibold"
                    style={{ color: 'var(--gold-text)' }}
                  >
                    {idx + 1}.
                  </span>
                  {section.title}
                  {section.citations && section.citations.length > 0 && (
                    <span className="ml-2 inline-flex gap-1 align-super font-sans text-xs font-semibold">
                      {section.citations.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => jumpTo(`ref-${num}`)}
                          className="hover:underline"
                          style={{ color: 'var(--green)' }}
                        >
                          [{num}]
                        </button>
                      ))}
                    </span>
                  )}
                </h2>

                {section.paragraphs.map((paragraph, pIdx) => (
                  <p key={pIdx} className="qb-wiki-prose">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}

            {/* Chronological Timeline Table */}
            <section id="timeline" className="scroll-mt-28 space-y-4">
              <h2 className="qb-wiki-h2">Chronological Timeline</h2>
              <div className="qb-wiki-table-wrap">
                <table className="qb-wiki-table">
                  <thead>
                    <tr>
                      <th className="w-32">Stage</th>
                      <th>Key Event</th>
                      <th>Significance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {article.timeline.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="font-semibold" style={{ color: 'var(--green)' }}>
                          {row.stage}
                        </td>
                        <td style={{ color: 'var(--ink)' }}>{row.event}</td>
                        <td style={{ color: 'var(--muted)' }}>{row.significance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Quranic Verses */}
            <section id="quran-verses" className="scroll-mt-28 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5" style={{ borderBottom: '1px solid var(--line)' }}>
                <h2 className="font-serif text-[26px] md:text-[31px] font-normal" style={{ color: 'var(--ink)' }}>
                  Quranic Verses
                </h2>
                <Link to="/read" className="topbar-secondary-link inline-flex items-center gap-1.5">
                  <BookOpenIcon className="w-4 h-4" />
                  <span>Open Quran Reader</span>
                </Link>
              </div>
              <div className="space-y-4">
                {prophet.quranVerses.map((verse) => (
                  <blockquote key={verse.ref} className="qb-wiki-verse">
                    <span className="qb-badge qb-badge-quran">Surah {verse.ref}</span>
                    <p lang="ar" dir="rtl" className="qb-wiki-arabic">
                      {verse.arabic}
                    </p>
                    <p
                      className="mt-3 pt-3 text-sm md:text-[15px] italic leading-relaxed"
                      style={{ borderTop: '1px solid #d5d8c8', color: '#2f372a' }}
                    >
                      {verse.translation}
                    </p>
                  </blockquote>
                ))}
              </div>
            </section>

            {/* Key Lessons */}
            <section id="lessons" className="scroll-mt-28 space-y-4">
              <h2 className="qb-wiki-h2">Key Lessons</h2>
              <ul className="space-y-2.5 pl-5 list-disc text-[15px] leading-relaxed" style={{ color: '#2b3328' }}>
                {prophet.lessons.map((lesson, lIdx) => (
                  <li key={lIdx}>{lesson}</li>
                ))}
              </ul>
            </section>

            {/* See Also */}
            <section id="see-also" className="scroll-mt-28 space-y-3">
              <h2 className="qb-wiki-h2">See Also</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {article.seeAlso.map((item) => (
                  <li key={item.slug} className="qb-seealso-item">
                    <Link
                      to={`/prophets/${item.slug}`}
                      className="font-semibold hover:underline"
                      style={{ color: 'var(--green)' }}
                    >
                      {item.label}
                    </Link>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                      {item.relation}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            {/* References */}
            <section id="references" className="scroll-mt-28 space-y-3">
              <h2 className="qb-wiki-h2">References &amp; Sources</h2>
              <ol className="space-y-2 text-xs sm:text-[13.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                {article.references.map((ref) => (
                  <li key={ref.number} id={`ref-${ref.number}`} className="scroll-mt-28 flex gap-2.5">
                    <span className="shrink-0 font-bold" style={{ color: 'var(--gold-text)' }}>
                      [{ref.number}]
                    </span>
                    <span>{ref.text}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>

      {/* Previous / Next Navigation */}
      <nav aria-label="Previous and next prophet" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {previous ? (
          <Link to={`/prophets/${previous.slug}`} className="qb-nav-card">
            <ArrowLeftIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--green)' }} />
            <div className="min-w-0">
              <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>
                Previous Prophet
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
                Next Prophet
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
