import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import SvgIcon from '@/components/shared/SvgIcon'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import useAuth from '@/utils/hooks/useAuth'
import AuthShell from '../components/AuthShell'

const loginSchema = Yup.object({
  email: Yup.string().email('Enter a valid email address.').required('Email is required.'),
  password: Yup.string().required('Password is required.'),
})

export function LoginView() {
  const navigate = useNavigate()
  const { hash: locationHash } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { loginWithEmail, startOAuthLogin, completeOAuthHandoff, authenticated, user } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [oauthProvider, setOauthProvider] = useState<'google' | 'github' | null>(null)
  const handledOAuthRef = useRef<string | null>(null)

  const redirectTarget = searchParams.get(REDIRECT_URL_KEY)
  const nextRoute = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : '/get-started'

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error')
    if (oauthErr) {
      setServerError(oauthErr)
      const cleaned = new URLSearchParams(searchParams)
      cleaned.delete('oauth_error')
      setSearchParams(cleaned, { replace: true })
    }

    const activeHash = locationHash || window.location.hash
    if (activeHash.startsWith('#oauth_session=')) {
      const handoff = activeHash.slice('#oauth_session='.length)
      if (!handoff || handledOAuthRef.current === handoff) return
      handledOAuthRef.current = handoff
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      setOauthProvider('google')
      void completeOAuthHandoff(handoff).then((res) => {
        setOauthProvider(null)
        if (!res.ok) {
          setServerError(res.error || 'OAuth verification failed.')
          return
        }
        setSuccessMessage('Signed in successfully. Redirecting…')
        navigate(res.redirect && res.redirect.startsWith('/') ? res.redirect : '/get-started', {
          replace: true,
        })
      })
    }
  }, [completeOAuthHandoff, locationHash, navigate, searchParams, setSearchParams])

  const formik = useFormik({
    initialValues: { email: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      if (oauthProvider) return
      setServerError(null)
      setSuccessMessage(null)
      const result = await loginWithEmail(values)
      setSubmitting(false)
      if (!result.ok) {
        setServerError(result.error || 'Could not sign in.')
        return
      }
      setSuccessMessage('Welcome back! Redirecting to your learning paths…')
      navigate(nextRoute, { replace: true })
    },
  })

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (formik.isSubmitting || oauthProvider) return
    setServerError(null)
    setSuccessMessage(null)
    setOauthProvider(provider)
    const res = await startOAuthLogin(provider, nextRoute)
    if (!res.ok) {
      setOauthProvider(null)
      setServerError(res.error || `Could not sign in with ${provider}.`)
    }
  }

  if (authenticated) {
    return (
      <AuthShell
        kicker="Account Active"
        title={
          <>
            Welcome back, <em>{user.name}</em>
          </>
        }
        subtitle={`Signed in as ${user.email}. Your bookmarked ayahs and study preferences stay synced here.`}
      >
        <div className="auth-logged-in-actions">
          <Link to="/get-started" className="solid-button auth-submit-btn">
            <span>Continue to Explore Paths</span>
            <SvgIcon name="icon-arrow" />
          </Link>
        </div>
      </AuthShell>
    )
  }

  const busy = formik.isSubmitting || oauthProvider !== null

  return (
    <AuthShell
      kicker="Account Access"
      title={
        <>
          Welcome <em>back.</em>
        </>
      }
      subtitle="Sign in to keep your bookmarks, reading progress, and learning preferences."
    >
      <form className="auth-form" onSubmit={formik.handleSubmit} noValidate>
        <div className="auth-field">
          <label className="label" htmlFor="login-email">
            Email Address
          </label>
          <div className="auth-input-icon-wrap">
            <svg className="auth-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            />
          </div>
          {formik.touched.email && formik.errors.email && (
            <p className="auth-field-error" role="alert">
              {formik.errors.email}
            </p>
          )}
        </div>

        <div className="auth-field">
          <div className="auth-field-row">
            <label className="label" htmlFor="login-password">
              Password
            </label>
            <Link to="/forgot-password" className="auth-inline-link">
              Forgot Password?
            </Link>
          </div>
          <div className="auth-password-wrap auth-input-icon-wrap">
            <svg className="auth-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8.5 11V7.5a3.5 3.5 0 1 1 7 0V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            />
            <button
              type="button"
              className="auth-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M3 3l18 18M10.6 10.6a2.6 2.6 0 0 0 2.8 2.8M9.4 5.3A9.6 9.6 0 0 1 12 5c5.5 0 9 7 9 7a16.5 16.5 0 0 1-3.1 4.1M6.3 7.5A16.5 16.5 0 0 0 3 12s3.5 7 9 7c1.6 0 3-.4 4.2-1"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
          {formik.touched.password && formik.errors.password && (
            <p className="auth-field-error" role="alert">
              {formik.errors.password}
            </p>
          )}
        </div>

        {serverError && (
          <p className="auth-alert" role="alert">
            {serverError}
          </p>
        )}

        {successMessage && (
          <p className="auth-success-alert" role="status">
            {successMessage}
          </p>
        )}

        <button className="solid-button auth-submit-btn" type="submit" disabled={busy}>
          <span>{formik.isSubmitting ? 'Signing in…' : 'Login'}</span>
          {!formik.isSubmitting && <SvgIcon name="icon-arrow" />}
        </button>
      </form>

      <div className="auth-oauth-divider" role="separator">
        <span>or continue with</span>
      </div>

      <div className="auth-oauth-grid">
        <button
          type="button"
          id="oauth-google-btn"
          className="auth-oauth-btn"
          disabled={busy}
          onClick={() => void handleOAuth('google')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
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
          <span>{oauthProvider === 'google' ? 'Connecting…' : 'Continue with Google'}</span>
        </button>

        <button
          type="button"
          id="oauth-github-btn"
          className="auth-oauth-btn"
          disabled={busy}
          onClick={() => void handleOAuth('github')}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.86 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.05-.01-1.91-2.51.47-3.16-.63-3.36-1.2-.11-.3-.6-1.2-1.03-1.45-.35-.19-.85-.67-.01-.68.79-.01 1.36.75 1.55 1.06.91 1.56 2.36 1.12 2.94.85.09-.67.35-1.12.64-1.38-2.23-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.83c.85 0 1.7.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.76 0 3.94-2.34 4.81-4.57 5.07.36.32.68.93.68 1.88 0 1.36-.01 2.45-.01 2.79 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z"
            />
          </svg>
          <span>{oauthProvider === 'github' ? 'Connecting…' : 'Continue with GitHub'}</span>
        </button>
      </div>

      <p className="auth-footer-link">
        New to Quran Bytes? <Link to="/signup">Create an account</Link>
      </p>
    </AuthShell>
  )
}

export default LoginView
