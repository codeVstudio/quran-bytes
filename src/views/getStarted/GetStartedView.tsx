import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import SvgIcon from '@/components/shared/SvgIcon'
import { usePrefersReducedMotion } from '@/utils/hooks/useMotion'
import { APPLE_EASE, APPLE_SPRING } from '@/utils/motion'

interface ExplorePath {
  id: string
  to: string
  kicker: string
  title: string
  description: string
  cta: string
  icon: JSX.Element
  ornament: JSX.Element
}

const EXPLORE_PATHS: ExplorePath[] = [
  {
    id: 'read',
    to: '/read',
    kicker: '01 · Holy Qur’an',
    title: 'Read Quran',
    description:
      'Read the Holy Quran with a beautiful, distraction-free reading experience.',
    cta: 'Start Reading',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M14 7.5C11.5 5.8 7.5 5 4 5.5v15.8c3.5-.5 7.5.3 10 2.2 2.5-1.9 6.5-2.7 10-2.2V5.5c-3.5-.5-7.5.3-10 2Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M14 7.5v16" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M11 43V22c0-7.5 6.2-11.5 13-17 6.8 5.5 13 9.5 13 17v21Z" />
        <path d="M16.5 43V23.5c0-4.8 3.6-7.8 7.5-11 3.9 3.2 7.5 6.2 7.5 11V43" />
        <path d="M24 5v7.5M14 27h20" />
        <path d="m24 1 2 2-2 2-2-2Z" />
      </svg>
    ),
  },
  {
    id: 'yassarnal-quran',
    to: '/yassarnal-quran',
    kicker: '01B · Qur’anic Primer',
    title: 'Read Yassarnal Quran',
    description:
      'Read Qa‘idah Yassarnal-Qur’ān with Arabic verses, exercises, and English translation.',
    cta: 'Open Primer',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M14 7.5C11.5 5.8 7.5 5 4 5.5v15.8c3.5-.5 7.5.3 10 2.2 2.5-1.9 6.5-2.7 10-2.2V5.5c-3.5-.5-7.5.3-10 2Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M14 7.5v16" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" />
        <rect x="11.5" y="11.5" width="25" height="25" rx="2" transform="rotate(45 24 24)" />
        <path d="M18 24h12M24 18v12" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'translation',
    to: '/translation',
    kicker: '02 · Meanings & Context',
    title: 'Quran Translation',
    description:
      'Understand the meaning and message of the Quran through translations.',
    cta: 'Explore Translation',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="4" y="4.5" width="12.5" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M16.5 9.5H22a2 2 0 0 1 2 2v10.5a2 2 0 0 1-2 2H11.5a2 2 0 0 1-2-2v-1.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path d="M7.5 10h5.5M7.5 14h4M13.5 17h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" />
        <rect x="11.5" y="11.5" width="25" height="25" rx="2" transform="rotate(45 24 24)" />
        <rect x="15" y="15" width="18" height="18" rx="1.5" />
        <path d="M19.5 21.5h9M19.5 24.5h9M21.5 27.5h5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'dua-hadith',
    to: '/dua-hadith',
    kicker: '03 · Sunnah & Supplications',
    title: 'Duas',
    description:
      'Explore authentic daily duas, supplications, and Hadith collections.',
    cta: 'Explore',
    icon: (
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path
          d="m20 3 4.8 4.8H31v6.2L36 19l-5 5v6.2h-6.2L20 35l-4.8-4.8H9V24l-5-5 5-5V7.8h6.2Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="20" cy="19" r="5.5" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17.5" strokeDasharray="2 3" />
        <path
          d="M31.5 29.5A10.5 10.5 0 1 1 20.5 13a8.2 8.2 0 0 0 11 16.5Z"
          strokeLinejoin="round"
        />
        <path d="m32 13 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
        <path d="m14 33 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z" />
      </svg>
    ),
  },
  {
    id: 'zikr',
    to: '/zikr',
    kicker: '03B · Daily Remembrance',
    title: 'Read Zikr',
    description:
      'Recite authentic Tasbih, Tahmid, Tahlil, Istighfar, and daily Adhkar with counters.',
    cta: 'Open Zikr',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="8.5" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
        <circle cx="14" cy="14" r="3" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17" strokeDasharray="2 3" />
        <circle cx="24" cy="24" r="9.5" />
        <circle cx="24" cy="24" r="2.5" />
      </svg>
    ),
  },
  {
    id: 'prophets',
    to: '/prophets',
    kicker: '04 · Stories of the Prophets',
    title: 'Prophets',
    description:
      'Explore the lives, stories, lessons, and teachings of the Prophets mentioned in the Holy Quran.',
    cta: 'Explore Prophets',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M7 22V12.5C7 8.4 10.2 6 14 3.5c3.8 2.5 7 4.9 7 9V22"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 22v-7.5c0-2.1 1.6-3.4 3.5-4.8 1.9 1.4 3.5 2.7 3.5 4.8V22"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path d="M5 22h18M14 14.5v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M12 42V14a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v28" />
        <path d="M9 11h30M9 42h30" strokeLinecap="round" />
        <path d="M18 19h12M18 25h12M18 31h8" strokeLinecap="round" />
        <path d="M24 5.5 25.4 8l2.6.6-2 1.8.4 2.6L24 11.7 21.6 13l.4-2.6-2-1.8 2.6-.6Z" />
      </svg>
    ),
  },
  {
    id: 'assistant',
    to: '/assistant',
    kicker: '05 · Guided Lookup',
    title: 'AI Islamic Assistant',
    description:
      'Ask questions about Islam, Quran, Hadith, and Islamic teachings.',
    cta: 'Ask AI',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M23 13a9 9 0 0 1-9 9c-1.5 0-2.9-.35-4.1-.95L4.5 22.8l1.75-4.9A9 9 0 1 1 23 13Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="m14 8.5 1.05 3.45L18.5 13l-3.45 1.05L14 17.5l-1.05-3.45L9.5 13l3.45-1.05Z"
          stroke="currentColor"
          strokeWidth="1.15"
        />
      </svg>
    ),
    ornament: (
      <svg className="explore-card-ornament" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" />
        <circle cx="24" cy="24" r="12" />
        <path d="M24 4v5M24 39v5M4 24h5M39 24h5" strokeLinecap="round" />
        <path
          d="m24 14 2.4 7.6L34 24l-7.6 2.4L24 34l-2.4-7.6L14 24l7.6-2.4Z"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="2.2" />
      </svg>
    ),
  },
]

export function GetStartedView() {
  const reducedMotion = usePrefersReducedMotion()
  const navigate = useNavigate()
  const navTimerRef = useRef<number | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [animatingIds, setAnimatingIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current)
      }
    }
  }, [])

  const handleCardClick = (e: MouseEvent<HTMLAnchorElement>, item: ExplorePath) => {
    if (
      reducedMotion ||
      selectedId !== null ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return
    }
    e.preventDefault()
    setSelectedId(item.id)
    navTimerRef.current = window.setTimeout(() => {
      navigate(item.to)
    }, 170)
  }

  return (
    <SubpageLayout shellClassName="get-started-shell" hideFooter>
      <motion.header
        className="get-started-header"
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: selectedId ? 0.35 : 1, y: selectedId ? -6 : 0 }}
        transition={{ duration: 0.32, ease: APPLE_EASE }}
      >
        <p className="label subpage-kicker">Your Learning Path</p>
        <h1 className="subpage-title">
          What would you like to <em>explore today?</em>
        </h1>
        <p className="subpage-subtitle">
          Choose your path to learn, reflect, and strengthen your connection with the Qur’an and
          Sunnah.
        </p>
      </motion.header>

      <section className="explore-grid" aria-label="Learning destinations">
        <AnimatePresence>
          {EXPLORE_PATHS.map((item, idx) => {
            const isSelected = selectedId === item.id
            const isReceding = selectedId !== null && !isSelected
            const isAnimating = Boolean(animatingIds[item.id]) || selectedId !== null

            return (
              <motion.div
                key={item.id}
                layoutId={`qb-explore-card-${item.id}`}
                initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
                animate={
                  isSelected
                    ? { opacity: 1, y: -4, scale: 1.025, zIndex: 10 }
                    : isReceding
                      ? { opacity: 0, y: 10, scale: 0.95 }
                      : { opacity: 1, y: 0, scale: 1 }
                }
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                whileHover={selectedId === null ? { y: -3, scale: 1.012 } : undefined}
                whileTap={selectedId === null ? { scale: 0.985 } : undefined}
                transition={{
                  ...APPLE_SPRING,
                  delay: selectedId === null && !reducedMotion ? idx * 0.055 : 0,
                }}
                onAnimationStart={() =>
                  setAnimatingIds((prev) => ({ ...prev, [item.id]: true }))
                }
                onAnimationComplete={() =>
                  setAnimatingIds((prev) => {
                    if (!prev[item.id]) return prev
                    const next = { ...prev }
                    delete next[item.id]
                    return next
                  })
                }
                style={{
                  position: 'relative',
                  willChange: isAnimating ? 'transform, opacity' : 'auto',
                }}
              >
                <Link
                  to={item.to}
                  className="explore-card"
                  onClick={(e) => handleCardClick(e, item)}
                >
                  {item.ornament}
                  <div className="explore-card-top">
                    <span className="explore-card-icon">{item.icon}</span>
                    <span className="label explore-card-kicker">{item.kicker}</span>
                  </div>
                  <h2 className="explore-card-title">{item.title}</h2>
                  <p className="explore-card-desc">{item.description}</p>
                  <span className="explore-card-cta">
                    <span>{item.cta}</span>
                    <SvgIcon name="icon-arrow" />
                  </span>
                </Link>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </section>
    </SubpageLayout>
  )
}

export default GetStartedView
