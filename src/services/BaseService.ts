import axios from 'axios'
import appConfig from '@/configs/app.config'
import {
  API_BASE_URL,
  API_TIMEOUT,
  REQUEST_HEADER_AUTH_KEY,
  TOKEN_TYPE,
} from '@/constants/api.constant'
import { readStoredTokenFromStorage, writeStoredTokenToStorage } from '@/utils/tokenStorage'

export interface BaseServiceSessionBridge {
  getToken: () => string | null
  clearSession: () => void
}

let sessionBridge: BaseServiceSessionBridge | null = null

export function bindBaseServiceSession(bridge: BaseServiceSessionBridge) {
  sessionBridge = bridge
}

const BaseService = axios.create({
  timeout: API_TIMEOUT,
  baseURL: appConfig.apiUrl || API_BASE_URL,
})

BaseService.interceptors.request.use(
  (config) => {
    if (!config.headers[REQUEST_HEADER_AUTH_KEY]) {
      const token = sessionBridge?.getToken() || readStoredTokenFromStorage()
      if (token) {
        config.headers[REQUEST_HEADER_AUTH_KEY] = `${TOKEN_TYPE}${token}`
      }
    }
    return config
  },
  (error) => Promise.reject(error),
)

BaseService.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = String(error.config?.url || '')
      const isCredentialSubmit =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/forgot-password') ||
        requestUrl.includes('/auth/reset-password')

      sessionBridge?.clearSession()
      writeStoredTokenToStorage(null)

      if (
        !isCredentialSubmit &&
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login'
      ) {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default BaseService
