import { useCallback } from 'react'
import axios from 'axios'
import appConfig from '@/configs/app.config'
import endpointConfig from '@/configs/endpoint.config'
import { API_BASE_URL } from '@/constants/api.constant'
import { READER } from '@/constants/roles.constant'
import BaseService from '@/services/BaseService'
import { useAppDispatch, useAppSelector } from '@/store/hook'
import {
  fetchCurrentUser as fetchCurrentUserThunk,
  signInSuccess,
  signOutSuccess,
  type AuthUserPayload,
} from '@/store/slices/auth/sessionSlice'
import { readStoredTokenFromStorage, writeStoredTokenToStorage } from '@/utils/tokenStorage'

export interface AuthResult {
  ok: boolean
  error?: string
}

export interface OAuthProvidersStatus {
  google: boolean
}

interface AuthTokenResponse {
  access_token?: string
  token?: string
  token_type?: string
  user?: {
    email?: string
    full_name?: string
    name?: string
    authority?: string[]
    auth_provider?: string | null
    created_at?: string | null
  }
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError(err)) {
    return fallback
  }
  const data = err.response?.data as
    | {
        detail?: string | Array<{ msg?: string; loc?: unknown[] }>
        message?: string
      }
    | undefined

  if (typeof data?.detail === 'string' && data.detail.trim()) {
    return data.detail.trim()
  }
  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    const firstMsg = data.detail
      .map((item) => item?.msg?.trim())
      .filter(Boolean)
      .join(' ')
    if (firstMsg) return firstMsg
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message.trim()
  }
  if (!err.response) {
    return 'Unable to reach the authentication server right now. Please try again.'
  }
  return fallback
}

export function useAuth() {
  const dispatch = useAppDispatch()
  const { signedIn, access_token, token, user } = useAppSelector((state) => state.auth)
  const resolvedToken = access_token || token

  const fetchCurrentUser = useCallback(
    async (explicitToken?: string): Promise<AuthUserPayload | null> => {
      try {
        return await dispatch(fetchCurrentUserThunk(explicitToken)).unwrap()
      } catch {
        return null
      }
    },
    [dispatch],
  )

  const signIn = useCallback(
    async ({ email, password }: { email: string; password: string }): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase()
      try {
        const { data } = await BaseService.post<AuthTokenResponse>(endpointConfig.authLogin, {
          email: normalized,
          password,
        })
        const accessToken = data.access_token || data.token
        if (!accessToken) {
          return { ok: false, error: 'Authentication server did not return an access token.' }
        }

        dispatch(
          signInSuccess({
            access_token: accessToken,
            user: {
              email: data.user?.email ?? normalized,
              full_name: data.user?.full_name ?? data.user?.name,
              authority: data.user?.authority ?? [READER],
              auth_provider: data.user?.auth_provider ?? 'email',
              created_at: data.user?.created_at ?? null,
            },
          }),
        )

        if (!data.user?.email || !(data.user.full_name || data.user.name)) {
          await dispatch(fetchCurrentUserThunk(accessToken))
        }

        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Invalid email or password.'),
        }
      }
    },
    [dispatch],
  )

  const signUp = useCallback(
    async ({
      email,
      password,
      full_name,
    }: {
      email: string
      password: string
      full_name: string
    }): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase()
      const cleanName = full_name.trim()

      try {
        const { data } = await BaseService.post<AuthTokenResponse & { email?: string; full_name?: string }>(
          endpointConfig.authRegister,
          {
            email: normalized,
            password,
            full_name: cleanName,
          },
        )

        const accessToken = data.access_token || data.token
        if (accessToken) {
          dispatch(
            signInSuccess({
              access_token: accessToken,
              user: {
                email: data.user?.email ?? data.email ?? normalized,
                full_name: data.user?.full_name ?? data.full_name ?? data.user?.name ?? cleanName,
                authority: data.user?.authority ?? [READER],
                auth_provider: data.user?.auth_provider ?? 'email',
                created_at: data.user?.created_at ?? null,
              },
            }),
          )

          if (!data.user?.email) {
            await dispatch(fetchCurrentUserThunk(accessToken))
          }

          return { ok: true }
        }

        // If FastAPI /auth/register returns the created user without a token, sign in immediately
        return await signIn({ email: normalized, password })
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Unable to create account right now.'),
        }
      }
    },
    [dispatch, signIn],
  )

  const completeOAuthCallback = useCallback(
    async (
      accessToken: string,
      fallbackUser?: { email?: string; full_name?: string },
    ): Promise<AuthResult> => {
      const cleanToken = accessToken.trim()
      if (!cleanToken) {
        return { ok: false, error: 'Missing authentication token in callback.' }
      }

      dispatch(
        signInSuccess({
          access_token: cleanToken,
          user: {
            email: fallbackUser?.email ?? '',
            full_name: fallbackUser?.full_name ?? '',
            authority: [READER],
          },
        }),
      )

      try {
        await dispatch(fetchCurrentUserThunk(cleanToken)).unwrap()
        return { ok: true }
      } catch (err) {
        const stillStored = Boolean(readStoredTokenFromStorage())
        if (!stillStored) {
          return {
            ok: false,
            error: extractApiErrorMessage(err, 'OAuth session expired or invalid. Please sign in again.'),
          }
        }
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Could not verify your account session with the server.'),
        }
      }
    },
    [dispatch],
  )

  const fetchOAuthProviders = useCallback(async (): Promise<OAuthProvidersStatus | null> => {
    try {
      const { data } = await BaseService.get<{ google?: boolean }>(
        endpointConfig.authProviders,
        { timeout: 3500 },
      )
      if (!data || typeof data.google !== 'boolean') {
        return null
      }
      return {
        google: Boolean(data.google),
      }
    } catch {
      return null
    }
  }, [])

  const getOAuthRedirectUrl = useCallback((): string => {
    const base = (appConfig.apiUrl || API_BASE_URL).replace(/\/+$/, '')
    return `${base}${endpointConfig.authOAuthGoogle}`
  }, [])

  const resetAccountPassword = useCallback(
    async ({ email, newPassword }: { email: string; newPassword: string }): Promise<AuthResult> => {
      try {
        await BaseService.post(endpointConfig.authResetPassword, {
          email: email.trim().toLowerCase(),
          password: newPassword,
        })
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Unable to update password right now.'),
        }
      }
    },
    [],
  )

  const signOut = useCallback(() => {
    writeStoredTokenToStorage(null)
    dispatch(signOutSuccess())
  }, [dispatch])

  return {
    authenticated: Boolean(resolvedToken && signedIn),
    token: resolvedToken,
    accessToken: resolvedToken,
    user,
    authority: user.authority,
    signIn,
    signUp,
    signOut,
    fetchCurrentUser,
    completeOAuthCallback,
    fetchOAuthProviders,
    getOAuthRedirectUrl,
    resetAccountPassword,
  }
}

export default useAuth
