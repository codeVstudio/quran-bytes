import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CATEGORY_INFO,
  ERA_INFO,
  formatProphetHeading,
  formatProphetShortName,
  getAdjacentProphets,
  getRelatedProphets,
} from '@/lib/prophets'
import type { Prophet } from '@/types/prophet'
import { cn } from '@/utils/classNames'
import { DisclaimerBox } from './DisclaimerBox'
import { ProphetCard } from './ProphetCard'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  ClockIcon,
  LightbulbIcon,
  UsersIcon,
} from './ProphetIcons'
import { TimelineView } from './TimelineView'
import { WarningBox } from './WarningBox'

type DetailTab = 'story' | 'events' | 'verses' | 'lessons'

export interface ProphetDetailProps {
  prophet: Prophet
}

const TABS: { key: DetailTab; label: string }[] = [
  { key: 'story', label: 'Life Story' },
  { key: 'events', label: 'Key Events' },
  { key: 'verses', label: 'Quran Verses' },
  { key: 'lessons', label: 'Lessons' },
]

export function ProphetDetail({ prophet }: ProphetDetailProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('story')
  const categoryInfo = CATEGORY_INFO[prophet.category]
  const eraInfo = ERA_INFO[prophet.era]
  const heading = formatProphetHeading(prophet)
  const { previous, next } = getAdjacentProphets(prophet.slug)
  const related = getRelatedProphets(prophet, 3)
  const paragraphs = prophet.lifeStory.split('\n\n').filter(Boolean)

  return (
    <article className="space-y-8">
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
          <span className="font-semibold" style={{ color: 'var(--ink)' }}>
            {prophet.name}
          </span>
        </div>

        <Link to="/prophets" className="back-link">
          <span aria-hidden="true">←</span> Back to Prophets
        </Link>
      </nav>

      <header className="qb-wiki-sheet">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/prophets/category/${prophet.category}`} className={categoryInfo.badgeClass}>
                {categoryInfo.label}
              </Link>
              <Link to={`/prophets?era=${prophet.era}`} className="qb-badge qb-badge-era">
                {eraInfo.label}
              </Link>
              {prophet.featured && (
                <span className="qb-badge qb-badge-featured">★ Featured</span>
              )}
            </div>

            <h1 className="qb-wiki-title mt-4">{heading}</h1>
            <p className="subpage-subtitle">{prophet.summary}</p>
          </div>

          <div
            className="shrink-0 rounded-xl px-6 py-4 text-center md:text-right"
            style={{ background: '#f4efe4', border: '1px solid #d5d8c8' }}
          >
            <p
              lang="ar"
              dir="rtl"
              className="font-arabic text-4xl md:text-5xl leading-snug"
              style={{ color: 'var(--green)' }}
            >
              {prophet.arabic}
            </p>
            {prophet.honorific && (
              <p lang="ar" dir="rtl" className="mt-1 font-arabic text-lg" style={{ color: 'var(--gold-text)' }}>
                {prophet.honorific}
              </p>
            )}
          </div>
        </div>

        {prophet.category !== 'quran' && categoryInfo.warningTitle && categoryInfo.warningMessage && (
          <div className="mt-6">
            <WarningBox
              title={
                prophet.note
                  ? `${categoryInfo.warningTitle} — ${prophet.note}`
                  : categoryInfo.warningTitle
              }
              message={categoryInfo.warningMessage}
            />
          </div>
        )}
      </header>

      <section aria-label="Quick information" className="qb-quickinfo-grid">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(15,61,46,0.08)', color: 'var(--green)' }}>
            <ClockIcon className="w-4 h-4" />
          </span>
          <div>
            <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>Era</p>
            <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--ink)' }}>{eraInfo.label}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(15,61,46,0.08)', color: 'var(--green)' }}>
            <UsersIcon className="w-4 h-4" />
          </span>
          <div>
            <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>People</p>
            <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              {prophet.people || 'Historical community'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(15,61,46,0.08)', color: 'var(--green)' }}>
            <BookOpenIcon className="w-4 h-4" />
          </span>
          <div>
            <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>Qur’an Mentions</p>
            <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              {prophet.quranMentions !== undefined
                ? `${prophet.quranMentions} times`
                : 'Not named in Qur’an'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(194,161,90,0.2)', color: 'var(--gold-text)' }}>
            <LightbulbIcon className="w-4 h-4" />
          </span>
          <div>
            <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>Sources</p>
            <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              {prophet.sources.join(', ')}
            </p>
          </div>
        </div>
      </section>

      <section className="qb-detail-panel">
        <div
          role="tablist"
          aria-label="Prophet story sections"
          className="qb-tabs-scroll px-4 md:px-6"
          style={{ background: '#f0ebe0', borderBottom: '1px solid var(--line)' }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn('qb-tab', activeTab === tab.key && 'is-active')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 md:p-8">
          {activeTab === 'story' && (
            <div className="space-y-5 max-w-3xl">
              <h2 className="qb-wiki-h2">Life Story</h2>
              {paragraphs.map((paragraph, i) => (
                <p key={i} className="qb-wiki-prose">
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="qb-wiki-h2">Key Events Timeline</h2>
              <TimelineView events={prophet.keyEvents} />
            </div>
          )}

          {activeTab === 'verses' && (
            <div className="space-y-5">
              <h2 className="qb-wiki-h2">Quranic Verses</h2>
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
            </div>
          )}

          {activeTab === 'lessons' && (
            <div className="space-y-5 max-w-3xl">
              <h2 className="qb-wiki-h2">Timeless Lessons</h2>
              <ul className="space-y-3">
                {prophet.lessons.map((lesson, i) => (
                  <li key={i} className="qb-lesson-item">
                    <span className="qb-lesson-num">{i + 1}</span>
                    <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--ink)' }}>
                      {lesson}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <nav aria-label="Previous and next prophet" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {previous ? (
          <Link to={`/prophets/${previous.slug}`} className="qb-nav-card">
            <ArrowLeftIcon className="w-5 h-5 shrink-0" style={{ color: 'var(--green)' }} />
            <div className="min-w-0">
              <p className="label" style={{ fontSize: '10px', color: 'var(--gold-text)' }}>
                Previous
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
                Next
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

      {related.length > 0 && (
        <section aria-labelledby="related-prophets-heading" className="space-y-5 pt-2">
          <h2 id="related-prophets-heading" className="qb-section-title">
            More from the <em>{eraInfo.label}</em> Era
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProphetCard key={item.slug} prophet={item} size="sm" />
            ))}
          </div>
        </section>
      )}

      <DisclaimerBox />
    </article>
  )
}

export default ProphetDetail
