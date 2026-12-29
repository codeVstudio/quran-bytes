import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import { ProphetDetail } from '@/components/prophets/ProphetDetail'
import { ProphetWikiView } from '@/components/prophets/ProphetWikiView'
import { getProphetWiki } from '@/data/prophetsWiki'
import { formatProphetHeading, getProphetBySlug } from '@/lib/prophets'
import { usePageSeo } from '@/lib/seo'

export function ProphetDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const prophet = useMemo(() => (slug ? getProphetBySlug(slug) : undefined), [slug])
  const wikiArticle = useMemo(() => (slug ? getProphetWiki(slug) : undefined), [slug])
  const [viewMode, setViewMode] = useState<'article' | 'tabs'>('article')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setViewMode('article')
  }, [slug])

  const jsonLd = useMemo(() => {
    if (!prophet) return undefined
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `${formatProphetHeading(prophet)} — Life History & Quran Verses`,
      description: prophet.summary,
      inLanguage: 'en',
      publisher: {
        '@type': 'Organization',
        name: 'Quran Bytes',
      },
    }
  }, [prophet])

  usePageSeo(
    prophet
      ? `${formatProphetHeading(prophet)} — Life History & Quran Verses | Quran Bytes`
      : 'Prophet Not Found | Quran Bytes',
    prophet ? prophet.summary : 'Explore prophets in Islam on Quran Bytes.',
    jsonLd,
  )

  if (!prophet) {
    return (
      <SubpageLayout>
        <div className="qb-empty-state my-16 max-w-2xl mx-auto">
          <h1 className="font-serif text-3xl" style={{ color: 'var(--ink)' }}>
            Profile not found
          </h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            We could not find an entry matching “{slug}”. Explore our Prophets in Islam directory
            instead.
          </p>
          <Link to="/prophets" className="qb-solid-btn mt-6">
            Back to Prophets in Islam
          </Link>
        </div>
      </SubpageLayout>
    )
  }

  return (
    <SubpageLayout>
      <div className="pb-16">
        {wikiArticle && viewMode === 'article' ? (
          <ProphetWikiView
            prophet={prophet}
            article={wikiArticle}
            onSwitchToTabs={() => setViewMode('tabs')}
          />
        ) : (
          <div className="space-y-4">
            {wikiArticle && (
              <div className="flex justify-end">
                <div className="qb-wiki-mode-toggle">
                  <button
                    type="button"
                    onClick={() => setViewMode('article')}
                    className="qb-wiki-mode-btn"
                  >
                    Full Article
                  </button>
                  <span className="qb-wiki-mode-btn is-active">Tabbed Summary</span>
                </div>
              </div>
            )}
            <ProphetDetail prophet={prophet} />
          </div>
        )}
      </div>
    </SubpageLayout>
  )
}

export default ProphetDetailPage
