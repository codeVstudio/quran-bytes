import { VERSE_AUDIO_BASE_URL } from '@/configs/media.config'
import type { MushafEditionId } from '@/views/read/mushafEditions'

export type AudioReciterSource = 'quran-com' | 'mp3quran'
export type ReciterCategory = 'all' | 'haram' | 'nabawi' | 'other'
export type MushafRiwayahKey = 'hafs' | 'warsh' | 'qalun' | 'duri' | 'shubah' | 'susi'

export interface ChapterReciterRaw {
  id: number
  name: string
  arabic_name?: string | null
  style?: { name?: string | null; language_name?: string | null } | string | null
  qirat?: { name?: string | null; language_name?: string | null } | null
  translated_name?: { name?: string | null; language_name?: string | null } | null
}

export interface ChapterAudioFile {
  chapterNumber: number
  audioUrl: string
  duration?: number
  fileSize?: number
  format?: string
}

export interface AyahRecitationOption {
  id: number
  reciterName: string
  translatedName: string
  style: string | null
}

export interface AyahAudioFile {
  verseKey: string
  surahNumber: number
  ayahNumber: number
  url: string
  duration?: number
  /** Present on timed full-surah ayah-by-ayah streams (MP3Quran `ayat_timing`) */
  startMs?: number
  endMs?: number
  /** Uthmani Arabic text used to estimate word pop-out timing when recorded segments aren't available */
  verseText?: string
  segments?: Array<Array<number | string>>
}

export interface Mp3QuranAyahTiming {
  ayah: number
  startMs: number
  endMs: number
}

export interface ChapterVerseMeta {
  pageMap: Record<string, number>
  textMap: Record<string, string>
}

export interface Mp3QuranMoshaf {
  id: number
  name: string
  rewayaId?: number
  server: string
  surahTotal?: number
  moshafType?: number
  surahList: number[]
}

export interface Mp3QuranReciter {
  id: number
  name: string
  letter?: string
  moshaf: Mp3QuranMoshaf[]
}

export interface AudioReciter {
  /** Stable unique key across merged API sources */
  uid: string
  source: AudioReciterSource
  /** Numeric ID in its primary API (`quran-com` chapter_reciter id or `mp3quran` reciter id) */
  id: number
  /** Matching Quran.com ayah-by-ayah recitation ID when available */
  ayahRecitationId: number | null
  name: string
  arabicName?: string
  style: string
  riwayahLabel: string
  riwayahKey: MushafRiwayahKey | null
  category: Exclude<ReciterCategory, 'all'>
  /** Present when source === 'mp3quran' */
  mp3QuranMoshaf?: Mp3QuranMoshaf
  /** MP3Quran `ayat_timing` read ID when ayah-by-ayah timings are available */
  mp3TimingReadId?: number
  /** EveryAyah.com folder name when individual per-ayah MP3s are available (instant, zero-drift sync) */
  everyAyahFolder?: string
  /** Quran Timings Library (quran.software/timings/v1) recording ID with real recorded word timestamps */
  qsRecordingId?: string
  /** Quran.com v4 chapter_recitations ID with real recorded word-level segments */
  qcChapterSegmentsId?: number
  /** Hugging Face `zaibihsn/Quranic-Recitation-Data` folder (Apache-2.0): per-ayah Opus + word-level timestamps */
  hfFolder?: string
  /** Linked MP3Quran backup stream matched by normalized name + riwayah */
  fallbackMp3Quran?: {
    reciterId: number
    reciterName: string
    moshaf: Mp3QuranMoshaf
  }
  /** True when the reciter supports per-ayah audio (Quran.com v4 or MP3Quran `ayat_timing`) */
  supportsAyahByAyah: boolean
}

const QURAN_COM_BASE = 'https://api.quran.com/api/v4'
const VERSE_AUDIO_BASE = VERSE_AUDIO_BASE_URL
const MP3QURAN_BASE = 'https://www.mp3quran.net/api/v3'
const DEFAULT_TIMEOUT_MS = 12000
const STORAGE_PREFIX = 'qb_audio_api_v1:'
const LIST_CACHE_TTL_MS = 1000 * 60 * 60 * 6 // 6 hours
const AUDIO_CACHE_TTL_MS = 1000 * 60 * 60 * 12 // 12 hours

interface CacheEnvelope<T> {
  ts: number
  data: T
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>()

function readCache<T>(key: string, ttlMs: number): T | null {
  const now = Date.now()
  const mem = memoryCache.get(key)
  if (mem && now - mem.ts < ttlMs) {
    return mem.data as T
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEnvelope<T>
    if (parsed && typeof parsed.ts === 'number' && now - parsed.ts < ttlMs && parsed.data !== undefined) {
      memoryCache.set(key, parsed)
      return parsed.data
    }
  } catch {
    // Ignore storage read errors / corrupted entries
  }
  return null
}

function writeCache<T>(key: string, data: T): void {
  const entry: CacheEnvelope<T> = { ts: Date.now(), data }
  memoryCache.set(key, entry)
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry))
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return (await res.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

export function normalizeAyahAudioUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`
  }
  const cleanRel = trimmed.replace(/^\/+/, '')
  return `${VERSE_AUDIO_BASE}${cleanRel}`
}

export function ensureTrailingSlash(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

export function buildMp3QuranSurahUrl(moshaf: Mp3QuranMoshaf, surahNumber: number): string {
  const base = ensureTrailingSlash(moshaf.server)
  if (!base) return ''
  return `${base}${String(surahNumber).padStart(3, '0')}.mp3`
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[`'’‘ʼ]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[-_.,()]+/g, ' ')
    .replace(/\b(al|ash|as|ad|ar|at|an|az|el|ul)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getCoreIdentityTokens(value: string): string {
  return normalizeName(value)
    .replace(/\b(streaming|with kids|kids repeat|murattal|mujawwad|muallim|teacher)\b/g, '')
    .replace(/\babdul\s+rahman\b/g, 'abdurrahman')
    .replace(/\babdur\s+rahman\b/g, 'abdurrahman')
    .replace(/\babdul\s+basit\b/g, 'abdulbasit')
    .replace(/\babdul\s+baset\b/g, 'abdulbasit')
    .replace(/\babdul\s+samad\b/g, 'abdulsamad')
    .replace(/\bmohamed\b/g, 'muhammad')
    .replace(/\bshuraym\b/g, 'shuraim')
    .replace(/\bdussary\b/g, 'dosari')
    .replace(/\bdosary\b/g, 'dosari')
    .replace(/\baldori\b/g, 'duri')
    .replace(/\baldosari\b/g, 'dosari')
    .replace(/\balshamsan\b/g, 'shamsan')
    .replace(/\balturki\b/g, 'turki')
    .replace(/\balbudair\b/g, 'budair')
    .replace(/\balqarafi\b/g, 'qarafi')
    .replace(/\bsudais|alsudaes|sudaes|sudays\b/g, 'sudais')
    .replace(/\bmuaiqly|almuaiqly|muayqili|muaiqili|meaqli|muayqli\b/g, 'muaiqly')
    .replace(/\bhudhaify|hudaifi|alhudaifi|alhudhaify|huthaifi|huthaify\b/g, 'hudhaify')
    .replace(/\bthubaity|althubaity|thubaiti|toubayti|tubaiti|tubaity\b/g, 'thubaity')
    .replace(/\bbuaijan|albuaijan|buayjan|buajan\b/g, 'buaijan')
    .replace(/\bkhaleel\b/g, 'khalil')
    .replace(/\bmishari|mishary\b/g, 'mishari')
    .replace(/\bafasy|alafasy\b/g, 'afasy')
    .replace(/\s+/g, ' ')
    .trim()
}

// Strictly current imams of Masjid al-Haram (Makkah)
const HARAM_PATTERNS: RegExp[] = [
  /sudais|sudaes|sudays|السديس/,
  /muaiqly|muayqili|muaiqili|meaqli|muayqli|المعيقلي/,
  /yasser.*(dosari|dussary|dosary)|ياسر.*الدوسري/,
  /baleela|baleelah|balila|balilah|بليلة/,
  /juhani|juhany|johani|johany|الجهني/,
  /(badr|bader).*turki|بدر.*التركي/,
  /(waleed|walid).*shamsan|الوليد.*الشمسان/,
  /ghazzawi|ghazawi|غزاوي/,
  /usama.*khayyat|أسامة.*خياط/,
  /salih.*humaid|صالح.*حميد/,
]

// Strictly current imams of Masjid an-Nabawi (Madinah)
const NABAWI_PATTERNS: RegExp[] = [
  /(ahmad|ahmed).*hudhaify|hudaifi|huthaifi|أحمد.*الحذيفي/,
  /(?<!ahmad\s|ahmed\s)hudhaify|hudaifi|hudayfi|huthaifi|huthaify|الحذيفي/,
  /budair|budayr|البدير/,
  /thubaity|thubaiti|toubayti|tubaiti|tubaity|الثبيتي/,
  /buaijan|buayjan|buajan|البعيجان/,
  /(abdul\s*mohsen|abdel\s*mohsen|abdulmohsen).*qasim|عبدالمحسن.*القاسم|عبد\s*المحسن.*القاسم/,
  /(hussain|husayn|hussein).*(al\s*)?(sheikh|shaikh|shaik|shaykh)|حسين.*آل\s*الشيخ/,
  /khalid.*(muhanna|mohana|mohanna)|خالد.*المهنا/,
  /qarafi|القرافي/,
  /(ahmad|ahmed).*talib.*humaid|أحمد.*طالب.*حميد/,
  /(muhammad|mohammed|mohammad).*(burhaji|barhaji)|محمد.*برهجي/,
]

interface CuratedHaramainRead {
  reciterId: number
  moshafId: number
  name: string
  arabicName: string
  category: 'haram' | 'nabawi'
  /** Hugging Face `zaibihsn/Quranic-Recitation-Data` folder (zero-bleed per-ayah Opus + acoustic word timestamps) */
  hfFolder: string
}

// All 13 current imams of Masjid al-Haram (5) & Masjid an-Nabawi (8) with verified
// zero-bleed per-ayah audio + acoustic forced-aligned millisecond word-by-word timestamps
// (Apache-2.0 dataset: `zaibihsn/Quranic-Recitation-Data`).
// Every imam supports exact mid-ayah drag-select, word pop-out, and instant imam switching.
const CURATED_HARAMAIN_MP3_READS: readonly CuratedHaramainRead[] = [
  // Masjid al-Haram (Makkah) — Sudais stays primary via Quran.com v4, with HF fallback
  { reciterId: 102, moshafId: 102, name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي', category: 'haram', hfFolder: 'Maher Al Muaiqly (Murattal)' },
  { reciterId: 92, moshafId: 92, name: 'Yasser Al-Dosari', arabicName: 'ياسر الدوسري', category: 'haram', hfFolder: 'Yasser Al Dosari (Murattal)' },
  { reciterId: 62, moshafId: 62, name: 'Abdullah Awad Al-Juhany', arabicName: 'عبدالله عواد الجهني', category: 'haram', hfFolder: 'Abdullah Awad al-Juhani (Murattal)' },
  { reciterId: 254, moshafId: 254, name: 'Badr Al-Turki', arabicName: 'بدر التركي', category: 'haram', hfFolder: 'Badr Al Turki (Murattal)' },
  // Masjid an-Nabawi (Madinah)
  { reciterId: 74, moshafId: 74, name: 'Ali Al-Hudhaify', arabicName: 'علي بن عبدالرحمن الحذيفي', category: 'nabawi', hfFolder: 'Ali Abdur-Rahman al-Huthaify (Murattal)' },
  { reciterId: 67, moshafId: 67, name: 'Abdulmohsen Al-Qasim', arabicName: 'عبدالمحسن القاسم', category: 'nabawi', hfFolder: 'AbdulMuhsin al-Qasim (Murattal)' },
  { reciterId: 43, moshafId: 43, name: 'Salah Al-Budair', arabicName: 'صلاح البدير', category: 'nabawi', hfFolder: 'Salah al-Budair (Murattal)' },
  { reciterId: 49, moshafId: 49, name: 'Abdulbari Al-Thubaity', arabicName: 'عبدالبارئ الثبيتي', category: 'nabawi', hfFolder: 'AbdulBari ath-Thubaity (Murattal)' },
  { reciterId: 58, moshafId: 58, name: 'Abdullah Al-Buaijan', arabicName: 'عبدالله البعيجان', category: 'nabawi', hfFolder: 'Abdullah Al Buaijan (Murattal)' },
  { reciterId: 137, moshafId: 137, name: 'Ahmad Talib bin Humaid', arabicName: 'أحمد طالب بن حميد', category: 'nabawi', hfFolder: 'Ahmed bin Talib Hamid (Murattal)' },
  { reciterId: 21136, moshafId: 10914, name: 'Abdullah Al-Qarafi', arabicName: 'عبدالله القرافي', category: 'nabawi', hfFolder: 'Abdullah Al Qarafi (Murattal)' },
  { reciterId: 21181, moshafId: 340, name: 'Muhammad Burhaji', arabicName: 'محمد برهجي', category: 'nabawi', hfFolder: 'Mohammed Barhaji (Murattal)' },
]

const HF_RECITATION_BASE =
  'https://huggingface.co/datasets/zaibihsn/Quranic-Recitation-Data/resolve/main'

/**
 * Fetches zero-bleed per-ayah Opus audio + acoustic forced-aligned millisecond
 * word-by-word timestamps from `zaibihsn/Quranic-Recitation-Data` (Apache-2.0).
 * Every word timestamp is relative to `0ms` inside its own individual ayah clip.
 */
export async function fetchHfVerseAudioByChapter(
  hfFolder: string,
  surahNumber: number,
): Promise<AyahAudioFile[]> {
  const cacheKey = `hf_v_${hfFolder}_${surahNumber}`
  const cached = readCache<AyahAudioFile[]>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const paddedSurah = String(surahNumber).padStart(3, '0')
  const folderUrl = `${HF_RECITATION_BASE}/${encodeURIComponent(hfFolder)}/Verses/${paddedSurah}`
  const payload = await fetchJsonWithTimeout<{
    verses?: Array<{
      verseId?: number
      key?: string
      audioFile?: string
      duration_ms?: number
      words?: Array<{ wordIndex?: number; startTime?: number; endTime?: number }>
    }>
  }>(`${folderUrl}/${paddedSurah}.json`)

  const files: AyahAudioFile[] = (payload.verses ?? [])
    .filter((v) => typeof v.verseId === 'number' && v.verseId >= 1 && Boolean(v.audioFile))
    .map((v) => {
      const ayahNum = v.verseId as number
      const segs: Array<[number, number, number, number]> = (v.words ?? [])
        .filter(
          (w) =>
            typeof w.wordIndex === 'number' &&
            typeof w.startTime === 'number' &&
            typeof w.endTime === 'number' &&
            w.endTime >= w.startTime,
        )
        .map((w) => {
          const idx1 = w.wordIndex as number
          return [Math.max(0, idx1 - 1), Math.max(1, idx1), w.startTime as number, w.endTime as number]
        })
      return {
        verseKey: v.key || `${surahNumber}:${ayahNum}`,
        surahNumber,
        ayahNumber: ayahNum,
        url: `${folderUrl}/${encodeURIComponent(v.audioFile as string)}`,
        duration: typeof v.duration_ms === 'number' ? v.duration_ms / 1000 : undefined,
        segments: segs.length > 0 ? segs : undefined,
      }
    })
    .sort((a, b) => a.ayahNumber - b.ayahNumber)

  if (files.length > 0) writeCache(cacheKey, files)
  return files
}

export interface WordTimedSurahResult {
  audioUrl: string
  ayahs: AyahAudioFile[]
}

/**
 * Fetches REAL recorded word-by-word millisecond timestamps from Quran Timings Library
 * (`https://quran.software/timings/v1/`, CC BY 4.0) paired with the exact MP3 URL it was aligned to.
 */
export async function fetchQuranSoftwareSurahTimings(
  recordingId: string,
  surahNumber: number,
): Promise<WordTimedSurahResult> {
  const cacheKey = `qs_timing_${recordingId}_${surahNumber}`
  const cached = readCache<WordTimedSurahResult>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{
    audio?: { url?: string }
    ayahs?: Array<{
      ayah?: number
      start?: number
      end?: number
      words?: Array<[number, number, number]>
    }>
  }>(`https://quran.software/timings/v1/recordings/${encodeURIComponent(recordingId)}/surahs/${surahNumber}.json`)

  const audioUrl = payload.audio?.url?.trim() || ''
  if (!audioUrl) {
    throw new Error('Missing audio URL in word timing file.')
  }

  const ayahs: AyahAudioFile[] = (payload.ayahs ?? [])
    .filter(
      (a) =>
        typeof a.ayah === 'number' &&
        a.ayah >= 1 &&
        typeof a.start === 'number' &&
        typeof a.end === 'number' &&
        a.end > a.start,
    )
    .map((a) => {
      const ayahNum = a.ayah as number
      const segs: Array<[number, number, number, number]> = (a.words ?? [])
        .filter((w) => Array.isArray(w) && w.length >= 3 && w[1] >= 0 && w[2] >= w[1])
        .map((w) => [Math.max(0, w[0] - 1), Math.max(1, w[0]), w[1], w[2]])
      return {
        verseKey: `${surahNumber}:${ayahNum}`,
        surahNumber,
        ayahNumber: ayahNum,
        url: audioUrl,
        startMs: a.start as number,
        endMs: a.end as number,
        segments: segs.length > 0 ? segs : undefined,
      }
    })
    .sort((a, b) => a.ayahNumber - b.ayahNumber)

  const result: WordTimedSurahResult = { audioUrl, ayahs }
  if (ayahs.length > 0) writeCache(cacheKey, result)
  return result
}

/**
 * Fetches REAL recorded word-by-word millisecond segments from Quran.com v4
 * `/chapter_recitations/{reciterId}/{surahNumber}?segments=true` (e.g. Yasser ad-Dussary = 97).
 */
export async function fetchQuranComChapterWordTimings(
  reciterId: number,
  surahNumber: number,
): Promise<WordTimedSurahResult> {
  const cacheKey = `qc_ch_seg_${reciterId}_${surahNumber}`
  const cached = readCache<WordTimedSurahResult>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{
    audio_file?: {
      audio_url?: string
      timestamps?: Array<{
        verse_key?: string
        timestamp_from?: number
        timestamp_to?: number
        segments?: number[][]
      }>
    }
  }>(`${QURAN_COM_BASE}/chapter_recitations/${reciterId}/${surahNumber}?segments=true`)

  const audioUrl = payload.audio_file?.audio_url?.trim() || ''
  if (!audioUrl) {
    throw new Error('Missing audio URL from Quran.com chapter segments.')
  }

  const ayahs: AyahAudioFile[] = (payload.audio_file?.timestamps ?? [])
    .filter(
      (t) =>
        Boolean(t.verse_key) &&
        typeof t.timestamp_from === 'number' &&
        typeof t.timestamp_to === 'number' &&
        t.timestamp_to > t.timestamp_from,
    )
    .map((t) => {
      const verseKey = t.verse_key as string
      const [, aStr] = verseKey.split(':')
      const ayahNum = Number(aStr) || 1
      const segs: Array<[number, number, number, number]> = (t.segments ?? [])
        .filter((s) => Array.isArray(s) && s.length >= 3 && s[2] >= s[1])
        .map((s) => [Math.max(0, s[0] - 1), Math.max(1, s[0]), s[1], s[2]])
      return {
        verseKey,
        surahNumber,
        ayahNumber: ayahNum,
        url: audioUrl,
        startMs: t.timestamp_from as number,
        endMs: t.timestamp_to as number,
        segments: segs.length > 0 ? segs : undefined,
      }
    })
    .sort((a, b) => a.ayahNumber - b.ayahNumber)

  const result: WordTimedSurahResult = { audioUrl, ayahs }
  if (ayahs.length > 0) writeCache(cacheKey, result)
  return result
}

export function buildEveryAyahUrl(folder: string, surahNumber: number, ayahNumber: number): string {
  return `https://everyayah.com/data/${folder}/${String(surahNumber).padStart(3, '0')}${String(ayahNumber).padStart(3, '0')}.mp3`
}

export function categorizeImam(name: string, arabicName?: string): Exclude<ReciterCategory, 'all'> {
  const combined = `${normalizeName(name)} ${arabicName ? normalizeName(arabicName) : ''}`
  if (HARAM_PATTERNS.some((rx) => rx.test(combined))) {
    return 'haram'
  }
  if (NABAWI_PATTERNS.some((rx) => rx.test(combined))) {
    return 'nabawi'
  }
  return 'other'
}

export function detectRiwayah(text: string): { key: MushafRiwayahKey | null; label: string } {
  const norm = normalizeName(text)
  if (/warsh|ورش/.test(norm)) return { key: 'warsh', label: 'Warsh' }
  if (/qalon|qalun|قالون/.test(norm)) return { key: 'qalun', label: 'Qalun' }
  if (/aldori|dori|douri|doori|duri|الدوري/.test(norm) && !/kisa/.test(norm)) {
    return { key: 'duri', label: 'Al-Duri' }
  }
  if (/shobah|shubah|shubba|شعبة/.test(norm)) return { key: 'shubah', label: "Shu'bah" }
  if (/assosi|soosi|sousi|susi|السوسي/.test(norm)) return { key: 'susi', label: 'Al-Susi' }
  if (/hafs|حفص/.test(norm)) return { key: 'hafs', label: 'Hafs' }
  return { key: null, label: 'Hafs' }
}

export function getEditionRiwayahKey(editionId: MushafEditionId): MushafRiwayahKey {
  switch (editionId) {
    case 'warsh-maghribi':
      return 'warsh'
    case 'qalun-nafi':
      return 'qalun'
    case 'duri-sudanese':
      return 'duri'
    case 'shubah-asim':
      return 'shubah'
    case 'susi-abu-amr':
      return 'susi'
    case 'hafs-madinah':
    case 'indopak-hafs':
    default:
      return 'hafs'
  }
}

export function getRiwayahDisplayName(key: MushafRiwayahKey): string {
  switch (key) {
    case 'warsh':
      return 'Warsh'
    case 'qalun':
      return 'Qalun'
    case 'duri':
      return 'Al-Duri'
    case 'shubah':
      return "Shu'bah"
    case 'susi':
      return 'Al-Susi'
    case 'hafs':
    default:
      return 'Hafs'
  }
}

function extractStyleLabel(raw: ChapterReciterRaw['style']): string {
  if (!raw) return 'Murattal'
  if (typeof raw === 'string') return raw.trim() || 'Murattal'
  return raw.name?.trim() || 'Murattal'
}

function parseStyleFromMoshafName(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes('mujawwad') || lower.includes('mojawwad')) return 'Mujawwad'
  if (lower.includes('muallim') || lower.includes("mo'lim") || lower.includes('teacher')) {
    return 'Muallim'
  }
  return 'Murattal'
}

function parseSurahList(rawList: string | undefined): number[] {
  if (!rawList) return []
  return rawList
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 114)
}

/**
 * Primary API: Quran.com v4 full-surah chapter reciters.
 */
export async function fetchChapterReciters(): Promise<ChapterReciterRaw[]> {
  const cacheKey = 'qc_chapter_reciters_en'
  const cached = readCache<ChapterReciterRaw[]>(cacheKey, LIST_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{ reciters?: ChapterReciterRaw[] }>(
    `${QURAN_COM_BASE}/resources/chapter_reciters?language=en`,
  )
  const list = Array.isArray(payload.reciters) ? payload.reciters : []
  if (list.length > 0) writeCache(cacheKey, list)
  return list
}

/**
 * Primary API: Quran.com v4 all 114 surah MP3 audio files for a chapter reciter.
 */
export async function fetchChapterAudioFiles(reciterId: number): Promise<ChapterAudioFile[]> {
  const cacheKey = `qc_chapter_audio_${reciterId}`
  const cached = readCache<ChapterAudioFile[]>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{
    audio_files?: Array<{
      chapter_id: number
      audio_url: string
      duration?: number
      file_size?: number
      format?: string
    }>
  }>(`${QURAN_COM_BASE}/chapter_recitations/${encodeURIComponent(String(reciterId))}`)

  const files: ChapterAudioFile[] = (payload.audio_files ?? [])
    .filter((item) => item && typeof item.chapter_id === 'number' && Boolean(item.audio_url))
    .map((item) => ({
      chapterNumber: item.chapter_id,
      audioUrl: normalizeAyahAudioUrl(item.audio_url),
      duration: item.duration,
      fileSize: item.file_size,
      format: item.format,
    }))
    .sort((a, b) => a.chapterNumber - b.chapterNumber)

  if (files.length > 0) writeCache(cacheKey, files)
  return files
}

/**
 * Primary API: Quran.com v4 ayah-by-ayah recitations.
 */
export async function fetchAyahRecitations(): Promise<AyahRecitationOption[]> {
  const cacheKey = 'qc_ayah_recitations_en'
  const cached = readCache<AyahRecitationOption[]>(cacheKey, LIST_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{
    recitations?: Array<{
      id: number
      reciter_name: string
      style?: string | null
      translated_name?: { name?: string | null } | null
    }>
  }>(`${QURAN_COM_BASE}/resources/recitations?language=en`)

  const list: AyahRecitationOption[] = (payload.recitations ?? []).map((item) => ({
    id: item.id,
    reciterName: item.reciter_name,
    translatedName: item.translated_name?.name || item.reciter_name,
    style: item.style ?? null,
  }))

  if (list.length > 0) writeCache(cacheKey, list)
  return list
}

/**
 * Primary API: Quran.com v4 ayah-by-ayah audio files for a specific chapter.
 * Uses per_page=300 (covers Al-Baqarah's 286 verses) and paginates if needed.
 */
export async function fetchAyahAudioByChapter(
  recitationId: number,
  chapterNumber: number,
): Promise<AyahAudioFile[]> {
  const cacheKey = `qc_ayah_audio_${recitationId}_${chapterNumber}`
  const cached = readCache<AyahAudioFile[]>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const collected: AyahAudioFile[] = []
  let page = 1
  let totalPages = 1

  while (page <= totalPages && page <= 10) {
    const payload = await fetchJsonWithTimeout<{
      audio_files?: Array<{
        verse_key: string
        url: string
        duration?: number
        segments?: number[][]
      }>
      pagination?: {
        total_pages?: number
      }
    }>(
      `${QURAN_COM_BASE}/recitations/${encodeURIComponent(String(recitationId))}/by_chapter/${encodeURIComponent(String(chapterNumber))}?fields=url,duration,segments&per_page=300&page=${page}`,
    )

    for (const item of payload.audio_files ?? []) {
      const normalizedUrl = normalizeAyahAudioUrl(item.url)
      if (!normalizedUrl || !item.verse_key) continue
      const [sNum, aNum] = item.verse_key.split(':').map(Number)
      collected.push({
        verseKey: item.verse_key,
        surahNumber: sNum || chapterNumber,
        ayahNumber: aNum || collected.length + 1,
        url: normalizedUrl,
        duration: item.duration,
        segments: item.segments,
      })
    }

    totalPages = payload.pagination?.total_pages ?? 1
    page += 1
  }

  if (collected.length > 0) writeCache(cacheKey, collected)
  return collected
}

/**
 * Primary API: Quran.com v4 verse_key -> page_number & Uthmani text map for a chapter.
 * Lightweight single call per surah (cached 12h) powering both page-follow and live word bolding.
 */
export async function fetchChapterVerseMeta(
  chapterNumber: number,
): Promise<ChapterVerseMeta> {
  const cacheKey = `qc_chapter_verse_meta_${chapterNumber}`
  const cached = readCache<ChapterVerseMeta>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const pageMap: Record<string, number> = {}
  const textMap: Record<string, string> = {}
  let page = 1
  let totalPages = 1

  while (page <= totalPages && page <= 10) {
    const payload = await fetchJsonWithTimeout<{
      verses?: Array<{
        verse_key?: string
        page_number?: number
        text_uthmani?: string
      }>
      pagination?: {
        total_pages?: number
      }
    }>(
      `${QURAN_COM_BASE}/verses/by_chapter/${encodeURIComponent(String(chapterNumber))}?fields=verse_key,page_number,text_uthmani&per_page=300&page=${page}`,
    )

    for (const item of payload.verses ?? []) {
      if (!item.verse_key) continue
      if (typeof item.page_number === 'number' && item.page_number >= 1) {
        pageMap[item.verse_key] = item.page_number
      }
      if (typeof item.text_uthmani === 'string' && item.text_uthmani.trim()) {
        textMap[item.verse_key] = item.text_uthmani.trim()
      }
    }

    totalPages = payload.pagination?.total_pages ?? 1
    page += 1
  }

  const result: ChapterVerseMeta = { pageMap, textMap }
  if (Object.keys(pageMap).length > 0 || Object.keys(textMap).length > 0) {
    writeCache(cacheKey, result)
  }
  return result
}

/**
 * Primary API: Quran.com v4 verse_key -> Madinah Mushaf page_number map for a chapter.
 * Cached alongside chapter audio so Ayah-by-Ayah auto-follow turns pages instantaneously.
 */
export async function fetchChapterVersePages(
  chapterNumber: number,
): Promise<Record<string, number>> {
  const meta = await fetchChapterVerseMeta(chapterNumber)
  return meta.pageMap
}

/**
 * Secondary Fallback API: MP3Quran.net v3 reciters with moshaf streams & surah lists.
 */
export async function fetchMp3QuranReciters(lang = 'eng'): Promise<Mp3QuranReciter[]> {
  const cacheKey = `mp3quran_reciters_${lang}`
  const cached = readCache<Mp3QuranReciter[]>(cacheKey, LIST_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<{
    reciters?: Array<{
      id: number
      name: string
      letter?: string
      moshaf?: Array<{
        id: number
        name: string
        rewaya_id?: number
        server: string
        surah_total?: number
        moshaf_type?: number
        surah_list?: string
      }>
    }>
  }>(`${MP3QURAN_BASE}/reciters?language=${encodeURIComponent(lang)}`)

  const list: Mp3QuranReciter[] = (payload.reciters ?? [])
    .map((rec) => ({
      id: rec.id,
      name: rec.name,
      letter: rec.letter,
      moshaf: (rec.moshaf ?? [])
        .filter((m) => Boolean(m.server))
        .map((m) => ({
          id: m.id,
          name: m.name || 'Hafs - Murattal',
          rewayaId: m.rewaya_id,
          server: ensureTrailingSlash(m.server),
          surahTotal: m.surah_total,
          moshafType: m.moshaf_type,
          surahList: parseSurahList(m.surah_list),
        })),
    }))
    .filter((rec) => rec.moshaf.length > 0)

  if (list.length > 0) writeCache(cacheKey, list)
  return list
}

/**
 * Fetches exact millisecond ayah-by-ayah start/end timestamps for an MP3Quran
 * `ayat_timing` moshaf ID (single full-surah MP3 with verse-level seeking).
 */
export async function fetchMp3QuranAyahTimings(
  moshafId: number,
  surahNumber: number,
): Promise<Mp3QuranAyahTiming[]> {
  const cacheKey = `mp3q_timing_${moshafId}_${surahNumber}`
  const cached = readCache<Mp3QuranAyahTiming[]>(cacheKey, AUDIO_CACHE_TTL_MS)
  if (cached) return cached

  const payload = await fetchJsonWithTimeout<
    Array<{ ayah?: number; start_time?: number; end_time?: number }>
  >(`${MP3QURAN_BASE}/ayat_timing?surah=${surahNumber}&read=${moshafId}`)

  const list: Mp3QuranAyahTiming[] = (Array.isArray(payload) ? payload : [])
    .filter(
      (row) =>
        typeof row.ayah === 'number' &&
        row.ayah >= 1 &&
        typeof row.start_time === 'number' &&
        typeof row.end_time === 'number' &&
        row.end_time > row.start_time,
    )
    .map((row) => ({
      ayah: row.ayah as number,
      startMs: row.start_time as number,
      endMs: row.end_time as number,
    }))
    .sort((a, b) => a.ayah - b.ayah)

  if (list.length > 0) writeCache(cacheKey, list)
  return list
}

function matchAyahRecitationId(
  name: string,
  style: string,
  ayahRecitations: AyahRecitationOption[],
): number | null {
  const targetName = getCoreIdentityTokens(name)
  const targetStyle = style.toLowerCase()

  const exactMatch = ayahRecitations.find((opt) => {
    const optName = getCoreIdentityTokens(opt.reciterName)
    const optStyle = (opt.style || 'murattal').toLowerCase()
    return (
      (optName === targetName || optName.includes(targetName) || targetName.includes(optName)) &&
      optStyle === targetStyle
    )
  })
  if (exactMatch) return exactMatch.id

  const nameOnly = ayahRecitations.find((opt) => {
    const optName = getCoreIdentityTokens(opt.reciterName)
    return optName === targetName || optName.includes(targetName) || targetName.includes(optName)
  })
  return nameOnly ? nameOnly.id : null
}

function findMatchingMp3Entry(
  name: string,
  style: string,
  riwayahKey: MushafRiwayahKey | null,
  mp3Reciters: Mp3QuranReciter[],
): { reciterId: number; reciterName: string; moshaf: Mp3QuranMoshaf } | undefined {
  const targetTokens = getCoreIdentityTokens(name)
  const targetLastWord = targetTokens.split(' ').slice(-1)[0] ?? ''
  const wantStyle = style.toLowerCase()

  let bestCandidate:
    | { reciterId: number; reciterName: string; moshaf: Mp3QuranMoshaf; score: number }
    | undefined

  for (const rec of mp3Reciters) {
    const recTokens = getCoreIdentityTokens(rec.name)
    const sameExact = recTokens === targetTokens
    const sharesPhrase =
      targetTokens.length >= 4 &&
      (recTokens.includes(targetTokens) || targetTokens.includes(recTokens))
    const sharesLast =
      targetLastWord.length >= 5 && recTokens.split(' ').includes(targetLastWord)

    if (!sameExact && !sharesPhrase && !sharesLast) continue

    for (const moshaf of rec.moshaf) {
      const mRiwayah = detectRiwayah(moshaf.name).key
      const mStyle = parseStyleFromMoshafName(moshaf.name).toLowerCase()
      let score = sameExact ? 50 : sharesPhrase ? 35 : 15
      if (riwayahKey && mRiwayah === riwayahKey) score += 20
      else if (mRiwayah === 'hafs' && (!riwayahKey || riwayahKey === 'hafs')) score += 10
      if (mStyle === wantStyle) score += 10
      if (moshaf.surahList.length === 114) score += 5

      if (!bestCandidate || score > bestCandidate.score) {
        bestCandidate = {
          reciterId: rec.id,
          reciterName: rec.name,
          moshaf,
          score,
        }
      }
    }
  }

  return bestCandidate && bestCandidate.score >= 30
    ? {
        reciterId: bestCandidate.reciterId,
        reciterName: bestCandidate.reciterName,
        moshaf: bestCandidate.moshaf,
      }
    : undefined
}

export interface MergedRecitersResult {
  reciters: AudioReciter[]
  primaryAvailable: boolean
  fallbackAvailable: boolean
  usedFallbackOnly: boolean
}

/**
 * Fast primary-only reciter list (returns only current Haramain imams with
 * ayah-by-ayah Quran.com v4 audio for instant startup).
 */
export async function fetchPrimaryReciters(): Promise<AudioReciter[]> {
  const [chapterRes, ayahRes] = await Promise.allSettled([
    fetchChapterReciters(),
    fetchAyahRecitations(),
  ])
  const chapterReciters = chapterRes.status === 'fulfilled' ? chapterRes.value : []
  const ayahRecitations = ayahRes.status === 'fulfilled' ? ayahRes.value : []
  if (chapterReciters.length === 0) return []

  const list: AudioReciter[] = []
  const seenKeys = new Set<string>()
  for (const raw of chapterReciters) {
    if (/streaming/i.test(raw.name)) continue
    const displayName = raw.translated_name?.name?.trim() || raw.name.trim()
    const category = categorizeImam(displayName, raw.arabic_name ?? undefined)
    if (category === 'other') continue

    const style = extractStyleLabel(raw.style)
    const riwayahRaw = raw.qirat?.name || 'Hafs'
    const { key: riwayahKey, label: riwayahLabel } = detectRiwayah(riwayahRaw)
    const ayahRecitationId = matchAyahRecitationId(raw.name, style, ayahRecitations)
    if (ayahRecitationId === null) continue

    const dedupeKey = `${getCoreIdentityTokens(raw.name)}|${style.toLowerCase()}|${riwayahKey ?? 'hafs'}`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    list.push({
      uid: `qc:${raw.id}`,
      source: 'quran-com',
      id: raw.id,
      ayahRecitationId,
      name: displayName,
      arabicName:
        raw.arabic_name?.trim() || (/sudais|sudaes|sudays/i.test(displayName) ? 'عبدالرحمن السديس' : undefined),
      style,
      riwayahLabel,
      riwayahKey: riwayahKey ?? 'hafs',
      category,
      supportsAyahByAyah: true,
    })
  }

  return list
}

/**
 * Returns strictly the current imams of Masjid al-Haram (Makkah) and Masjid
 * an-Nabawi (Madinah) that have ayah-by-ayah audio:
 * - Quran.com v4 (word-level segments + ayah MP3s) for Sudais
 * - MP3Quran `ayat_timing` (millisecond ayah boundaries) for the other 17 imams
 */
export async function fetchMergedReciters(): Promise<MergedRecitersResult> {
  const [chapterRes, ayahRes, mp3Res] = await Promise.allSettled([
    fetchChapterReciters(),
    fetchAyahRecitations(),
    fetchMp3QuranReciters('eng'),
  ])

  const chapterReciters = chapterRes.status === 'fulfilled' ? chapterRes.value : []
  const ayahRecitations = ayahRes.status === 'fulfilled' ? ayahRes.value : []
  const mp3Reciters = mp3Res.status === 'fulfilled' ? mp3Res.value : []

  const primaryAvailable = chapterReciters.length > 0
  const fallbackAvailable = mp3Reciters.length > 0

  if (!primaryAvailable && !fallbackAvailable) {
    throw new Error('Unable to load reciters right now. Please try again.')
  }

  const merged: AudioReciter[] = []
  const seenKeys = new Set<string>()

  // 1. Current Haramain imams with Quran.com v4 ayah-by-ayah audio (Sudais — includes word segments)
  for (const raw of chapterReciters) {
    if (/streaming/i.test(raw.name)) continue
    const displayName = raw.translated_name?.name?.trim() || raw.name.trim()
    const category = categorizeImam(displayName, raw.arabic_name ?? undefined)
    if (category === 'other') continue

    const style = extractStyleLabel(raw.style)
    const riwayahRaw = raw.qirat?.name || 'Hafs'
    const { key: riwayahKey, label: riwayahLabel } = detectRiwayah(riwayahRaw)
    const ayahRecitationId = matchAyahRecitationId(raw.name, style, ayahRecitations)
    if (ayahRecitationId === null) continue

    const dedupeKey = `${getCoreIdentityTokens(raw.name)}|${style.toLowerCase()}|${riwayahKey ?? 'hafs'}`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    const fallbackMp3Quran = findMatchingMp3Entry(raw.name, style, riwayahKey, mp3Reciters)
    merged.push({
      uid: `qc:${raw.id}`,
      source: 'quran-com',
      id: raw.id,
      ayahRecitationId,
      name: displayName,
      arabicName:
        raw.arabic_name?.trim() || (/sudais|sudaes|sudays/i.test(displayName) ? 'عبدالرحمن السديس' : undefined),
      style,
      riwayahLabel,
      riwayahKey: riwayahKey ?? 'hafs',
      category,
      fallbackMp3Quran,
      supportsAyahByAyah: true,
    })
  }

  // 2. Remaining current Haramain imams with verified live MP3Quran `ayat_timing` ayah-by-ayah data
  const mp3ById = new Map(mp3Reciters.map((r) => [r.id, r]))
  for (const curated of CURATED_HARAMAIN_MP3_READS) {
    const rec = mp3ById.get(curated.reciterId)
    if (!rec) continue
    const moshaf = rec.moshaf.find((m) => m.id === curated.moshafId)
    if (!moshaf) continue

    const dedupeKey = `${getCoreIdentityTokens(curated.name)}|murattal|hafs`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    merged.push({
      uid: `mp3:${curated.reciterId}:${curated.moshafId}`,
      source: 'mp3quran',
      id: curated.reciterId,
      ayahRecitationId: null,
      mp3TimingReadId: curated.moshafId,
      hfFolder: curated.hfFolder,
      name: curated.name,
      arabicName: curated.arabicName,
      style: 'Murattal',
      riwayahLabel: 'Hafs',
      riwayahKey: 'hafs',
      category: curated.category,
      mp3QuranMoshaf: moshaf,
      supportsAyahByAyah: true,
    })
  }

  // Sort: Makkah first, then Madinah, Quran.com primary before timed MP3Quran, then alphabetical
  const categoryRank: Record<Exclude<ReciterCategory, 'all'>, number> = {
    haram: 0,
    nabawi: 1,
    other: 2,
  }
  merged.sort((a, b) => {
    if (categoryRank[a.category] !== categoryRank[b.category]) {
      return categoryRank[a.category] - categoryRank[b.category]
    }
    if (a.source !== b.source) {
      return a.source === 'quran-com' ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })

  return {
    reciters: merged,
    primaryAvailable,
    fallbackAvailable,
    usedFallbackOnly: !primaryAvailable && fallbackAvailable,
  }
}

/**
 * Resolves a fallback MP3Quran stream URL for stream-level error recovery.
 */
export async function findMp3QuranFallbackUrl(
  reciter: AudioReciter,
  surahNumber: number,
): Promise<string | null> {
  if (reciter.fallbackMp3Quran) {
    const { moshaf } = reciter.fallbackMp3Quran
    if (moshaf.surahList.length === 0 || moshaf.surahList.includes(surahNumber)) {
      return buildMp3QuranSurahUrl(moshaf, surahNumber)
    }
  }

  try {
    const mp3Reciters = await fetchMp3QuranReciters('eng')
    const matched = findMatchingMp3Entry(
      reciter.name,
      reciter.style,
      reciter.riwayahKey,
      mp3Reciters,
    )
    if (
      matched &&
      (matched.moshaf.surahList.length === 0 || matched.moshaf.surahList.includes(surahNumber))
    ) {
      return buildMp3QuranSurahUrl(matched.moshaf, surahNumber)
    }
  } catch {
    return null
  }
  return null
}
