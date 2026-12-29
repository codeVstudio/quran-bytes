import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import SvgIcon from '@/components/shared/SvgIcon'
import appConfig from '@/configs/app.config'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import useAuth from '@/utils/hooks/useAuth'
import AuthShell from '../components/AuthShell'

export function OAuthCallbackView() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { completeOAuthCallback } = useAuth()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const handledTokenRef = useRef<string | null>(null)

  useEffect(() => {
    const oauthError =
      searchParams.get('oauth_error') || searchParams.get('error') || searchParams.get('message')
    const token = searchParams.get('token') || searchParams.get('access_token')
    const emailParam = searchParams.get('email') || undefined
    const fullNameParam =
      searchParams.get('full_name') || searchParams.get('name') || undefined
    const redirectParam = searchParams.get(REDIRECT_URL_KEY) || searchParams.get('redirect')
    const targetRoute =
      redirectParam && redirectParam.startsWith('/')
        ? redirectParam
        : appConfig.authenticatedEntryPath

    if (oauthError && !token) {
      setErrorMessage(oauthError)
      return
    }

    if (!token) {
      setErrorMessage('No authentication token was provided in the callback URL.')
      return
    }

    if (handledTokenRef.current === token) return
    handledTokenRef.current = token

    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/auth/callback')
    }

    void completeOAuthCallback(token, {
      email: emailParam,
      full_name: fullNameParam,
    }).then((res) => {
      if (!res.ok) {
        setErrorMessage(res.error || 'Could not complete sign in. Please try again.')
        return
      }
      navigate(targetRoute, { replace: true })
    })
  }, [completeOAuthCallback, navigate, searchParams])

  return (
    <AuthShell
      kicker="Account Verification"
      title={
        errorMessage ? (
          <>
            Sign in <em>interrupted.</em>
          </>
        ) : (
          <>
            Completing <em>sign in.</em>
          </>
        )
      }
      subtitle={
        errorMessage
          ? 'We could not finalize your authentication session.'
          : 'Verifying your account session with Quran Bytes and preparing your study space…'
      }
    >
      {errorMessage ? (
        <div className="auth-success-box">
          <p className="auth-alert" role="alert">
            {errorMessage}
          </p>
          <Link to="/login" className="solid-button auth-submit-btn">
            <span>Return to Login</span>
            <SvgIcon name="icon-arrow" />
          </Link>
        </div>
      ) : (
        <div className="auth-callback-status" role="status" aria-live="polite">
          <span className="state-spinner" aria-hidden="true" />
          <span>Signing you in…</span>
        </div>
      )}
    </AuthShell>
  )
}

export default OAuthCallbackView
