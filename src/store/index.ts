import { configureStore } from '@reduxjs/toolkit'
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist'
import storage from 'redux-persist/lib/storage'
import { PERSIST_STORE_NAME } from '@/constants/app.constant'
import { bindBaseServiceSession } from '@/services/BaseService'
import RtkQueryService from '@/services/RtkQueryService'
import { signOutSuccess } from '@/store/slices/auth/sessionSlice'
import rootReducer from './rootReducer'

const persistConfig = {
  key: PERSIST_STORE_NAME,
  keyPrefix: '',
  storage,
  whitelist: ['auth', 'theme', 'study'],
}

const persistedReducer = persistReducer(persistConfig, rootReducer())

const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(RtkQueryService.middleware),
  devTools: import.meta.env.DEV,
})

bindBaseServiceSession({
  getToken: () => {
    const authState = store.getState().auth
    return authState.access_token || authState.token
  },
  clearSession: () => {
    store.dispatch(signOutSuccess())
  },
})

export const persistor = persistStore(store)
export type AppDispatch = typeof store.dispatch
export type { RootState } from './rootReducer'

export default store
