import crypto from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'

type OAuthProvider = 'google' | 'github'

interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse
  json?: (payload: Record<string, unknown>) => void
}

function sendJson(res: ServerlessResponse, statusCode: number, body: Record<string, unknown>) {
  if (typeof res.status === 'function') {
    const next = res.status(statusCode)
    if (typeof next?.json === 'function') {
      next.json(body)
      return
    }
  }
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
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

export function getOAuthStateSecret(): string {
  return (
    process.env.OAUTH_STATE_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.GITHUB_CLIENT_SECRET ||
    'qb-dev-ephemeral-secret'
  )
}

export function signOAuthPayload(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getOAuthStateSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifySignedOAuthPayload<T>(token: string): T | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encoded, providedSig] = parts
  const expectedSig = crypto
    .createHmac('sha256', getOAuthStateSecret())
    .update(encoded)
    .digest('base64url')

  const a = Buffer.from(providedSig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T
  } catch {
    return null
  }
}

async function readPostJson(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  const bodyReq = req as IncomingMessage & { body?: unknown }
  if (bodyReq.body && typeof bodyReq.body === 'object') {
    return bodyReq.body as Record<string, unknown>
  }
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  if (chunks.length === 0) return null
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>
  } catch {
    return null
  }
}

export default async function handler(req: IncomingMessage, res: ServerlessResponse) {
  if (req.method === 'POST') {
    const body = await readPostJson(req)
    const handoff = typeof body?.handoff === 'string' ? body.handoff : ''
    const verified = verifySignedOAuthPayload<{
      token: string
      name: string
      email: string
      provider: OAuthProvider
      redirect?: string
      exp: number
    }>(handoff)

    if (!verified || typeof verified.exp !== 'number' || Date.now() > verified.exp) {
      sendJson(res, 401, { ok: false, message: 'OAuth session expired or invalid. Please sign in again.' })
      return
    }

    sendJson(res, 200, {
      ok: true,
      token: verified.token,
      name: verified.name,
      email: verified.email,
      provider: verified.provider,
      redirect: verified.redirect || '/get-started',
    })
    return
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST')
    sendJson(res, 405, { ok: false, message: 'Method not allowed. Use GET or POST.' })
    return
  }

  const origin = getOrigin(req)
  const reqUrl = new URL(req.url || '/api/auth/oauth', origin)
  const providerParam = reqUrl.searchParams.get('provider')
  const mode = reqUrl.searchParams.get('mode')
  const rawRedirect = reqUrl.searchParams.get('redirect') || '/get-started'
  const safeRedirect = rawRedirect.startsWith('/') ? rawRedirect : '/get-started'

  if (providerParam !== 'google' && providerParam !== 'github') {
    sendJson(res, 400, { ok: false, message: 'Unsupported OAuth provider.' })
    return
  }

  const provider: OAuthProvider = providerParam
  const callbackUri = `${origin}/api/auth/callback`
  const nonce = crypto.randomBytes(16).toString('hex')

  if (provider === 'google') {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || ''
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || ''
    if (!clientId || !clientSecret) {
      sendJson(res, 503, {
        ok: false,
        code: 'OAUTH_NOT_CONFIGURED',
        message:
          'Google OAuth is not configured on this server yet (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET). Please sign in with your email and password below.',
      })
      return
    }

    const state = signOAuthPayload({
      provider,
      redirect: safeRedirect,
      nonce,
      exp: Date.now() + 10 * 60 * 1000,
    })

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    authUrl.searchParams.set('client_id', clientId)
    authUrl.searchParams.set('redirect_uri', callbackUri)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', 'openid email profile')
    authUrl.searchParams.set('state', state)
    authUrl.searchParams.set('prompt', 'select_account')

    const isHttps = origin.startsWith('https://')
    res.setHeader(
      'Set-Cookie',
      `qb_oauth_nonce=${nonce}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${isHttps ? '; Secure' : ''}`,
    )

    if (mode === 'json') {
      sendJson(res, 200, { ok: true, authorizeUrl: authUrl.toString() })
      return
    }

    res.statusCode = 302
    res.setHeader('Location', authUrl.toString())
    res.end()
    return
  }

  const clientId = process.env.GITHUB_CLIENT_ID || process.env.VITE_GITHUB_CLIENT_ID || ''
  const clientSecret = process.env.GITHUB_CLIENT_SECRET || ''
  if (!clientId || !clientSecret) {
    sendJson(res, 503, {
      ok: false,
      code: 'OAUTH_NOT_CONFIGURED',
      message:
        'GitHub OAuth is not configured on this server yet (set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET). Please sign in with your email and password below.',
    })
    return
  }

  const state = signOAuthPayload({
    provider,
    redirect: safeRedirect,
    nonce,
    exp: Date.now() + 10 * 60 * 1000,
  })

  const authUrl = new URL('https://github.com/login/oauth/authorize')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', callbackUri)
  authUrl.searchParams.set('scope', 'read:user user:email')
  authUrl.searchParams.set('state', state)

  const isHttps = origin.startsWith('https://')
  res.setHeader(
    'Set-Cookie',
    `qb_oauth_nonce=${nonce}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=600${isHttps ? '; Secure' : ''}`,
  )

  if (mode === 'json') {
    sendJson(res, 200, { ok: true, authorizeUrl: authUrl.toString() })
    return
  }

  res.statusCode = 302
  res.setHeader('Location', authUrl.toString())
  res.end()
}
