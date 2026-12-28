import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import SvgIcon from '@/components/shared/SvgIcon'
import useAuth from '@/utils/hooks/useAuth'

function getInitials(fullName: string, email: string): string {
  const source = (fullName || email.split('@')[0] || 'R').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

function formatMemberSince(rawDate?: string | null): string | null {
  if (!rawDate) return null
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function ProfileView() {
  const navigate = useNavigate()
  const { user, fetchCurrentUser, signOut } = useAuth()
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let active = true
    setRefreshing(true)
    void fetchCurrentUser().finally(() => {
      if (active) setRefreshing(false)
    })
    return () => {
      active = false
    }
  }, [fetchCurrentUser])

  const displayName = (user.full_name || user.name || '').trim() || 'Reader'
  const initials = getInitials(user.full_name || '', user.email)
  const memberSince = formatMemberSince(user.created_at)

  let signInBadgeLabel: string | null = null
  if (user.auth_provider === 'google') {
    signInBadgeLabel = 'Google Account'
  } else if (user.auth_provider === 'email') {
    signInBadgeLabel = 'Email & Password'
  }

  const handleSignOut = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <SubpageLayout shellClassName="profile-shell">
      <nav className="subpage-breadcrumb" aria-label="Back navigation">
        <Link to="/get-started" className="back-link">
          <span aria-hidden="true">←</span> Back to Explore
        </Link>
      </nav>

      <div className="mx-auto w-full max-w-[600px] pb-16 pt-2">
        <section
          className="relative overflow-hidden rounded-2xl border border-[#d6d0c0] bg-[#fcf9f2] p-7 shadow-[0_18px_46px_-28px_rgba(15,61,46,0.28)] sm:p-10"
          aria-labelledby="profile-heading"
        >
          <svg
            className="pointer-events-none absolute right-5 top-5 h-10 w-10 text-[#c9c0a8] opacity-60"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            aria-hidden="true"
          >
            <use href="#icon-star" />
          </svg>

          <p className="label subpage-kicker">Account Profile</p>
          <h1
            id="profile-heading"
            className="mt-1 font-serif text-4xl font-medium tracking-tight text-[#171c18] sm:text-[42px]"
          >
            Your <em>account.</em>
          </h1>

          <div className="mt-7 flex items-center gap-5 border-b border-[#e2dccb] pb-6">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0f3d2e] font-serif text-2xl font-medium tracking-wide text-[#f6f1e7] shadow-sm"
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-serif text-2xl font-medium text-[#171c18]">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-sm text-[#4e594d]">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                Full Name
              </dt>
              <dd className="mt-1.5 text-[15px] font-medium text-[#171c18]">{displayName}</dd>
            </div>

            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                Email Address
              </dt>
              <dd className="mt-1.5 break-all text-[15px] font-medium text-[#171c18]">
                {user.email}
              </dd>
            </div>

            {signInBadgeLabel && (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                  Sign-In Method
                </dt>
                <dd className="mt-1.5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#c3ccb5] bg-[#eef2e6] px-3 py-1 text-xs font-semibold text-[#0f3d2e]">
                    {user.auth_provider === 'google' && (
                      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.39a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.98-4.3 2.98-7.36Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.23-2.51c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.59A9.99 9.99 0 0 0 12 22Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M6.4 13.91a6 6 0 0 1 0-3.82V7.5H3.06a9.99 9.99 0 0 0 0 9l3.34-2.59Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.97c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.98 14.7 2 12 2A9.99 9.99 0 0 0 3.06 7.5l3.34 2.59c.79-2.36 3-4.12 5.6-4.12Z"
                        />
                      </svg>
                    )}
                    <span>{signInBadgeLabel}</span>
                  </span>
                </dd>
              </div>
            )}

            {memberSince && (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                  Member Since
                </dt>
                <dd className="mt-1.5 text-[15px] font-medium text-[#171c18]">{memberSince}</dd>
              </div>
            )}
          </dl>

          {refreshing && (
            <p className="mt-5 text-xs text-[#6a7262]" role="status">
              Syncing latest profile details…
            </p>
          )}

          <div className="mt-8 flex flex-col gap-3 border-t border-[#e2dccb] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/get-started"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#c7c2b2] bg-white px-5 py-2.5 text-sm font-semibold text-[#171c18] transition hover:border-[#0f3d2e] hover:text-[#0f3d2e]"
            >
              <span>Explore Paths</span>
              <SvgIcon name="icon-arrow" />
            </Link>

            <button
              type="button"
              id="profile-signout-btn"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e]"
            >
              Sign Out
            </button>
          </div>
        </section>
      </div>
    </SubpageLayout>
  )
}

export default ProfileView
