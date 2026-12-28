import { useEffect, useState } from 'react'
import useAuth, { type OAuthProvidersStatus } from '@/utils/hooks/useAuth'

export interface OAuthButtonsProps {
  disabled?: boolean
  onProviderError: (message: string) => void
  onRedirectStart?: () => void
}

const GOOGLE_UNCONFIGURED_MESSAGE =
  'Google OAuth is not configured on this server yet. Please sign in with your email and password.'

export function OAuthButtons({ disabled, onProviderError, onRedirectStart }: OAuthButtonsProps) {
  const { fetchOAuthProviders, getOAuthRedirectUrl } = useAuth()
  const [providers, setProviders] = useState<OAuthProvidersStatus | null>(null)
  const [providersChecked, setProvidersChecked] = useState(false)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    let mounted = true
    void fetchOAuthProviders().then((result) => {
      if (!mounted) return
      if (result) {
        setProviders(result)
      }
      setProvidersChecked(true)
    })
    return () => {
      mounted = false
    }
  }, [fetchOAuthProviders])

  const handleGoogleOAuth = async () => {
    if (disabled || connecting) return
    onRedirectStart?.()

    if (providers && providers.google === false) {
      onProviderError(GOOGLE_UNCONFIGURED_MESSAGE)
      return
    }

    setConnecting(true)

    if (!providersChecked) {
      const checked = await fetchOAuthProviders()
      setProvidersChecked(true)
      if (checked) {
        setProviders(checked)
        if (!checked.google) {
          setConnecting(false)
          onProviderError(GOOGLE_UNCONFIGURED_MESSAGE)
          return
        }
      }
    }

    window.location.assign(getOAuthRedirectUrl())
  }

  const showUnconfiguredNotice = providers !== null && providers.google === false
  const busy = Boolean(disabled) || connecting

  return (
    <>
      <div className="auth-oauth-divider" role="separator">
        <span>or continue with</span>
      </div>

      <div className="auth-oauth-grid">
        <button
          type="button"
          id="oauth-google-btn"
          className="auth-oauth-btn w-full"
          disabled={busy}
          onClick={() => void handleGoogleOAuth()}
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
          <span>{connecting ? 'Connecting…' : 'Continue with Google'}</span>
        </button>
      </div>

      {showUnconfiguredNotice && (
        <p className="auth-oauth-note" role="status">
          Google OAuth is not configured on this server yet.
        </p>
      )}
    </>
  )
}

export default OAuthButtons
