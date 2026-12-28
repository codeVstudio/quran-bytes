import { useEffect, useState } from 'react'
import useAuth, { type OAuthProvidersStatus } from '@/utils/hooks/useAuth'

export interface OAuthButtonsProps {
  disabled?: boolean
  onProviderError: (message: string) => void
  onRedirectStart?: () => void
}

function formatUnconfiguredMessage(provider: 'google' | 'github'): string {
  const label = provider === 'google' ? 'Google' : 'GitHub'
  return `${label} OAuth is not configured on this server yet. Please sign in with your email and password.`
}

export function OAuthButtons({ disabled, onProviderError, onRedirectStart }: OAuthButtonsProps) {
  const { fetchOAuthProviders, getOAuthRedirectUrl } = useAuth()
  const [providers, setProviders] = useState<OAuthProvidersStatus | null>(null)
  const [providersChecked, setProvidersChecked] = useState(false)
  const [activeProvider, setActiveProvider] = useState<'google' | 'github' | null>(null)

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

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (disabled || activeProvider) return
    onRedirectStart?.()

    if (providers && providers[provider] === false) {
      onProviderError(formatUnconfiguredMessage(provider))
      return
    }

    setActiveProvider(provider)

    if (!providersChecked) {
      const checked = await fetchOAuthProviders()
      setProvidersChecked(true)
      if (checked) {
        setProviders(checked)
        if (!checked[provider]) {
          setActiveProvider(null)
          onProviderError(formatUnconfiguredMessage(provider))
          return
        }
      }
    }

    window.location.assign(getOAuthRedirectUrl(provider))
  }

  const showUnconfiguredNotice =
    providers !== null && (providers.google === false || providers.github === false)

  let unconfiguredText = ''
  if (showUnconfiguredNotice) {
    if (!providers.google && !providers.github) {
      unconfiguredText = 'OAuth is not configured on this server yet.'
    } else if (!providers.google) {
      unconfiguredText = 'Google OAuth is not configured on this server yet.'
    } else {
      unconfiguredText = 'GitHub OAuth is not configured on this server yet.'
    }
  }

  const busy = Boolean(disabled) || activeProvider !== null

  return (
    <>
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
          <span>{activeProvider === 'google' ? 'Connecting…' : 'Continue with Google'}</span>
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
          <span>{activeProvider === 'github' ? 'Connecting…' : 'Continue with GitHub'}</span>
        </button>
      </div>

      {showUnconfiguredNotice && (
        <p className="auth-oauth-note" role="status">
          {unconfiguredText}
        </p>
      )}
    </>
  )
}

export default OAuthButtons
