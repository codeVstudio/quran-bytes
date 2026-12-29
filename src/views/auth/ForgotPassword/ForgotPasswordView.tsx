import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFormik } from 'formik'
import * as Yup from 'yup'
import SvgIcon from '@/components/shared/SvgIcon'
import useAuth from '@/utils/hooks/useAuth'
import AuthShell from '../components/AuthShell'

const emailStepSchema = Yup.object({
  email: Yup.string().email('Enter a valid email address.').required('Email is required.'),
})

const resetStepSchema = Yup.object({
  newPassword: Yup.string()
    .min(8, 'New password must be at least 8 characters.')
    .required('New password is required.'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords do not match.')
    .required('Please confirm your new password.'),
})

export function ForgotPasswordView() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { requestPasswordReset, resetAccountPassword } = useAuth()
  const redirectTimerRef = useRef<number | null>(null)

  const urlToken = (searchParams.get('token') || '').trim()
  const hasToken = urlToken.length > 0

  const [sentEmail, setSentEmail] = useState<string | null>(null)
  const [resetDone, setResetDone] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    setErrorMessage(null)
    if (!hasToken) {
      setResetDone(false)
    }
  }, [hasToken])

  const emailFormik = useFormik({
    initialValues: { email: '' },
    validationSchema: emailStepSchema,
    onSubmit: async ({ email }, { setSubmitting }) => {
      setErrorMessage(null)
      const normalized = email.trim().toLowerCase()
      const res = await requestPasswordReset(normalized)
      setSubmitting(false)
      if (!res.ok) {
        setErrorMessage(res.error || 'No account found with this email address.')
        return
      }
      setSentEmail(normalized)
    },
  })

  const resetFormik = useFormik({
    initialValues: { newPassword: '', confirmPassword: '' },
    validationSchema: resetStepSchema,
    onSubmit: async ({ newPassword }, { setSubmitting }) => {
      setErrorMessage(null)
      const res = await resetAccountPassword({
        token: urlToken,
        new_password: newPassword,
      })
      setSubmitting(false)
      if (!res.ok) {
        setErrorMessage(res.error || 'This reset link is invalid or has expired.')
        return
      }
      setResetDone(true)
      redirectTimerRef.current = window.setTimeout(() => {
        navigate('/login', { replace: true })
      }, 2000)
    },
  })

  const handleRequestNewLink = () => {
    setErrorMessage(null)
    setSentEmail(null)
    setResetDone(false)
    const next = new URLSearchParams(searchParams)
    next.delete('token')
    setSearchParams(next, { replace: true })
  }

  return (
    <AuthShell
      kicker="Password Recovery"
      title={
        <>
          Reset your <em>password.</em>
        </>
      }
      subtitle={
        hasToken
          ? 'Enter and confirm your new password to finish recovering your account.'
          : 'Enter your registered email address and we will send you a secure password reset link.'
      }
    >
      {/* Step 1: Request reset link (no ?token=) */}
      {!hasToken && !sentEmail && (
        <form className="auth-form" onSubmit={emailFormik.handleSubmit} noValidate>
          <div className="auth-field">
            <label className="label" htmlFor="recovery-email">
              Enter your registered email address
            </label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={emailFormik.values.email}
              onChange={emailFormik.handleChange}
              onBlur={emailFormik.handleBlur}
            />
            {emailFormik.touched.email && emailFormik.errors.email && (
              <p className="auth-field-error" role="alert">
                {emailFormik.errors.email}
              </p>
            )}
          </div>

          {errorMessage && (
            <p className="auth-alert" role="alert">
              {errorMessage}
            </p>
          )}

          <button
            className="solid-button auth-submit-btn"
            type="submit"
            disabled={emailFormik.isSubmitting}
          >
            <span>{emailFormik.isSubmitting ? 'Sending Reset Link…' : 'Send Reset Link'}</span>
            {!emailFormik.isSubmitting && <SvgIcon name="icon-arrow" />}
          </button>
        </form>
      )}

      {/* Step 1 confirmation */}
      {!hasToken && sentEmail && (
        <div className="auth-success-box" role="status">
          <p className="auth-success-alert">
            We&apos;ve sent a password reset link to <strong>{sentEmail}</strong>. Please check your
            inbox (and spam folder) and click the link within 15 minutes.
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link to="/login" className="solid-button auth-submit-btn">
              <span>Return to Login</span>
              <SvgIcon name="icon-arrow" />
            </Link>
            <button
              type="button"
              id="recovery-try-another-btn"
              onClick={() => {
                setSentEmail(null)
                setErrorMessage(null)
              }}
              className="auth-inline-link self-center text-xs"
            >
              Use a different email address
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Token-verified new password form (?token=...) */}
      {hasToken && !resetDone && (
        <form className="auth-form" onSubmit={resetFormik.handleSubmit} noValidate>
          <div className="auth-field">
            <label className="label" htmlFor="reset-password">
              New Password
            </label>
            <div className="auth-password-wrap auth-input-icon-wrap">
              <svg className="auth-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8.5 11V7.5a3.5 3.5 0 1 1 7 0V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                id="reset-password"
                name="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={resetFormik.values.newPassword}
                onChange={resetFormik.handleChange}
                onBlur={resetFormik.handleBlur}
              />
              <button
                type="button"
                id="toggle-new-password"
                className="auth-eye-btn"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                aria-pressed={showNewPassword}
              >
                {showNewPassword ? (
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
            {resetFormik.touched.newPassword && resetFormik.errors.newPassword && (
              <p className="auth-field-error" role="alert">
                {resetFormik.errors.newPassword}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label className="label" htmlFor="reset-confirm">
              Confirm New Password
            </label>
            <div className="auth-password-wrap auth-input-icon-wrap">
              <svg className="auth-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8.5 11V7.5a3.5 3.5 0 1 1 7 0V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                id="reset-confirm"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={resetFormik.values.confirmPassword}
                onChange={resetFormik.handleChange}
                onBlur={resetFormik.handleBlur}
              />
              <button
                type="button"
                id="toggle-confirm-password"
                className="auth-eye-btn"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? (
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
            {resetFormik.touched.confirmPassword && resetFormik.errors.confirmPassword && (
              <p className="auth-field-error" role="alert">
                {resetFormik.errors.confirmPassword}
              </p>
            )}
          </div>

          {errorMessage && (
            <div className="space-y-3">
              <p className="auth-alert" role="alert">
                {errorMessage}
              </p>
              <button
                type="button"
                id="request-new-link-btn"
                onClick={handleRequestNewLink}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#1B4332]/25 bg-white px-4 text-xs font-semibold text-[#103727] transition hover:border-[#1B4332]/45 hover:bg-[#f7f3ea]"
              >
                Request a New Reset Link
              </button>
            </div>
          )}

          <button
            className="solid-button auth-submit-btn"
            type="submit"
            disabled={resetFormik.isSubmitting}
          >
            <span>{resetFormik.isSubmitting ? 'Updating Password…' : 'Update Password'}</span>
            {!resetFormik.isSubmitting && <SvgIcon name="icon-arrow" />}
          </button>
        </form>
      )}

      {/* Step 2 success */}
      {hasToken && resetDone && (
        <div className="auth-success-box" role="status">
          <p className="auth-success-alert">
            Password updated successfully! Redirecting you to login…
          </p>
          <Link to="/login" className="solid-button auth-submit-btn mt-4">
            <span>Go to Login</span>
            <SvgIcon name="icon-arrow" />
          </Link>
        </div>
      )}

      <p className="auth-footer-link">
        Remembered your password? <Link to="/login">Back to Login</Link>
      </p>
    </AuthShell>
  )
}

export default ForgotPasswordView
