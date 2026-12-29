import { useEffect, useState } from 'react'
import { cn } from '@/utils/classNames'
import { usePrefersReducedMotion } from '@/utils/hooks/useMotion'

interface ChapterPage {
  id: string
  number: string
  title: string
  headline: string
}

const CHAPTER_PAGES: ChapterPage[] = [
  { id: 'read', number: '01', title: 'Read', headline: 'Begin with an ayah.' },
  { id: 'memorize', number: '02', title: 'Memorize', headline: 'Return. Repeat. Remember.' },
  { id: 'understand', number: '03', title: 'Understand', headline: 'Explore the meaning.' },
  { id: 'practice', number: '04', title: 'Practice', headline: 'Carry learning into your day.' },
]

export function ChapterIndex() {
  const reducedMotion = usePrefersReducedMotion()
  const [activeId, setActiveId] = useState(CHAPTER_PAGES[0].id)

  useEffect(() => {
    const sections = CHAPTER_PAGES.map((page) => document.getElementById(page.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    )
    if (sections.length === 0) return

    const ratios = new Map<string, number>()

    const pickByViewportPosition = () => {
      const focusY = window.innerHeight * 0.42
      let closestId = CHAPTER_PAGES[0].id
      let bestDistance = Infinity

      for (const page of CHAPTER_PAGES) {
        const el = document.getElementById(page.id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= focusY && rect.bottom >= focusY) {
          return page.id
        }
        const center = rect.top + rect.height / 2
        const distance = Math.abs(center - focusY)
        if (distance < bestDistance) {
          bestDistance = distance
          closestId = page.id
        }
      }

      return closestId
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
        let bestId = ''
        let bestRatio = 0
        for (const page of CHAPTER_PAGES) {
          const r = ratios.get(page.id) ?? 0
          if (r > bestRatio) {
            bestRatio = r
            bestId = page.id
          }
        }
        const nextId = bestId || pickByViewportPosition()
        setActiveId((prev) => (prev === nextId ? prev : nextId))
      },
      {
        root: null,
        rootMargin: '-20% 0px -35% 0px',
        threshold: [0, 0.15, 0.35, 0.55, 0.75, 1],
      },
    )

    sections.forEach((section) => observer.observe(section))

    let rafId = 0
    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        const nextId = pickByViewportPosition()
        setActiveId((prev) => (prev === nextId ? prev : nextId))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const activePage = CHAPTER_PAGES.find((page) => page.id === activeId) ?? CHAPTER_PAGES[0]
  const totalLabel = String(CHAPTER_PAGES.length).padStart(2, '0')

  const handleJump = (id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    setActiveId(id)
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="journey-page-track">
      <nav className="journey-page-rail sticky top-28 self-start" aria-label="Chapter page index">
        <div className="journey-page-counter" aria-live="polite">
          <span className="journey-page-count">
            <strong>{activePage.number}</strong>
            <span className="journey-page-total"> / {totalLabel}</span>
          </span>
          <span className="journey-page-active-title">{activePage.title}</span>
        </div>

        <ul className="journey-page-list no-scrollbar">
          {CHAPTER_PAGES.map((page) => {
            const isActive = page.id === activeId
            return (
              <li key={page.id}>
                <a
                  href={`#${page.id}`}
                  className={cn(
                    'journey-page-link',
                    isActive && 'is-active font-semibold text-[#103727]',
                  )}
                  aria-current={isActive ? 'location' : undefined}
                  title={`${page.number} / ${totalLabel} — ${page.title}: ${page.headline}`}
                  onClick={(event) => {
                    event.preventDefault()
                    handleJump(page.id)
                  }}
                >
                  <span className="journey-page-num">{page.number}</span>
                  <span className="journey-page-name">{page.title}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

export default ChapterIndex
