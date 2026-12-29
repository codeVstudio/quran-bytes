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
  setSessionUser,
  signInSuccess,
  signOutSuccess,
  type AuthUserPayload,
} from '@/store/slices/auth/sessionSlice'
import { readStoredTokenFromStorage, writeStoredTokenToStorage } from '@/utils/tokenStorage'

export interface AuthResult {
  ok: boolean
  error?: string
  requires2FA?: boolean
}

export interface OAuthProvidersStatus {
  google: boolean
}

export interface ProfileUpdatePayload {
  full_name: string
  city?: string | null
  country?: string | null
  language_pref?: string | null
  learning_goal?: string | null
  reading_level?: string | null
}

export interface TwoFactorSetupResult {
  ok: boolean
  otpauth_url?: string
  secret?: string
  error?: string
}

interface AuthTokenResponse {
  access_token?: string
  token?: string
  token_type?: string
  requires_2fa?: boolean
  user?: Partial<AuthUserPayload>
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
    async ({
      email,
      password,
      totp_code,
    }: {
      email: string
      password: string
      totp_code?: string
    }): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase()
      const payload: { email: string; password: string; totp_code?: string } = {
        email: normalized,
        password,
      }
      if (totp_code && totp_code.trim()) {
        payload.totp_code = totp_code.trim()
      }

      try {
        const { data } = await BaseService.post<AuthTokenResponse>(endpointConfig.authLogin, payload)

        if (data.requires_2fa) {
          return { ok: false, requires2FA: true }
        }

        const accessToken = data.access_token || data.token
        if (!accessToken) {
          return { ok: false, error: 'Authentication server did not return an access token.' }
        }

        dispatch(
          signInSuccess({
            access_token: accessToken,
            user: {
              ...data.user,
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
        const { data } = await BaseService.post<
          AuthTokenResponse & { email?: string; full_name?: string }
        >(endpointConfig.authRegister, {
          email: normalized,
          password,
          full_name: cleanName,
        })

        const accessToken = data.access_token || data.token
        if (accessToken) {
          dispatch(
            signInSuccess({
              access_token: accessToken,
              user: {
                ...data.user,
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

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<AuthResult> => {
      try {
        const { data } = await BaseService.put<AuthUserPayload | { user: AuthUserPayload }>(
          endpointConfig.authProfile,
          payload,
        )
        const updated = 'user' in data && data.user ? data.user : (data as AuthUserPayload)
        dispatch(
          setSessionUser({
            ...updated,
            full_name: updated.full_name ?? payload.full_name,
            name: updated.full_name ?? updated.name ?? payload.full_name,
            city: updated.city !== undefined ? updated.city : payload.city,
            country: updated.country !== undefined ? updated.country : payload.country,
            language_pref:
              updated.language_pref !== undefined ? updated.language_pref : payload.language_pref,
            learning_goal:
              updated.learning_goal !== undefined ? updated.learning_goal : payload.learning_goal,
            reading_level:
              updated.reading_level !== undefined ? updated.reading_level : payload.reading_level,
          }),
        )
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Unable to save profile changes right now.'),
        }
      }
    },
    [dispatch],
  )

  const setup2FA = useCallback(async (): Promise<TwoFactorSetupResult> => {
    try {
      const { data } = await BaseService.post<{ otpauth_url?: string; secret?: string }>(
        endpointConfig.auth2FASetup,
      )
      if (!data.otpauth_url || !data.secret) {
        return { ok: false, error: 'Server did not return 2FA setup details.' }
      }
      return { ok: true, otpauth_url: data.otpauth_url, secret: data.secret }
    } catch (err) {
      return {
        ok: false,
        error: extractApiErrorMessage(err, 'Unable to start two-factor setup right now.'),
      }
    }
  }, [])

  const verify2FA = useCallback(
    async (code: string): Promise<AuthResult> => {
      try {
        await BaseService.post(endpointConfig.auth2FAVerify, { code: code.trim() })
        dispatch(setSessionUser({ is_2fa_enabled: true }))
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Invalid authenticator code. Please try again.'),
        }
      }
    },
    [dispatch],
  )

  const disable2FA = useCallback(
    async (code: string): Promise<AuthResult> => {
      try {
        await BaseService.post(endpointConfig.auth2FADisable, { code: code.trim() })
        dispatch(setSessionUser({ is_2fa_enabled: false }))
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Invalid authenticator code. Could not disable 2FA.'),
        }
      }
    },
    [dispatch],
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
            error: extractApiErrorMessage(
              err,
              'OAuth session expired or invalid. Please sign in again.',
            ),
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
      const { data } = await BaseService.get<{ google?: boolean }>(endpointConfig.authProviders, {
        timeout: 3500,
      })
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

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      await BaseService.post(endpointConfig.authForgotPassword, {
        email: email.trim().toLowerCase(),
      })
      return { ok: true }
    } catch (err) {
      return {
        ok: false,
        error: extractApiErrorMessage(err, 'Unable to send password reset link right now.'),
      }
    }
  }, [])

  const resetAccountPassword = useCallback(
    async ({
      token: resetToken,
      new_password,
    }: {
      token: string
      new_password: string
    }): Promise<AuthResult> => {
      try {
        await BaseService.post(endpointConfig.authResetPassword, {
          token: resetToken.trim(),
          new_password,
        })
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: extractApiErrorMessage(err, 'Invalid or expired password reset link.'),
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
    updateProfile,
    setup2FA,
    verify2FA,
    disable2FA,
    completeOAuthCallback,
    fetchOAuthProviders,
    getOAuthRedirectUrl,
    requestPasswordReset,
    resetAccountPassword,
  }
}

export default useAuth
