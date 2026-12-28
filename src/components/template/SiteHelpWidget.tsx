import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import type { HelpMessage } from '@/@types/quran'
import SvgIcon from '@/components/shared/SvgIcon'
import {
  INITIAL_CHAT_SUGGESTIONS,
  ROTATING_CHAT_PLACEHOLDERS,
  sendChatMessage,
  type ChatHistoryItem,
} from '@/services/chatApi'
import { cn } from '@/utils/classNames'
import {
  AI_BACKDROP_TRANSITION,
  AI_CONTENT_TRANSITION,
  AI_MORPH_SPRING,
  APPLE_EASE,
  APPLE_SNAPPY_SPRING,
  LAYOUT_IDS,
  PILL_HOVER,
  PILL_TAP,
} from '@/utils/motion'

interface WorkspaceMessage extends HelpMessage {
  hasRagSources?: boolean
  error?: boolean
  retryQuery?: string
}

interface ChatSession {
  id: string
  title: string
  updatedAt: number
  messages: WorkspaceMessage[]
  suggestions: string[]
}

const SESSIONS_STORAGE_KEY = 'qb_ai_sessions_v1'
const MAX_SESSIONS = 12

const INITIAL_GREETING: WorkspaceMessage = {
  id: 'welcome-0',
  fromGuide: true,
  text: 'Assalamu alaikum. What would you like to explore?',
  welcomeNote:
    'Ask about Qur’an verses, translations, Duas, Hadith, or Islamic guidance grounded in verified sources.',
}

function createFreshSession(): ChatSession {
  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Conversation',
    updatedAt: Date.now(),
    messages: [INITIAL_GREETING],
    suggestions: [...INITIAL_CHAT_SUGGESTIONS],
  }
}

function loadSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [createFreshSession()]
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY)
    if (!raw) return [createFreshSession()]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) return [createFreshSession()]
    const valid = parsed.filter(
      (item): item is ChatSession =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ChatSession).id === 'string' &&
        typeof (item as ChatSession).title === 'string' &&
        Array.isArray((item as ChatSession).messages) &&
        Array.isArray((item as ChatSession).suggestions),
    )
    return valid.length > 0 ? valid.slice(0, MAX_SESSIONS) : [createFreshSession()]
  } catch {
    return [createFreshSession()]
  }
}

function persistSessions(sessions: ChatSession[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS)),
    )
  } catch {
    /* Ignore storage quota errors */
  }
}

function formatSessionTime(timestamp: number): string {
  const diffMin = Math.floor((Date.now() - timestamp) / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function SiteHelpWidget() {
  const location = useLocation()
  const navigate = useNavigate()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  const [open, setOpen] = useState(false)
  const [morphing, setMorphing] = useState(false)
  const [mobileSessionsOpen, setMobileSessionsOpen] = useState(false)
  const [sessionsState, setSessionsState] = useState<{
    sessions: ChatSession[]
    activeId: string
  }>(() => {
    const initial = loadSessions()
    return { sessions: initial, activeId: initial[0].id }
  })
  const sessions = sessionsState.sessions
  const activeSessionId = sessionsState.activeId
  const setSessions = (updater: (prev: ChatSession[]) => ChatSession[]) =>
    setSessionsState((curr) => ({ ...curr, sessions: updater(curr.sessions) }))
  const setActiveSessionId = (id: string) =>
    setSessionsState((curr) => ({ ...curr, activeId: id }))
  const [input, setInput] = useState('')
  const [inputFocused, setInputFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId],
  )

  useEffect(() => {
    persistSessions(sessions)
  }, [sessions])

  useEffect(() => {
    if (!open || input.length > 0 || inputFocused) return
    const id = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_CHAT_PLACEHOLDERS.length)
    }, 3500)
    return () => window.clearInterval(id)
  }, [open, input, inputFocused])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => {
      questionRef.current?.focus({ preventScroll: true })
    }, 90)
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        setMobileSessionsOpen(false)
        requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [activeSession.messages, loading, open])

  useEffect(() => {
    setOpen(false)
    setMobileSessionsOpen(false)
  }, [location.pathname])

  if (location.pathname === '/assistant') {
    return null
  }

  const closePanel = (restoreFocus = true) => {
    setOpen(false)
    setMobileSessionsOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
    }
  }

  const handleNewSession = () => {
    const fresh = createFreshSession()
    setSessionsState((curr) => ({
      sessions: [fresh, ...curr.sessions].slice(0, MAX_SESSIONS),
      activeId: fresh.id,
    }))
    setInput('')
    setMobileSessionsOpen(false)
    if (questionRef.current) {
      questionRef.current.style.height = 'auto'
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }))
    }
  }

  const handleDeleteSession = (id: string) => {
    setSessionsState((curr) => {
      const remaining = curr.sessions.filter((s) => s.id !== id)
      if (remaining.length === 0) {
        const fresh = createFreshSession()
        return { sessions: [fresh], activeId: fresh.id }
      }
      return {
        sessions: remaining,
        activeId: curr.activeId === id ? remaining[0].id : curr.activeId,
      }
    })
  }

  const answer = async (value: string, isRetry = false) => {
    const text = value.trim().slice(0, 500)
    if (!text || loading) return

    const sessionId = activeSession.id
    const history: ChatHistoryItem[] = activeSession.messages
      .filter((msg) => msg.id !== 'welcome-0' && !msg.error)
      .map((msg) => ({
        role: msg.fromGuide ? 'assistant' : 'user',
        content: msg.text,
      }))

    const now = Date.now()
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s
        const nextMessages = isRetry
          ? s.messages.filter((m) => !(m.error && m.retryQuery === text))
          : [...s.messages, { id: `u-${now}`, fromGuide: false, text }]
        const isFirstUserMsg = s.title === 'New Conversation' && !isRetry
        return {
          ...s,
          title: isFirstUserMsg ? text.slice(0, 42) : s.title,
          updatedAt: now,
          messages: nextMessages.length > 40 ? nextMessages.slice(nextMessages.length - 40) : nextMessages,
        }
      }),
    )

    if (!isRetry) {
      setInput('')
      if (questionRef.current) {
        questionRef.current.style.height = 'auto'
      }
    }

    setLoading(true)
    try {
      const result = await sendChatMessage(text, history)
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s
          const nextMessages: WorkspaceMessage[] = [
            ...s.messages,
            {
              id: `g-${Date.now()}`,
              fromGuide: true,
              text: result.reply,
              hasRagSources: Boolean(result.hasRagSources),
            },
          ]
          return {
            ...s,
            updatedAt: Date.now(),
            messages:
              nextMessages.length > 40 ? nextMessages.slice(nextMessages.length - 40) : nextMessages,
            suggestions:
              result.suggestions && result.suggestions.length > 0
                ? result.suggestions
                : s.suggestions,
          }
        }),
      )
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Quran Bytes AI right now. Please try again.'
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s
          return {
            ...s,
            updatedAt: Date.now(),
            messages: [
              ...s.messages,
              {
                id: `e-${Date.now()}`,
                fromGuide: true,
                text: errorText,
                error: true,
                retryQuery: text,
              },
            ],
          }
        }),
      )
    } finally {
      setLoading(false)
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }))
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void answer(input)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (input.trim() && !loading) {
        void answer(input)
      }
    }
  }

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600)
    } catch {
      /* Ignore clipboard denial */
    }
  }

  const sessionListContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-[#103727]/10 px-4 py-4">
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#103727] text-[#ded0a0]"
          aria-hidden="true"
        >
          <svg className="h-5 w-5" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
            <use href="#icon-star" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="truncate font-serif text-lg font-medium leading-tight text-[#103727]">
            Quran Bytes AI
          </p>
          <p className="truncate text-[11px] text-[#545e52]">Qur’an &amp; Sunnah RAG</p>
        </div>
      </div>

      <div className="p-3">
        <motion.button
          type="button"
          id="help-reset"
          whileHover={PILL_HOVER}
          whileTap={PILL_TAP}
          transition={APPLE_SNAPPY_SPRING}
          onClick={handleNewSession}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-full bg-[#103727] px-4 text-xs font-medium text-[#FAF6EE] transition-colors hover:bg-[#17523e]"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          <span>New Session</span>
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 pb-3" aria-label="Recent conversations">
        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6a7262]">
          Recent Sessions
        </p>
        <ul className="space-y-1">
          {sessions.map((session) => {
            const isActive = session.id === activeSession.id
            return (
              <li key={session.id} className="group relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSessionId(session.id)
                    setMobileSessionsOpen(false)
                  }}
                  className={cn(
                    'flex w-full flex-col rounded-xl px-3 py-2 pr-8 text-left transition-colors',
                    isActive
                      ? 'bg-white text-[#103727] shadow-sm ring-1 ring-[#103727]/10'
                      : 'text-[#394238] hover:bg-white/60',
                  )}
                >
                  <span className="truncate text-xs font-medium">{session.title}</span>
                  <span className="mt-0.5 text-[10px] text-[#6a7262]">
                    {formatSessionTime(session.updatedAt)}
                  </span>
                </button>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Delete conversation ${session.title}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteSession(session.id)
                    }}
                    className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs text-[#6a7262] opacity-60 transition-colors hover:bg-[#f4dfd9] hover:text-[#8c3224] hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                  >
                    ×
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="qb-ai-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={AI_BACKDROP_TRANSITION}
            className="fixed inset-0 z-[210] bg-[#0b1912]/30 backdrop-blur-[4px]"
            aria-hidden="true"
            onClick={() => closePanel(true)}
          />
        )}
      </AnimatePresence>

      {!open ? (
        <motion.button
          key="qb-ai-pill"
          ref={toggleRef}
          layoutId={LAYOUT_IDS.aiMorph}
          transition={AI_MORPH_SPRING}
          whileHover={PILL_HOVER}
          whileTap={PILL_TAP}
          onLayoutAnimationStart={() => setMorphing(true)}
          onLayoutAnimationComplete={() => setMorphing(false)}
          style={{
            borderRadius: 9999,
            willChange: morphing ? 'transform, opacity' : 'auto',
          }}
          className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] right-[max(20px,env(safe-area-inset-right))] z-[150] inline-flex h-[50px] cursor-pointer items-center gap-2.5 border border-[#8e956f]/60 bg-[#103727] px-4 text-[#FAF6EE] shadow-[0_12px_32px_-8px_rgba(16,55,39,0.48)] transition-colors hover:bg-[#17523e] sm:px-5"
          id="help-toggle"
          type="button"
          aria-label="Ask Quran Bytes AI"
          aria-controls="help-panel"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <svg
            className="h-5 w-5 shrink-0 text-[#ded0a0]"
            viewBox="0 0 28 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M23 13.5a9.5 9.5 0 0 1-9.5 9.5c-1.5 0-3-.35-4.25-.95L4 24l1.9-5.25A9.5 9.5 0 1 1 23 13.5Z" />
            <path d="M9 11h9M9 15h6" />
          </svg>
          <span className="hidden text-sm font-medium tracking-[0.01em] sm:inline">
            Ask AI
          </span>
        </motion.button>
      ) : (
        <motion.section
          key="qb-ai-workspace"
          layoutId={LAYOUT_IDS.aiMorph}
          transition={AI_MORPH_SPRING}
          onLayoutAnimationStart={() => setMorphing(true)}
          onLayoutAnimationComplete={() => setMorphing(false)}
          style={{
            borderRadius: 24,
            willChange: morphing ? 'transform, opacity' : 'auto',
          }}
          className="fixed inset-2.5 z-[220] mx-auto my-auto flex max-h-[820px] max-w-[1140px] flex-col overflow-hidden border border-[#103727]/15 bg-[#FAF6EE]/95 shadow-[0_32px_90px_-24px_rgba(16,55,39,0.4)] backdrop-blur-xl sm:inset-5 md:flex-row lg:inset-8"
          id="help-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={AI_CONTENT_TRANSITION}
            className="flex min-h-0 flex-1 flex-col md:flex-row"
          >
            {/* Desktop Recent Sessions Sidebar */}
            <aside
              className="hidden w-[260px] shrink-0 border-r border-[#103727]/10 bg-[#f2ecdf]/70 md:block"
              aria-label="Chat sessions sidebar"
            >
              {sessionListContent}
            </aside>

            {/* Mobile Sessions Drawer */}
            <AnimatePresence>
              {mobileSessionsOpen && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2, ease: APPLE_EASE }}
                  className="absolute inset-y-0 left-0 z-20 w-[260px] border-r border-[#103727]/15 bg-[#FAF6EE] shadow-xl md:hidden"
                >
                  <div className="flex items-center justify-end border-b border-[#103727]/10 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setMobileSessionsOpen(false)}
                      className="inline-flex h-8 items-center rounded-full border border-[#103727]/15 bg-white/80 px-3 text-xs font-medium text-[#103727]"
                    >
                      Done
                    </button>
                  </div>
                  <div className="h-[calc(100%-49px)]">{sessionListContent}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Main Chat Column */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#103727]/10 bg-[#FAF6EE]/80 px-4 py-3 sm:px-6 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileSessionsOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#103727]/15 bg-white/75 px-3 text-xs font-medium text-[#103727] md:hidden"
                  >
                    Sessions
                  </button>
                  <div className="min-w-0">
                    <h2
                      id="help-title"
                      className="truncate font-serif text-lg font-medium leading-tight text-[#103727] sm:text-xl"
                    >
                      {activeSession.title === 'New Conversation'
                        ? 'Quran Bytes AI Assistant'
                        : activeSession.title}
                    </h2>
                    <p className="hidden truncate text-[11px] text-[#545e52] sm:block">
                      Grounded in Qur’an verses &amp; cited Islamic guidance
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closePanel(false)
                      navigate('/assistant')
                    }}
                    className="hidden h-8 items-center gap-1 rounded-full border border-[#103727]/15 bg-white/70 px-3.5 text-xs font-medium text-[#103727] transition-colors hover:bg-white sm:inline-flex"
                  >
                    <span>Full Page</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                  <motion.button
                    id="help-close"
                    type="button"
                    whileHover={PILL_HOVER}
                    whileTap={PILL_TAP}
                    transition={APPLE_SNAPPY_SPRING}
                    aria-label="Close AI workspace"
                    onClick={() => closePanel(true)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#103727]/20 bg-white/85 px-3.5 text-xs font-medium text-[#103727] transition-colors hover:bg-white"
                  >
                    <span>Close</span>
                    <span aria-hidden="true">✕</span>
                  </motion.button>
                </div>
              </header>

              {/* Thread */}
              <div
                ref={messagesRef}
                className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
                id="help-messages"
                role="log"
                aria-live="polite"
                aria-relevant="additions"
                aria-label="AI conversation"
                tabIndex={0}
              >
                <div className="mx-auto flex max-w-3xl flex-col gap-4">
                  {activeSession.messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: APPLE_EASE }}
                      className={cn(
                        'flex items-start gap-2.5',
                        msg.fromGuide ? 'justify-start' : 'justify-end',
                      )}
                    >
                      {msg.fromGuide && (
                        <span
                          className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#103727]/15 bg-[#e6ede3] text-[10px] font-bold text-[#103727]"
                          aria-hidden="true"
                        >
                          QB
                        </span>
                      )}
                      <div
                        className={cn(
                          'max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[78%]',
                          msg.fromGuide
                            ? 'rounded-tl-sm border border-[#103727]/12 bg-white/90 text-[#171c18] shadow-sm'
                            : 'rounded-tr-sm bg-[#103727] text-[#FAF6EE]',
                        )}
                      >
                        <div className="mb-1.5 flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span
                              className={cn(
                                'text-[10px] font-semibold uppercase tracking-[0.12em]',
                                msg.fromGuide ? 'text-[#545e52]' : 'text-[#d1d8c6]',
                              )}
                            >
                              {msg.fromGuide ? 'Quran Bytes AI' : 'You'}
                            </span>
                            {msg.hasRagSources && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#103727]/20 bg-[#e6f3ec] px-2 py-0.5 text-[10px] font-semibold text-[#103727]">
                                <svg
                                  className="h-2.5 w-2.5 shrink-0"
                                  viewBox="0 0 20 20"
                                  fill="none"
                                  aria-hidden="true"
                                >
                                  <path
                                    d="m5 10 3.2 3.2L15 6.5"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                                <span className="hidden sm:inline">Qur’an Reference Verified</span>
                                <span className="sm:hidden">Verified</span>
                              </span>
                            )}
                          </div>
                          {msg.fromGuide &&
                            msg.id !== 'welcome-0' &&
                            !msg.error &&
                            typeof navigator !== 'undefined' &&
                            'clipboard' in navigator && (
                              <button
                                type="button"
                                className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#545e52] transition-colors hover:bg-[#eef2e6] hover:text-[#103727]"
                                aria-label={copiedId === msg.id ? 'Reply copied' : 'Copy this reply'}
                                onClick={() => void handleCopy(msg.id, msg.text)}
                              >
                                {copiedId === msg.id ? 'Copied' : 'Copy'}
                              </button>
                            )}
                        </div>
                        <p dir="auto" className="whitespace-pre-line leading-relaxed">
                          {msg.text}
                        </p>
                        {msg.welcomeNote && (
                          <p className="mt-2 text-xs leading-relaxed text-[#4e594d]">
                            {msg.welcomeNote}
                          </p>
                        )}
                        {msg.error && msg.retryQuery && (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => void answer(msg.retryQuery!, true)}
                            className="mt-2.5 inline-flex items-center rounded-full border border-[#8c3224]/30 bg-[#f9ece9] px-3 py-1 text-xs font-semibold text-[#8c3224] transition-colors hover:bg-[#f4dfd9]"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}

                  {loading && (
                    <div
                      className="flex items-start gap-2.5 justify-start"
                      role="status"
                      aria-live="polite"
                    >
                      <span
                        className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#103727]/15 bg-[#e6ede3] text-[10px] font-bold text-[#103727]"
                        aria-hidden="true"
                      >
                        QB
                      </span>
                      <div className="rounded-2xl rounded-tl-sm border border-[#103727]/12 bg-white/90 px-4 py-3 shadow-sm">
                        <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#545e52]">
                          Quran Bytes AI
                        </span>
                        <p className="flex items-center gap-1.5 py-0.5 text-xs text-[#4e594d]">
                          <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.3s]" />
                          <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.15s]" />
                          <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727]" />
                          <span className="ml-1">Consulting Qur’an sources…</span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Suggestions & Composer */}
              <div className="shrink-0 border-t border-[#103727]/10 bg-[#FAF6EE]/85 px-4 pb-3.5 pt-3 sm:px-6">
                <div className="mx-auto max-w-3xl">
                  <div
                    className="mb-2.5 flex flex-wrap gap-2"
                    id="help-suggestions"
                    aria-label="Suggested questions"
                  >
                    {activeSession.suggestions.map((suggestion) => (
                      <motion.button
                        key={suggestion}
                        type="button"
                        data-question={suggestion}
                        disabled={loading}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={APPLE_SNAPPY_SPRING}
                        onClick={() => void answer(suggestion)}
                        className="rounded-full border border-[#103727]/15 bg-white/80 px-3 py-1 text-xs font-medium text-[#103727] transition-colors hover:border-[#103727]/35 hover:bg-white disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        {suggestion}
                      </motion.button>
                    ))}
                  </div>

                  <form
                    className="flex items-end gap-2 rounded-2xl border border-[#103727]/20 bg-white px-3.5 py-2 shadow-sm focus-within:border-[#103727]"
                    id="help-form"
                    onSubmit={handleSubmit}
                  >
                    <label className="sr-only" htmlFor="help-question">
                      Ask a question about the Qur’an or Islam
                    </label>
                    <textarea
                      ref={questionRef}
                      id="help-question"
                      name="question"
                      rows={1}
                      dir="auto"
                      placeholder={ROTATING_CHAT_PLACEHOLDERS[placeholderIndex]}
                      maxLength={500}
                      autoComplete="off"
                      aria-describedby="help-composer-hint"
                      required
                      disabled={loading}
                      value={input}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      onChange={(event) => {
                        setInput(event.target.value)
                        const el = event.currentTarget
                        el.style.height = 'auto'
                        el.style.height = `${Math.min(el.scrollHeight, 108)}px`
                      }}
                      onKeyDown={handleKeyDown}
                      className="max-h-[108px] flex-1 resize-none bg-transparent py-1.5 text-sm text-[#171c18] outline-none placeholder:text-[#7c8476]"
                    />
                    <motion.button
                      type="submit"
                      aria-label="Send question"
                      disabled={loading || !input.trim()}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      transition={APPLE_SNAPPY_SPRING}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#103727] text-[#FAF6EE] transition-colors hover:bg-[#17523e] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <SvgIcon name="icon-arrow" />
                    </motion.button>
                  </form>

                  <span className="sr-only" id="help-composer-hint">
                    Enter sends your question. Shift and Enter adds a new line.
                  </span>
                  <p className="help-privacy mt-2 text-center text-[11px] text-[#6a7262]">
                    Powered by Quran Bytes AI · Qur’an &amp; Islamic guidance only.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.section>
      )}
    </>
  )
}

export default SiteHelpWidget
