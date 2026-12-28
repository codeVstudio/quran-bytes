import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import SvgIcon from '@/components/shared/SvgIcon'
import appConfig from '@/configs/app.config'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import useAuth from '@/utils/hooks/useAuth'
import AuthShell from '../components/AuthShell'
import OAuthButtons from '../components/OAuthButtons'

const loginSchema = Yup.object({
  email: Yup.string().email('Enter a valid email address.').required('Email is required.'),
  password: Yup.string().required('Password is required.'),
})

export function LoginView() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { signIn, authenticated, user } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [requires2FA, setRequires2FA] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const redirectTarget = searchParams.get(REDIRECT_URL_KEY)
  const nextRoute =
    redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : appConfig.authenticatedEntryPath

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error') || searchParams.get('error')
    if (oauthErr) {
      setServerError(oauthErr)
      const cleaned = new URLSearchParams(searchParams)
      cleaned.delete('oauth_error')
      cleaned.delete('error')
      setSearchParams(cleaned, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const formik = useFormik({
    initialValues: { email: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setServerError(null)
      setSuccessMessage(null)

      if (requires2FA && totpCode.trim().length < 6) {
        setSubmitting(false)
        setServerError('Enter the 6-digit code from your authenticator app.')
        return
      }

      const result = await signIn({
        email: values.email,
        password: values.password,
        totp_code: requires2FA ? totpCode.trim() : undefined,
      })
      setSubmitting(false)

      if (result.requires2FA) {
        setRequires2FA(true)
        setServerError(null)
        return
      }

      if (!result.ok) {
        setServerError(result.error || 'Could not sign in.')
        return
      }

      setSuccessMessage('Welcome back! Redirecting to your learning paths…')
      navigate(nextRoute, { replace: true })
    },
  })

  if (authenticated) {
    const displayName = user.full_name || user.name
    return (
      <AuthShell
        kicker="Account Active"
        title={
          <>
            Welcome back, <em>{displayName}</em>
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

        {requires2FA && (
          <div className="auth-field">
            <label className="label" htmlFor="login-totp">
              Authenticator Code
            </label>
            <input
              id="login-totp"
              name="totp_code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
              className="tracking-[0.25em] font-semibold"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
            <p className="mt-1 text-xs text-[#545e52]">
              Enter the 6-digit verification code from your authenticator app.
            </p>
          </div>
        )}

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

        <button className="solid-button auth-submit-btn" type="submit" disabled={formik.isSubmitting}>
          <span>
            {formik.isSubmitting
              ? 'Signing in…'
              : requires2FA
                ? 'Verify & Login'
                : 'Login'}
          </span>
          {!formik.isSubmitting && <SvgIcon name="icon-arrow" />}
        </button>
      </form>

      {!requires2FA && (
        <OAuthButtons
          disabled={formik.isSubmitting}
          onRedirectStart={() => {
            setServerError(null)
            setSuccessMessage(null)
          }}
          onProviderError={(msg) => setServerError(msg)}
        />
      )}

      <p className="auth-footer-link">
        New to Quran Bytes? <Link to="/signup">Create an account</Link>
      </p>
    </AuthShell>
  )
}

export default LoginView
