import { API_BASE_URL } from '@/constants/api.constant'

export type AppConfig = {
  apiPrefix: string
  apiUrl: string
  authApiBaseUrl: string
  quranApiBaseUrl: string
  authenticatedEntryPath: string
  unAuthenticatedEntryPath: string
  locale: string
  enableMock: boolean
}

const appConfig: AppConfig = {
  apiPrefix: API_BASE_URL,
  apiUrl: API_BASE_URL,
  authApiBaseUrl: API_BASE_URL,
  quranApiBaseUrl: 'https://api.alquran.cloud/v1',
  authenticatedEntryPath: '/get-started',
  unAuthenticatedEntryPath: '/login',
  locale: 'en',
  enableMock: false,
}

export const EXPLORE_WORKSPACE_ROUTES = new Set([
  '/get-started',
  '/read-quran',
  '/read',
  '/translation',
  '/duas',
  '/dua-hadith',
  '/zikr',
  '/reading-tracker',
  '/memorize',
  '/memorize/duas',
  '/memorize/zikr',
  '/yassarnal-quran',
  '/assistant',
])

export function isExploreWorkspacePath(pathname: string): boolean {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/'
  return EXPLORE_WORKSPACE_ROUTES.has(normalized) || normalized.startsWith('/memorize/')
}

export default appConfig
