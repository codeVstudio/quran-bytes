import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import SvgIcon from '@/components/shared/SvgIcon'
import { useAppSelector } from '@/store/hook'
import { cn } from '@/utils/classNames'
import useAuth from '@/utils/hooks/useAuth'

type ProfileTab = 'profile' | 'security' | 'activity'

const LANGUAGE_OPTIONS = ['English', 'Arabic', 'Urdu', 'Tamil', 'Hindi', 'French', 'Malay']

const LEARNING_GOAL_OPTIONS = [
  'Daily Reading & Reflection',
  'Understanding Meanings & Tafsir',
  'Hifz / Memorization',
  'Learning Tajweed',
  'Daily Duas & Sunnah',
]

const READING_LEVEL_OPTIONS = [
  'Beginner (Learning Arabic Script)',
  'Intermediate (Reading with Translation)',
  'Fluent Reader',
  'Advanced Student',
]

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
  const { user, fetchCurrentUser, updateProfile, setup2FA, verify2FA, disable2FA } = useAuth()
  const study = useAppSelector((state) => state.study)

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile')
  const [refreshing, setRefreshing] = useState(false)

  // Profile form state
  const [fullName, setFullName] = useState(user.full_name || user.name || '')
  const [city, setCity] = useState(user.city || '')
  const [country, setCountry] = useState(user.country || '')
  const [languagePref, setLanguagePref] = useState(user.language_pref || 'English')
  const [learningGoal, setLearningGoal] = useState(
    user.learning_goal || 'Daily Reading & Reflection',
  )
  const [readingLevel, setReadingLevel] = useState(
    user.reading_level || 'Intermediate (Reading with Translation)',
  )
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileNotice, setProfileNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  // 2FA state
  const [twoFASetupLoading, setTwoFASetupLoading] = useState(false)
  const [twoFASetupData, setTwoFASetupData] = useState<{
    otpauth_url: string
    secret: string
  } | null>(null)
  const [totpCode, setTotpCode] = useState('')
  const [disableCode, setDisableCode] = useState('')
  const [showDisableForm, setShowDisableForm] = useState(false)
  const [twoFABusy, setTwoFABusy] = useState(false)
  const [twoFANotice, setTwoFANotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    let active = true
    setRefreshing(true)
    void fetchCurrentUser()
      .then((fresh) => {
        if (!active || !fresh) return
        setFullName(fresh.full_name || fresh.name || '')
        setCity(fresh.city || '')
        setCountry(fresh.country || '')
        setLanguagePref(fresh.language_pref || 'English')
        setLearningGoal(fresh.learning_goal || 'Daily Reading & Reflection')
        setReadingLevel(fresh.reading_level || 'Intermediate (Reading with Translation)')
      })
      .finally(() => {
        if (active) setRefreshing(false)
      })
    return () => {
      active = false
    }
  }, [fetchCurrentUser])

  const displayName = (user.full_name || user.name || '').trim() || 'Reader'
  const initials = getInitials(user.full_name || '', user.email)
  const memberSince = formatMemberSince(user.created_at)
  const isGoogleAccount = user.auth_provider === 'google'
  const signInBadgeLabel = isGoogleAccount ? 'Google Account' : 'Email & Password'
  const totalBookmarks = study.bookmarkedAyahs.length + study.bookmarkedEntries.length

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileNotice(null)
    const trimmedName = fullName.trim()
    if (!trimmedName || trimmedName.length < 2) {
      setProfileNotice({ type: 'error', text: 'Please enter a valid full name.' })
      return
    }
    setSavingProfile(true)
    const res = await updateProfile({
      full_name: trimmedName,
      city: city.trim() || null,
      country: country.trim() || null,
      language_pref: languagePref,
      learning_goal: learningGoal,
      reading_level: readingLevel,
    })
    setSavingProfile(false)
    if (!res.ok) {
      setProfileNotice({ type: 'error', text: res.error || 'Could not save profile changes.' })
      return
    }
    setProfileNotice({ type: 'success', text: 'Profile and learning preferences saved.' })
  }

  const handleStart2FASetup = async () => {
    setTwoFANotice(null)
    setTwoFASetupLoading(true)
    const res = await setup2FA()
    setTwoFASetupLoading(false)
    if (!res.ok || !res.otpauth_url || !res.secret) {
      setTwoFANotice({
        type: 'error',
        text: res.error || 'Could not initialize 2-Step Authenticator.',
      })
      return
    }
    setTwoFASetupData({ otpauth_url: res.otpauth_url, secret: res.secret })
    setTotpCode('')
  }

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setTwoFANotice(null)
    if (totpCode.trim().length < 6) {
      setTwoFANotice({ type: 'error', text: 'Enter the 6-digit code from your authenticator app.' })
      return
    }
    setTwoFABusy(true)
    const res = await verify2FA(totpCode)
    setTwoFABusy(false)
    if (!res.ok) {
      setTwoFANotice({ type: 'error', text: res.error || 'Verification failed. Check the code.' })
      return
    }
    setTwoFASetupData(null)
    setTotpCode('')
    setTwoFANotice({ type: 'success', text: 'Two-factor authentication is now enabled.' })
  }

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setTwoFANotice(null)
    if (disableCode.trim().length < 6) {
      setTwoFANotice({ type: 'error', text: 'Enter your current 6-digit authenticator code.' })
      return
    }
    setTwoFABusy(true)
    const res = await disable2FA(disableCode)
    setTwoFABusy(false)
    if (!res.ok) {
      setTwoFANotice({ type: 'error', text: res.error || 'Could not disable 2FA.' })
      return
    }
    setShowDisableForm(false)
    setDisableCode('')
    setTwoFANotice({ type: 'success', text: 'Two-factor authentication has been disabled.' })
  }

  const tabs: Array<{ id: ProfileTab; label: string; shortLabel: string }> = [
    { id: 'profile', label: 'Profile & Preferences', shortLabel: 'Profile' },
    { id: 'security', label: 'Security & 2FA', shortLabel: 'Security' },
    { id: 'activity', label: 'Reading & Activity', shortLabel: 'Activity' },
  ]

  return (
    <SubpageLayout shellClassName="profile-shell">
      <nav className="subpage-breadcrumb" aria-label="Back navigation">
        <Link to="/get-started" className="back-link">
          <span aria-hidden="true">←</span> Back to Explore
        </Link>
      </nav>

      <div className="mx-auto w-full max-w-[1040px] pb-16 pt-1">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Left Sidebar (Desktop) / Horizontal Tabs (Mobile) */}
          <aside className="rounded-2xl border border-[#d6d0c0] bg-[#fcf9f2] p-5 shadow-[0_14px_34px_-24px_rgba(15,61,46,0.22)] lg:h-fit lg:p-6">
            <div className="flex items-center gap-3.5 border-b border-[#e2dccb] pb-4 lg:flex-col lg:items-start lg:gap-3 lg:pb-5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0f3d2e] font-serif text-lg font-medium tracking-wide text-[#f6f1e7] lg:h-14 lg:w-14 lg:text-xl"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-xl font-medium text-[#171c18]">
                  {displayName}
                </p>
                <p className="truncate text-xs text-[#545e52]">{user.email}</p>
              </div>
            </div>

            <nav
              className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:mt-5 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0"
              aria-label="Profile sections"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    id={`profile-tab-${tab.id}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition lg:w-full lg:text-[13px]',
                      active
                        ? 'bg-[#0f3d2e] text-[#f6f1e7]'
                        : 'text-[#394238] hover:bg-[#eef2e6] hover:text-[#0f3d2e]',
                    )}
                  >
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* Main Content Panel */}
          <section className="relative overflow-hidden rounded-2xl border border-[#d6d0c0] bg-[#fcf9f2] p-6 shadow-[0_18px_46px_-28px_rgba(15,61,46,0.28)] sm:p-8 lg:p-9">
            <svg
              className="pointer-events-none absolute right-5 top-5 h-10 w-10 text-[#c9c0a8] opacity-55"
              viewBox="0 0 40 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              aria-hidden="true"
            >
              <use href="#icon-star" />
            </svg>

            {activeTab === 'profile' && (
              <div>
                <p className="label subpage-kicker">Profile &amp; Learning Preferences</p>
                <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[#171c18] sm:text-4xl">
                  Personalize your <em>journey.</em>
                </h1>
                <p className="mt-1.5 text-sm text-[#4e594d]">
                  Keep your details and study preferences up to date across sessions.
                </p>

                <form className="mt-7 space-y-5" onSubmit={(e) => void handleSaveProfile(e)}>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-full-name"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Full Name
                      </label>
                      <input
                        id="profile-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-email"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Email Address
                      </label>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e0dacb] bg-[#f4efe3] px-3.5 py-2.5">
                        <span
                          id="profile-email"
                          className="truncate text-sm font-medium text-[#3f493e]"
                        >
                          {user.email}
                        </span>
                        <span className="shrink-0 rounded-full border border-[#c3ccb5] bg-[#eef2e6] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0f3d2e]">
                          {signInBadgeLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-city"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        City
                      </label>
                      <input
                        id="profile-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Bengaluru"
                        className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-country"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Country
                      </label>
                      <input
                        id="profile-country"
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        placeholder="e.g. India"
                        className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-language"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Preferred Translation Language
                      </label>
                      <select
                        id="profile-language"
                        value={languagePref}
                        onChange={(e) => setLanguagePref(e.target.value)}
                        className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                      >
                        {LANGUAGE_OPTIONS.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-reading-level"
                        className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Current Reading Level
                      </label>
                      <select
                        id="profile-reading-level"
                        value={readingLevel}
                        onChange={(e) => setReadingLevel(e.target.value)}
                        className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                      >
                        {READING_LEVEL_OPTIONS.map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-goal"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                    >
                      Primary Learning Goal
                    </label>
                    <select
                      id="profile-goal"
                      value={learningGoal}
                      onChange={(e) => setLearningGoal(e.target.value)}
                      className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm text-[#171c18] outline-none transition focus:border-[#0f3d2e] focus:ring-2 focus:ring-[#0f3d2e]/10"
                    >
                      {LEARNING_GOAL_OPTIONS.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </select>
                  </div>

                  {profileNotice && (
                    <p
                      role={profileNotice.type === 'error' ? 'alert' : 'status'}
                      className={
                        profileNotice.type === 'error'
                          ? 'auth-alert'
                          : 'auth-success-alert'
                      }
                    >
                      {profileNotice.text}
                    </p>
                  )}

                  {refreshing && (
                    <p className="text-xs text-[#6a7262]" role="status">
                      Syncing latest profile details…
                    </p>
                  )}

                  <div className="border-t border-[#e2dccb] pt-5">
                    <button
                      type="submit"
                      id="profile-save-btn"
                      disabled={savingProfile}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f3d2e] px-6 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e] disabled:opacity-65"
                    >
                      <span>{savingProfile ? 'Saving Changes…' : 'Save Profile Changes'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'security' && (
              <div>
                <p className="label subpage-kicker">Security &amp; 2-Step Authenticator</p>
                <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[#171c18] sm:text-4xl">
                  Account <em>security.</em>
                </h1>
                <p className="mt-1.5 text-sm text-[#4e594d]">
                  Review your sign-in method and protect your account with Google Authenticator.
                </p>

                <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-[#e0dacb] bg-[#f7f3ea] p-5 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                      Sign-In Method
                    </dt>
                    <dd className="mt-1.5">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#c3ccb5] bg-[#eef2e6] px-3 py-1 text-xs font-semibold text-[#0f3d2e]">
                        {signInBadgeLabel}
                      </span>
                    </dd>
                  </div>
                  {memberSince && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                        Account Created
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-[#171c18]">{memberSince}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6 rounded-xl border border-[#d6d0c0] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-xl font-medium text-[#171c18]">
                        Two-Factor Authentication (2FA)
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[#545e52]">
                        Add an extra layer of protection with a 6-digit code from an authenticator
                        app.
                      </p>
                    </div>
                    {user.is_2fa_enabled && (
                      <span
                        id="badge-2fa-enabled"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#9fc2b0] bg-[#e6f3ec] px-3 py-1 text-xs font-semibold text-[#0f3d2e]"
                      >
                        <span className="h-2 w-2 rounded-full bg-[#0f3d2e]" aria-hidden="true" />
                        2FA Enabled
                      </span>
                    )}
                  </div>

                  {!user.is_2fa_enabled && !twoFASetupData && (
                    <div className="mt-5">
                      <button
                        type="button"
                        id="btn-enable-2fa"
                        disabled={twoFASetupLoading}
                        onClick={() => void handleStart2FASetup()}
                        className="inline-flex items-center justify-center rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e] disabled:opacity-65"
                      >
                        {twoFASetupLoading ? 'Preparing Setup…' : 'Enable 2-Step Authenticator'}
                      </button>
                    </div>
                  )}

                  {!user.is_2fa_enabled && twoFASetupData && (
                    <form className="mt-5 space-y-4 border-t border-[#e7e2d5] pt-5" onSubmit={(e) => void handleVerify2FA(e)}>
                      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(twoFASetupData.otpauth_url)}`}
                          alt="Two-factor authentication QR code"
                          width={180}
                          height={180}
                          className="h-[180px] w-[180px] shrink-0 rounded-lg border border-[#d6d0c0] bg-white p-2"
                        />
                        <div className="min-w-0 space-y-2">
                          <p className="text-sm font-medium text-[#171c18]">
                            1. Scan this QR code in Google Authenticator or Authy.
                          </p>
                          <p className="text-xs text-[#545e52]">
                            Or enter this setup key manually:
                          </p>
                          <code
                            id="twofa-secret-key"
                            className="block break-all rounded-md border border-[#d6d0c0] bg-[#f7f3ea] px-3 py-2 text-xs font-semibold tracking-wider text-[#0f3d2e]"
                          >
                            {twoFASetupData.secret}
                          </code>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <label
                            htmlFor="twofa-verify-code"
                            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                          >
                            2. Enter 6-Digit Verification Code
                          </label>
                          <input
                            id="twofa-verify-code"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="123456"
                            value={totpCode}
                            onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            className="w-full rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm font-semibold tracking-[0.25em] text-[#171c18] outline-none transition focus:border-[#0f3d2e]"
                          />
                        </div>
                        <button
                          type="submit"
                          id="btn-verify-2fa"
                          disabled={twoFABusy}
                          className="inline-flex items-center justify-center rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e] disabled:opacity-65"
                        >
                          {twoFABusy ? 'Verifying…' : 'Verify & Activate'}
                        </button>
                      </div>
                    </form>
                  )}

                  {user.is_2fa_enabled && !showDisableForm && (
                    <div className="mt-5">
                      <button
                        type="button"
                        id="btn-show-disable-2fa"
                        onClick={() => {
                          setTwoFANotice(null)
                          setShowDisableForm(true)
                        }}
                        className="inline-flex items-center justify-center rounded-lg border border-[#d0b6af] bg-white px-4 py-2 text-xs font-semibold text-[#8c3224] transition hover:bg-[#f9ece9]"
                      >
                        Disable 2FA
                      </button>
                    </div>
                  )}

                  {user.is_2fa_enabled && showDisableForm && (
                    <form
                      className="mt-5 space-y-3 border-t border-[#e7e2d5] pt-5"
                      onSubmit={(e) => void handleDisable2FA(e)}
                    >
                      <label
                        htmlFor="twofa-disable-code"
                        className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#545e52]"
                      >
                        Enter 6-Digit Code to Disable 2FA
                      </label>
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          id="twofa-disable-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          value={disableCode}
                          onChange={(e) =>
                            setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          className="flex-1 rounded-lg border border-[#cec8b8] bg-white px-3.5 py-2.5 text-sm font-semibold tracking-[0.25em] text-[#171c18] outline-none transition focus:border-[#0f3d2e]"
                        />
                        <button
                          type="submit"
                          id="btn-confirm-disable-2fa"
                          disabled={twoFABusy}
                          className="inline-flex items-center justify-center rounded-lg bg-[#8c3224] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#73281c] disabled:opacity-65"
                        >
                          {twoFABusy ? 'Disabling…' : 'Confirm Disable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDisableForm(false)
                            setDisableCode('')
                          }}
                          className="inline-flex items-center justify-center rounded-lg border border-[#c7c2b2] bg-white px-4 py-2.5 text-sm font-semibold text-[#171c18]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {twoFANotice && (
                    <p
                      role={twoFANotice.type === 'error' ? 'alert' : 'status'}
                      className={cn(
                        'mt-4',
                        twoFANotice.type === 'error' ? 'auth-alert' : 'auth-success-alert',
                      )}
                    >
                      {twoFANotice.text}
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'activity' && (
              <div>
                <p className="label subpage-kicker">Reading &amp; Activity Overview</p>
                <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[#171c18] sm:text-4xl">
                  Your <em>progress.</em>
                </h1>
                <p className="mt-1.5 text-sm text-[#4e594d]">
                  A snapshot of your reading activity. Cloud syncing across devices is coming soon.
                </p>

                <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#d6d0c0] bg-white p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                      Saved Bookmarks
                    </p>
                    <p className="mt-2 font-serif text-3xl font-medium text-[#0f3d2e]">
                      {totalBookmarks}
                    </p>
                    <p className="mt-1 text-xs text-[#545e52]">
                      Ayahs &amp; Dua/Hadith saved on this device
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#d6d0c0] bg-white p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                      Current Surah Progress
                    </p>
                    <p className="mt-2 font-serif text-3xl font-medium text-[#0f3d2e]">
                      Surah {study.lastReadSurah}
                    </p>
                    <p className="mt-1 text-xs text-[#545e52]">
                      Most recently opened chapter in reader
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#d6d0c0] bg-white p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
                      AI Assistant History
                    </p>
                    <p className="mt-2 font-serif text-2xl font-medium text-[#0f3d2e]">
                      Coming soon
                    </p>
                    <p className="mt-1 text-xs text-[#545e52]">
                      Cloud conversation history will appear here
                    </p>
                  </div>
                </div>

                <div className="mt-7 border-t border-[#e2dccb] pt-5">
                  <Link
                    to="/get-started"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f3d2e] px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition hover:bg-[#17523e]"
                  >
                    <span>Continue Exploring</span>
                    <SvgIcon name="icon-arrow" />
                  </Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </SubpageLayout>
  )
}

export default ProfileView
