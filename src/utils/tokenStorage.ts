import { ACCESS_TOKEN_STORAGE_KEY } from '@/constants/api.constant'
import { PERSIST_STORE_NAME } from '@/constants/app.constant'
import { READER } from '@/constants/roles.constant'

interface PersistedAuthSnapshot {
  access_token?: string | null
  token?: string | null
  signedIn?: boolean
  user?: {
    email?: string
    full_name?: string
    name?: string
    authority?: string[]
  }
}

const PERSIST_STORAGE_KEYS = [PERSIST_STORE_NAME, `persist:${PERSIST_STORE_NAME}`] as const

function parsePersistedAuth(): PersistedAuthSnapshot | null {
  if (typeof window === 'undefined') return null
  try {
    for (const key of PERSIST_STORAGE_KEYS) {
      const rawState = window.localStorage.getItem(key)
      if (!rawState) continue
      const parsedRoot = JSON.parse(rawState) as { auth?: string }
      if (parsedRoot.auth) {
        return JSON.parse(parsedRoot.auth) as PersistedAuthSnapshot
      }
    }
    return null
  } catch {
    return null
  }
}

export function readStoredTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const direct = window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY)?.trim()
    if (direct) return direct

    const legacy = window.localStorage.getItem('access_token')?.trim()
    if (legacy) return legacy

    const persistedAuth = parsePersistedAuth()
    const persistedToken = persistedAuth?.access_token || persistedAuth?.token
    return persistedToken ? String(persistedToken) : null
  } catch {
    return null
  }
}

export function writeStoredTokenToStorage(token: string | null): void {
  if (typeof window === 'undefined') return
  try {
    if (token) {
      window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token)
      return
    }

    window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY)
    window.localStorage.removeItem('access_token')

    for (const key of PERSIST_STORAGE_KEYS) {
      const rawState = window.localStorage.getItem(key)
      if (!rawState) continue
      const parsedRoot = JSON.parse(rawState) as Record<string, string>
      if (parsedRoot.auth) {
        parsedRoot.auth = JSON.stringify({
          access_token: null,
          token: null,
          signedIn: false,
          user: {
            email: '',
            full_name: '',
            name: 'Guest Reader',
            authority: [READER],
          },
          userStatus: 'idle',
        })
        window.localStorage.setItem(key, JSON.stringify(parsedRoot))
      }
    }
  } catch {
    /* Ignore storage access errors */
  }
}

export function readPersistedAuthSnapshot(): PersistedAuthSnapshot | null {
  return parsePersistedAuth()
}
