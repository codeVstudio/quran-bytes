import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isExploreWorkspacePath } from '@/configs/app.config'
import useAuth from '@/utils/hooks/useAuth'
import { cn } from '@/utils/classNames'

export function Header() {
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { authenticated, user, signOut } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [dark, setDark] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false)

  const normalizedPath =
    location.pathname !== '/' ? location.pathname.replace(/\/+$/, '') : '/'
  const isHome = normalizedPath === '/'
  const isExploreRoute = normalizedPath === '/get-started' || normalizedPath === '/explore'
  const isWorkspaceRoute = isExploreWorkspacePath(normalizedPath)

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
    const header = headerRef.current
    if (!header) return

    let missionStart = 0
    let missionEnd = 0
    let headerHeight = 83
    let scheduled = false

    const update = () => {
      const y = window.scrollY
      setScrolled(!isHome || y > 25)
      setDark(
        isHome &&
          missionEnd > missionStart &&
          y + headerHeight >= missionStart &&
          y + headerHeight < missionEnd,
      )
      scheduled = false
    }

    const measure = () => {
      const mission = isHome ? document.getElementById('vision') : null
      const scrolledCss = parseFloat(
        getComputedStyle(header).getPropertyValue('--header-scrolled-h'),
      )
      headerHeight =
        Number.isFinite(scrolledCss) && scrolledCss > 0 ? scrolledCss : header.offsetHeight || 68

      if (mission) {
        const rect = mission.getBoundingClientRect()
        missionStart = rect.top + window.scrollY
        missionEnd = rect.bottom + window.scrollY
      } else {
        missionStart = 0
        missionEnd = 0
      }
      update()
    }

    const onScroll = () => {
      if (!scheduled) {
        scheduled = true
        window.requestAnimationFrame(update)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure, { passive: true })

    let ro: ResizeObserver | null = null
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(measure)
      ro.observe(document.body)
    }

    document.fonts?.ready.then(measure)
    window.addEventListener('load', measure, { once: true })
    measure()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
      window.removeEventListener('load', measure)
      ro?.disconnect()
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
          'site-header transition-all',
          (scrolled || !isHome) && 'is-scrolled bg-[#FAF6EE]/70 backdrop-blur-md border-b border-[#1B4332]/10',
          dark && 'is-dark',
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
          <Link
            to="/"
            id="header-back-home-link"
            className="inline-flex items-center gap-2 rounded-full border border-[#1B4332]/15 bg-white/60 px-3.5 py-1.5 text-sm font-medium text-[#1B4332] shadow-sm transition-all hover:bg-white hover:border-[#1B4332]/30"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        )}

        <nav className="main-nav" aria-label="Main navigation">
          {!isExploreRoute && (
            <Link
              className="nav-explore-btn inline-flex items-center justify-center rounded-full px-4 py-1.5 text-sm font-medium transition-all"
              to="/get-started"
            >
              Explore
            </Link>
          )}

          {authenticated ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                id="header-user-menu-btn"
                className="nav-user-pill inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#1B4332]/15 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-[#1B4332] shadow-sm transition-all hover:bg-white"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <span
                  className="nav-user-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
                <span className="max-w-[140px] truncate">{displayName}</span>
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
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 top-[calc(100%+8px)] z-50 w-48 overflow-hidden rounded-xl border border-[#d6d0c0] bg-[#fcf9f2] py-1.5 shadow-[0_14px_34px_-12px_rgba(15,61,46,0.22)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    id="menu-my-profile-btn"
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-[#171c18] transition hover:bg-[#eef2e6] hover:text-[#0f3d2e]"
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
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-[#8c3224] transition hover:bg-[#f9ece9]"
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
                </div>
              )}
            </div>
          ) : (
            <Link className="nav-login-btn" to="/login">
              Login
            </Link>
          )}
        </nav>
      </header>

      {confirmLogoutOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setConfirmLogoutOpen(false)
              }
            }}
          >
            <div className="w-full max-w-md rounded-2xl border border-[#d6d0c0] bg-[#fcf9f2] p-6 shadow-[0_24px_60px_-20px_rgba(10,20,15,0.45)] sm:p-7">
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
                <button
                  type="button"
                  id="logout-cancel-btn"
                  onClick={() => setConfirmLogoutOpen(false)}
                  className="inline-flex items-center justify-center rounded-lg border border-[#c7c2b2] bg-white px-5 py-2.5 text-sm font-semibold text-[#171c18] transition hover:border-[#0f3d2e] hover:text-[#0f3d2e]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  id="logout-confirm-btn"
                  onClick={handleConfirmLogout}
                  className="inline-flex items-center justify-center rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e]"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default Header
