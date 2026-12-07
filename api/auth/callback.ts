import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { signOAuthPayload, verifySignedOAuthPayload } from './oauth'

interface StatePayload {
  provider: 'google' | 'github'
  redirect: string
  nonce: string
  exp: number
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {}
  return Object.fromEntries(
    cookieHeader.split(';').map((pair) => {
      const idx = pair.indexOf('=')
      if (idx === -1) return [pair.trim(), '']
      return [pair.slice(0, idx).trim(), pair.slice(idx + 1).trim()]
    }),
  )
}

function verifyState(token: string): StatePayload | null {
  const parsed = verifySignedOAuthPayload<StatePayload>(token)
  if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null
  if (parsed.provider !== 'google' && parsed.provider !== 'github') return null
  return parsed
}

function getOrigin(req: IncomingMessage): string {
  const explicitBase = process.env.OAUTH_REDIRECT_BASE_URL?.trim()
  if (explicitBase) return explicitBase.replace(/\/$/, '')
  const protoHeader = req.headers['x-forwarded-proto']
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:8443'
  const proto =
    typeof protoHeader === 'string' && protoHeader.length > 0
      ? protoHeader.split(',')[0].trim()
      : 'http'
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader
  return `${proto}://${host}`
}

function redirectError(res: ServerResponse, origin: string, message: string) {
  const url = new URL('/login', origin)
  url.searchParams.set('oauth_error', message)
  res.statusCode = 302
  res.setHeader('Location', url.toString())
  res.end()
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const origin = getOrigin(req)
  const reqUrl = new URL(req.url || '/api/auth/callback', origin)
  const oauthError = reqUrl.searchParams.get('error')
  if (oauthError) {
    redirectError(res, origin, 'Authentication was cancelled or denied by the provider.')
    return
  }

  const code = reqUrl.searchParams.get('code') || ''
  const rawState = reqUrl.searchParams.get('state') || ''
  const state = verifyState(rawState)

  const cookies = parseCookies(req.headers.cookie)
  if (!code || !state || !cookies.qb_oauth_nonce || cookies.qb_oauth_nonce !== state.nonce) {
    redirectError(res, origin, 'Invalid or expired OAuth verification state. Please try again.')
    return
  }

  res.setHeader('Set-Cookie', 'qb_oauth_nonce=; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=0')

  const callbackUri = `${origin}/api/auth/callback`

  try {
    if (state.provider === 'google') {
      const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || ''
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET || ''
      if (!clientId || !clientSecret) {
        redirectError(res, origin, 'Google OAuth server credentials are missing.')
        return
      }

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callbackUri,
          grant_type: 'authorization_code',
        }),
      })
      if (!tokenRes.ok) {
        redirectError(res, origin, 'Could not exchange Google authorization code.')
        return
      }
      const tokenData = (await tokenRes.json()) as { access_token?: string }
      if (!tokenData.access_token) {
        redirectError(res, origin, 'Google did not return an access token.')
        return
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      })
      if (!userRes.ok) {
        redirectError(res, origin, 'Failed to retrieve your Google profile.')
        return
      }
      const profile = (await userRes.json()) as { name?: string; email?: string; sub?: string }
      if (!profile.email) {
        redirectError(res, origin, 'No verified email returned by Google.')
        return
      }

      const handoff = signOAuthPayload({
        token: `qb-google-${profile.sub || crypto.randomBytes(8).toString('hex')}`,
        name: profile.name || profile.email.split('@')[0],
        email: profile.email,
        provider: 'google',
        redirect: state.redirect,
        exp: Date.now() + 2 * 60 * 1000,
      })

      res.statusCode = 302
      res.setHeader('Location', `${origin}/login#oauth_session=${handoff}`)
      res.end()
      return
    }

    const clientId = process.env.GITHUB_CLIENT_ID || process.env.VITE_GITHUB_CLIENT_ID || ''
    const clientSecret = process.env.GITHUB_CLIENT_SECRET || ''
    if (!clientId || !clientSecret) {
      redirectError(res, origin, 'GitHub OAuth server credentials are missing.')
      return
    }

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUri,
      }),
    })
    if (!tokenRes.ok) {
      redirectError(res, origin, 'Could not exchange GitHub authorization code.')
      return
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string }
    if (!tokenData.access_token) {
      redirectError(res, origin, 'GitHub did not return an access token.')
      return
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Quran-Bytes-App',
    }
    const userRes = await fetch('https://api.github.com/user', { headers: ghHeaders })
    if (!userRes.ok) {
      redirectError(res, origin, 'Failed to retrieve your GitHub profile.')
      return
    }
    const ghUser = (await userRes.json()) as { id?: number; name?: string; login?: string; email?: string | null }
    let resolvedEmail = ghUser.email || ''
    if (!resolvedEmail) {
      const emailsRes = await fetch('https://api.github.com/user/emails', { headers: ghHeaders })
      if (emailsRes.ok) {
        const emails = (await emailsRes.json()) as Array<{
          email: string
          primary: boolean
          verified: boolean
        }>
        const primary = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified)
        resolvedEmail = primary?.email || emails[0]?.email || ''
      }
    }
    if (!resolvedEmail) {
      redirectError(res, origin, 'No verified email found on your GitHub account.')
      return
    }

    const handoff = signOAuthPayload({
      token: `qb-github-${ghUser.id || crypto.randomBytes(8).toString('hex')}`,
      name: ghUser.name || ghUser.login || resolvedEmail.split('@')[0],
      email: resolvedEmail,
      provider: 'github',
      redirect: state.redirect,
      exp: Date.now() + 2 * 60 * 1000,
    })

    res.statusCode = 302
    res.setHeader('Location', `${origin}/login#oauth_session=${handoff}`)
    res.end()
  } catch {
    redirectError(res, origin, 'Unable to complete authentication with the OAuth provider.')
  }
}
