export const TOKEN_TYPE = 'Bearer '
export const REQUEST_HEADER_AUTH_KEY = 'Authorization'
export const API_TIMEOUT = 15000
export const ACCESS_TOKEN_STORAGE_KEY = 'qb_access_token'

export const DEV_API_URL = 'http://127.0.0.1:8002'
export const PROD_API_URL = 'https://quran-api.codevstudio.in'

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? DEV_API_URL : PROD_API_URL)
).replace(/\/+$/, '')
