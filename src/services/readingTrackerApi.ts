import BaseService from '@/services/BaseService'
import type {
  ReadingContentType,
  ReadingSession,
  StartReadingSessionInput,
} from '@/types/readingTracker'

const LOCAL_PREFIX = 'qb_reading_tracker_v1:'

function storageKey(userId: string): string {
  return `${LOCAL_PREFIX}${userId.trim().toLowerCase()}`
}

function readLocalSessions(userId: string): ReadingSession[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // Enforce per-user isolation strictly on read
    return parsed.filter((r): r is ReadingSession => r && r.user_id === userId)
  } catch {
    return []
  }
}

function writeLocalSessions(userId: string, sessions: ReadingSession[]): void {
  if (!userId) return
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(sessions))
  } catch {
    /* Ignore quota errors */
  }
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `rs-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export interface TrackerDataResult {
  sessions: ReadingSession[]
  source: 'api' | 'local'
}

/**
 * Load all reading sessions for the authenticated user.
 * Calls the backend API first (`GET /reading-sessions` using Bearer JWT).
 * Falls back cleanly to per-user localStorage if the external backend
 * has not yet deployed the `/reading-sessions` endpoints.
 */
export async function fetchReadingSessions(userId: string): Promise<TrackerDataResult> {
  if (!userId) return { sessions: [], source: 'local' }
  try {
    const { data } = await BaseService.get<ReadingSession[] | { sessions: ReadingSession[] }>(
      '/reading-sessions',
    )
    const rows = Array.isArray(data) ? data : Array.isArray(data?.sessions) ? data.sessions : []
    writeLocalSessions(userId, rows)
    return { sessions: rows, source: 'api' }
  } catch {
    return { sessions: readLocalSessions(userId), source: 'local' }
  }
}

/**
 * Start a reading session (or return the existing active in_progress session
 * for the same content item to avoid duplicate active sessions).
 */
export async function startReadingSession(
  userId: string,
  input: StartReadingSessionInput,
): Promise<{ session: ReadingSession; source: 'api' | 'local'; alreadyActive: boolean }> {
  const existing = readLocalSessions(userId).find(
    (s) =>
      s.status === 'in_progress' &&
      s.content_type === input.content_type &&
      s.content_id === input.content_id,
  )
  if (existing) {
    return { session: existing, source: 'local', alreadyActive: true }
  }

  try {
    const { data } = await BaseService.post<ReadingSession>('/reading-sessions', input)
    const all = [data, ...readLocalSessions(userId).filter((s) => s.id !== data.id)]
    writeLocalSessions(userId, all)
    return { session: data, source: 'api', alreadyActive: false }
  } catch {
    const nowIso = new Date().toISOString()
    const created: ReadingSession = {
      id: makeId(),
      user_id: userId,
      content_id: input.content_id,
      content_title: input.content_title,
      content_category: input.content_category,
      content_type: input.content_type,
      started_at: nowIso,
      completed_at: null,
      duration_seconds: 0,
      status: 'in_progress',
      created_at: nowIso,
      updated_at: nowIso,
    }
    const all = [created, ...readLocalSessions(userId)]
    writeLocalSessions(userId, all)
    return { session: created, source: 'local', alreadyActive: false }
  }
}

/**
 * Mark a Dua or Zikr reading session as completed.
 * Prevents duplicate completion clicks by checking status / short debounce window.
 */
export async function completeReadingSession(
  userId: string,
  input: StartReadingSessionInput,
  activeSessionId?: string | null,
): Promise<{ session: ReadingSession; source: 'api' | 'local'; deduplicated: boolean }> {
  const current = readLocalSessions(userId)
  const active = activeSessionId
    ? current.find((s) => s.id === activeSessionId)
    : current.find(
        (s) =>
          s.status === 'in_progress' &&
          s.content_type === input.content_type &&
          s.content_id === input.content_id,
      )

  if (active && active.status === 'completed') {
    return { session: active, source: 'local', deduplicated: true }
  }

  // Prevent accidental double-click completions within 4 seconds
  const nowMs = Date.now()
  const recentDup = current.find(
    (s) =>
      s.status === 'completed' &&
      s.content_type === input.content_type &&
      s.content_id === input.content_id &&
      s.completed_at &&
      nowMs - new Date(s.completed_at).getTime() < 4000,
  )
  if (recentDup) {
    return { session: recentDup, source: 'local', deduplicated: true }
  }

  const nowIso = new Date(nowMs).toISOString()
  const startedAt = active?.started_at || nowIso
  const durationSeconds = Math.max(
    1,
    Math.round((nowMs - new Date(startedAt).getTime()) / 1000),
  )

  if (active) {
    try {
      const { data } = await BaseService.patch<ReadingSession>(
        `/reading-sessions/${active.id}/complete`,
        { completed_at: nowIso, duration_seconds: durationSeconds },
      )
      writeLocalSessions(
        userId,
        current.map((s) => (s.id === active.id ? data : s)),
      )
      return { session: data, source: 'api', deduplicated: false }
    } catch {
      const updated: ReadingSession = {
        ...active,
        completed_at: nowIso,
        duration_seconds: durationSeconds,
        status: 'completed',
        updated_at: nowIso,
      }
      writeLocalSessions(
        userId,
        current.map((s) => (s.id === active.id ? updated : s)),
      )
      return { session: updated, source: 'local', deduplicated: false }
    }
  }

  // One-tap completion (no pre-existing active session) — create & complete atomically
  try {
    const { data } = await BaseService.post<ReadingSession>('/reading-sessions', {
      ...input,
      status: 'completed',
      started_at: startedAt,
      completed_at: nowIso,
      duration_seconds: durationSeconds,
    })
    writeLocalSessions(userId, [data, ...current])
    return { session: data, source: 'api', deduplicated: false }
  } catch {
    const created: ReadingSession = {
      id: makeId(),
      user_id: userId,
      content_id: input.content_id,
      content_title: input.content_title,
      content_category: input.content_category,
      content_type: input.content_type,
      started_at: startedAt,
      completed_at: nowIso,
      duration_seconds: durationSeconds,
      status: 'completed',
      created_at: nowIso,
      updated_at: nowIso,
    }
    writeLocalSessions(userId, [created, ...current])
    return { session: created, source: 'local', deduplicated: false }
  }
}

export async function abandonReadingSession(
  userId: string,
  sessionId: string,
): Promise<ReadingSession | null> {
  const current = readLocalSessions(userId)
  const target = current.find((s) => s.id === sessionId)
  if (!target || target.status !== 'in_progress') return null

  const nowIso = new Date().toISOString()
  const durationSeconds = Math.max(
    0,
    Math.round((Date.now() - new Date(target.started_at).getTime()) / 1000),
  )
  try {
    const { data } = await BaseService.patch<ReadingSession>(
      `/reading-sessions/${sessionId}/abandon`,
      { duration_seconds: durationSeconds },
    )
    writeLocalSessions(
      userId,
      current.map((s) => (s.id === sessionId ? data : s)),
    )
    return data
  } catch {
    const updated: ReadingSession = {
      ...target,
      duration_seconds: durationSeconds,
      status: 'abandoned',
      updated_at: nowIso,
    }
    writeLocalSessions(
      userId,
      current.map((s) => (s.id === sessionId ? updated : s)),
    )
    return updated
  }
}

export async function deleteReadingSession(userId: string, sessionId: string): Promise<void> {
  try {
    await BaseService.delete(`/reading-sessions/${sessionId}`)
  } catch {
    /* Fallback to local removal */
  }
  const next = readLocalSessions(userId).filter((s) => s.id !== sessionId)
  writeLocalSessions(userId, next)
}

export function getActiveSessionForItem(
  sessions: ReadingSession[],
  contentType: ReadingContentType,
  contentId: string,
): ReadingSession | undefined {
  return sessions.find(
    (s) =>
      s.status === 'in_progress' &&
      s.content_type === contentType &&
      s.content_id === contentId,
  )
}
