/**
 * Base URL for self-hosted Mushaf fonts, data, and legacy SVGs.
 * Set `VITE_MEDIA_BASE_URL` in `.env` (e.g. `https://cdn.yourdomain.com/media`)
 * to serve media from a private server. Defaults to `/media` (local `public/media/`),
 * with automatic CDN fallback when files aren't available.
 */
const rawMediaBase = import.meta.env.VITE_MEDIA_BASE_URL?.trim() || '/media'
export const MEDIA_BASE_URL = rawMediaBase.replace(/\/+$/, '')

/**
 * Optional base URL for self-hosted ayah-by-ayah MP3s (e.g. `https://cdn.yourdomain.com/media/audio/ayah`).
 * Leave unset to keep streaming directly from `https://verses.quran.foundation/`.
 */
const rawAudioBase = import.meta.env.VITE_AUDIO_BASE_URL?.trim() || 'https://verses.quran.foundation'
export const VERSE_AUDIO_BASE_URL = `${rawAudioBase.replace(/\/+$/, '')}/`

export function mediaUrl(relPath: string): string {
  return `${MEDIA_BASE_URL}/${relPath.replace(/^\/+/, '')}`
}
