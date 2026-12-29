import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isExploreWorkspacePath } from '@/configs/app.config'
import useAuth from '@/utils/hooks/useAuth'
import { cn } from '@/utils/classNames'
import { APPLE_EASE, APPLE_SNAPPY_SPRING, PILL_HOVER, PILL_TAP } from '@/utils/motion'

const MotionLink = motion(Link)

export function Header() {
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { authenticated, user, signOut } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false)

  const normalizedPath =
    location.pathname !== '/' ? location.pathname.replace(/\/+$/, '') : '/'
  const isHome = normalizedPath === '/'
  const isExploreRoute = normalizedPath === '/get-started' || normalizedPath === '/explore'
  const isWorkspaceRoute = isExploreWorkspacePath(normalizedPath)
  const isExploreSubmodule =
    normalizedPath === '/profile' ||
    normalizedPath === '/prophets' ||
    normalizedPath.startsWith('/prophets/')

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen && !confirmLogoutOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setConfirmLogoutOpen(false)
      }
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuOpen, confirmLogoutOpen])

  useEffect(() => {
    if (isWorkspaceRoute) return
    if (!isHome) {
      setScrolled(false)
      return
    }

    let scheduled = false

    const update = () => {
      setScrolled(window.scrollY > 25)
      scheduled = false
    }

    const onScroll = () => {
      if (!scheduled) {
        scheduled = true
        window.requestAnimationFrame(update)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
    }
  }, [isHome, isWorkspaceRoute])

  if (isWorkspaceRoute) {
    return null
  }

  const displayName = (user.full_name || user.name).trim() || 'Account'

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false)
    setMenuOpen(false)
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          'site-header transition-colors duration-200',
          isHome && scrolled && 'is-scrolled',
          !isHome && 'is-subpage-header',
        )}
        id="site-header"
      >
        {isHome ? (
          <Link
            className="brand"
            to="/"
            aria-label="Quran Bytes, home"
            onClick={(e) => {
              e.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <svg className="brand-mark" viewBox="0 0 32 43" fill="none" aria-hidden="true">
              <path d="M3 40V18C3 11 10 7 16 2c6 5 13 9 13 16v22Z" />
              <path d="M9 34V20c0-4 4-7 7-10 3 3 7 6 7 10v14" />
              <path d="M1 40h30" />
            </svg>
            <span>
              quran <i>bytes</i>
              <span className="brand-period">.</span>
            </span>
          </Link>
        ) : (
          <MotionLink
            to={isExploreSubmodule ? '/get-started' : '/'}
            id="header-back-home-link"
            whileHover={PILL_HOVER}
            whileTap={PILL_TAP}
            transition={APPLE_SNAPPY_SPRING}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#103727]/15 bg-white/85 px-4 text-sm font-medium text-[#103727] shadow-sm transition-colors hover:border-[#103727]/30 hover:bg-white"
          >
            <span aria-hidden="true">←</span>
            <span>{isExploreSubmodule ? 'Back to Explore' : 'Back to Home'}</span>
          </MotionLink>
        )}

        <nav className="main-nav flex shrink-0 flex-nowrap items-center gap-2 sm:gap-2.5" aria-label="Main navigation">
          {!isExploreRoute && (
            <MotionLink
              whileHover={PILL_HOVER}
              whileTap={PILL_TAP}
              transition={APPLE_SNAPPY_SPRING}
              className="nav-explore-btn inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#103727] px-4 text-sm font-medium text-[#FAF6EE] transition-colors hover:bg-[#17523e] sm:px-5"
              to="/get-started"
            >
              Explore
            </MotionLink>
          )}

          {authenticated ? (
            <div className="relative" ref={menuRef}>
              <motion.button
                type="button"
                id="header-user-menu-btn"
                whileHover={PILL_HOVER}
                whileTap={PILL_TAP}
                transition={APPLE_SNAPPY_SPRING}
                className="nav-user-pill inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#1B4332]/15 bg-white/80 px-3 py-1.5 text-sm font-medium leading-normal text-[#103727] shadow-sm transition-colors hover:bg-white sm:gap-2 sm:px-3.5"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span
                  className="nav-user-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
                <span className="max-w-[130px] truncate py-0.5 leading-normal sm:max-w-[220px]">
                  {displayName}
                </span>
                <svg
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-[#1B4332]/70 transition-transform duration-150',
                    menuOpen && 'rotate-180',
                  )}
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 7.5 10 12.5 15 7.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Account menu"
                    initial={{ opacity: 0, scale: 0.95, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.16, ease: APPLE_EASE }}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 top-[calc(100%+8px)] z-50 w-48 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-xl border border-[#d6d0c0] bg-[#fcf9f2] py-1.5 shadow-[0_14px_34px_-12px_rgba(15,61,46,0.22)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      id="menu-my-profile-btn"
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-[#171c18] transition-colors hover:bg-[#eef2e6] hover:text-[#0f3d2e]"
                      onClick={() => {
                        setMenuOpen(false)
                        navigate('/profile')
                      }}
                    >
                      <svg className="h-4 w-4 text-[#0f3d2e]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.6" />
                        <path
                          d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>My Profile</span>
                    </button>

                    <div className="my-1 border-t border-[#e2dccb]" />

                    <button
                      type="button"
                      role="menuitem"
                      id="menu-logout-btn"
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-[#8c3224] transition-colors hover:bg-[#f9ece9]"
                      onClick={() => {
                        setMenuOpen(false)
                        setConfirmLogoutOpen(true)
                      }}
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                          d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>Log out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <MotionLink
              whileHover={PILL_HOVER}
              whileTap={PILL_TAP}
              transition={APPLE_SNAPPY_SPRING}
              className="nav-login-btn inline-flex h-9 items-center justify-center rounded-full border border-[#1B4332]/25 bg-white/75 px-5 text-sm font-medium text-[#103727] transition-colors hover:border-[#1B4332]/45 hover:bg-white"
              to="/login"
            >
              Login
            </MotionLink>
          )}
        </nav>
      </header>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {confirmLogoutOpen && (
              <motion.div
                key="logout-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: APPLE_EASE }}
                className="fixed inset-0 z-[230] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="logout-modal-title"
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setConfirmLogoutOpen(false)
                  }
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={APPLE_SNAPPY_SPRING}
                  className="w-full max-w-md rounded-2xl border border-[#d6d0c0] bg-[#fcf9f2] p-6 shadow-[0_24px_60px_-20px_rgba(10,20,15,0.45)] sm:p-7"
                >
                  <h2
                    id="logout-modal-title"
                    className="font-serif text-2xl font-medium tracking-tight text-[#171c18]"
                  >
                    Sign out of Quran Bytes?
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#4e594d]">
                    You will need to sign in again to access your saved progress and profile.
                  </p>

                  <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <motion.button
                      type="button"
                      id="logout-cancel-btn"
                      whileHover={PILL_HOVER}
                      whileTap={PILL_TAP}
                      transition={APPLE_SNAPPY_SPRING}
                      onClick={() => setConfirmLogoutOpen(false)}
                      className="inline-flex items-center justify-center rounded-lg border border-[#c7c2b2] bg-white px-5 py-2.5 text-sm font-semibold text-[#171c18] transition-colors hover:border-[#0f3d2e] hover:text-[#0f3d2e]"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      type="button"
                      id="logout-confirm-btn"
                      whileHover={PILL_HOVER}
                      whileTap={PILL_TAP}
                      transition={APPLE_SNAPPY_SPRING}
                      onClick={handleConfirmLogout}
                      className="inline-flex items-center justify-center rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition-colors hover:bg-[#17523e]"
                    >
                      Sign out
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}

export default Header
