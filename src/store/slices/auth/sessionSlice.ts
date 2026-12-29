import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import endpointConfig from '@/configs/endpoint.config'
import { REQUEST_HEADER_AUTH_KEY, TOKEN_TYPE } from '@/constants/api.constant'
import { READER } from '@/constants/roles.constant'
import BaseService from '@/services/BaseService'
import {
  readPersistedAuthSnapshot,
  readStoredTokenFromStorage,
  writeStoredTokenToStorage,
} from '@/utils/tokenStorage'

export interface SessionUser {
  email: string
  full_name: string
  name: string
  authority: string[]
  auth_provider?: string | null
  created_at?: string | null
  city?: string | null
  country?: string | null
  language_pref?: string | null
  learning_goal?: string | null
  reading_level?: string | null
  is_2fa_enabled?: boolean
}

export interface SessionState {
  access_token: string | null
  token: string | null
  signedIn: boolean
  user: SessionUser
  userStatus: 'idle' | 'loading' | 'succeeded' | 'failed'
}

export interface AuthUserPayload {
  email: string
  full_name?: string
  name?: string
  authority?: string[]
  auth_provider?: string | null
  created_at?: string | null
  city?: string | null
  country?: string | null
  language_pref?: string | null
  learning_goal?: string | null
  reading_level?: string | null
  is_2fa_enabled?: boolean
}

export interface SignInPayload {
  access_token?: string
  token?: string
  user?: Partial<AuthUserPayload> | null
  email?: string
  full_name?: string
  name?: string
  authority?: string[]
  auth_provider?: string | null
  created_at?: string | null
  city?: string | null
  country?: string | null
  language_pref?: string | null
  learning_goal?: string | null
  reading_level?: string | null
  is_2fa_enabled?: boolean
}

function buildUser(input?: Partial<AuthUserPayload> | null, prev?: SessionUser): SessionUser {
  const email = (input?.email ?? prev?.email ?? '').trim()
  const fullName = (
    input?.full_name ??
    input?.name ??
    prev?.full_name ??
    (email ? email.split('@')[0] : '')
  ).trim()
  const authority =
    input?.authority && input.authority.length > 0
      ? input.authority
      : prev?.authority && prev.authority.length > 0
        ? prev.authority
        : [READER]

  return {
    email,
    full_name: fullName,
    name: fullName || (email ? email.split('@')[0] : 'Guest Reader'),
    authority,
    auth_provider:
      input?.auth_provider !== undefined ? input.auth_provider : prev?.auth_provider ?? null,
    created_at: input?.created_at !== undefined ? input.created_at : prev?.created_at ?? null,
    city: input?.city !== undefined ? input.city : prev?.city ?? null,
    country: input?.country !== undefined ? input.country : prev?.country ?? null,
    language_pref:
      input?.language_pref !== undefined ? input.language_pref : prev?.language_pref ?? null,
    learning_goal:
      input?.learning_goal !== undefined ? input.learning_goal : prev?.learning_goal ?? null,
    reading_level:
      input?.reading_level !== undefined ? input.reading_level : prev?.reading_level ?? null,
    is_2fa_enabled:
      input?.is_2fa_enabled !== undefined ? Boolean(input.is_2fa_enabled) : Boolean(prev?.is_2fa_enabled),
  }
}

function getInitialState(): SessionState {
  const persisted = readPersistedAuthSnapshot()
  const storedToken = readStoredTokenFromStorage()
  const token = storedToken || persisted?.access_token || persisted?.token || null
  const hasUser = Boolean(persisted?.user?.email)

  if (token && hasUser && persisted?.user) {
    return {
      access_token: token,
      token,
      signedIn: true,
      user: buildUser(persisted.user as Partial<AuthUserPayload>),
      userStatus: 'idle',
    }
  }

  return {
    access_token: token,
    token,
    signedIn: Boolean(token),
    user: {
      email: persisted?.user?.email || '',
      full_name: persisted?.user?.full_name || persisted?.user?.name || '',
      name: persisted?.user?.full_name || persisted?.user?.name || 'Guest Reader',
      authority: persisted?.user?.authority || [READER],
      is_2fa_enabled: false,
    },
    userStatus: 'idle',
  }
}

export const fetchCurrentUser = createAsyncThunk<AuthUserPayload | null, string | undefined>(
  'auth/fetchCurrentUser',
  async (explicitToken, { getState }) => {
    const state = getState() as { auth?: SessionState }
    const token =
      explicitToken ||
      state.auth?.access_token ||
      state.auth?.token ||
      readStoredTokenFromStorage()

    if (!token) {
      return null
    }

    const { data } = await BaseService.get<AuthUserPayload | { user: AuthUserPayload }>(
      endpointConfig.authMe,
      explicitToken
        ? {
            headers: {
              [REQUEST_HEADER_AUTH_KEY]: `${TOKEN_TYPE}${explicitToken}`,
            },
          }
        : undefined,
    )

    const userPayload = 'user' in data && data.user ? data.user : (data as AuthUserPayload)
    return {
      email: userPayload.email,
      full_name: userPayload.full_name ?? userPayload.name ?? userPayload.email.split('@')[0],
      name: userPayload.full_name ?? userPayload.name ?? userPayload.email.split('@')[0],
      authority: userPayload.authority ?? [READER],
      auth_provider: userPayload.auth_provider ?? null,
      created_at: userPayload.created_at ?? null,
      city: userPayload.city ?? null,
      country: userPayload.country ?? null,
      language_pref: userPayload.language_pref ?? null,
      learning_goal: userPayload.learning_goal ?? null,
      reading_level: userPayload.reading_level ?? null,
      is_2fa_enabled: Boolean(userPayload.is_2fa_enabled),
    }
  },
)

const initialState: SessionState = getInitialState()

const sessionSlice = createSlice({
  name: 'auth/session',
  initialState,
  reducers: {
    signInSuccess(state, action: PayloadAction<SignInPayload>) {
      const resolvedToken = action.payload.access_token || action.payload.token || null
      state.access_token = resolvedToken
      state.token = resolvedToken
      state.signedIn = Boolean(resolvedToken)
      state.user = buildUser(
        {
          email: action.payload.user?.email ?? action.payload.email,
          full_name: action.payload.user?.full_name ?? action.payload.full_name,
          name: action.payload.user?.name ?? action.payload.name,
          authority: action.payload.user?.authority ?? action.payload.authority,
          auth_provider: action.payload.user?.auth_provider ?? action.payload.auth_provider,
          created_at: action.payload.user?.created_at ?? action.payload.created_at,
          city: action.payload.user?.city ?? action.payload.city,
          country: action.payload.user?.country ?? action.payload.country,
          language_pref: action.payload.user?.language_pref ?? action.payload.language_pref,
          learning_goal: action.payload.user?.learning_goal ?? action.payload.learning_goal,
          reading_level: action.payload.user?.reading_level ?? action.payload.reading_level,
          is_2fa_enabled: action.payload.user?.is_2fa_enabled ?? action.payload.is_2fa_enabled,
        },
        state.user,
      )
      state.userStatus = state.user.email ? 'succeeded' : 'idle'
      if (resolvedToken) {
        writeStoredTokenToStorage(resolvedToken)
      }
    },
    setSessionUser(state, action: PayloadAction<Partial<AuthUserPayload>>) {
      state.user = buildUser(action.payload, state.user)
      state.signedIn = Boolean(state.access_token || state.token)
      state.userStatus = 'succeeded'
    },
    signOutSuccess(state) {
      state.signedIn = false
      state.access_token = null
      state.token = null
      state.userStatus = 'idle'
      state.user = {
        email: '',
        full_name: '',
        name: 'Guest Reader',
        authority: [READER],
        auth_provider: null,
        created_at: null,
        city: null,
        country: null,
        language_pref: null,
        learning_goal: null,
        reading_level: null,
        is_2fa_enabled: false,
      }
      writeStoredTokenToStorage(null)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.userStatus = 'loading'
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        if (!action.payload) {
          state.userStatus = 'idle'
          return
        }
        state.user = buildUser(action.payload, state.user)
        state.signedIn = Boolean(state.access_token || state.token)
        state.userStatus = 'succeeded'
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.userStatus = 'failed'
      })
  },
})

export const { signInSuccess, setSessionUser, signOutSuccess } = sessionSlice.actions
export default sessionSlice.reducer
