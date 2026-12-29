import {
  useEffect,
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

interface CompactMessage extends HelpMessage {
  hasRagSources?: boolean
  error?: boolean
  retryQuery?: string
}

const INITIAL_GREETING: CompactMessage = {
  id: 'welcome-0',
  fromGuide: true,
  text: 'Assalamu alaikum. What would you like to explore?',
  welcomeNote:
    'Ask about Qur’an verses, translations, Duas, Hadith, or Islamic guidance grounded in verified sources.',
}

export function SiteHelpWidget() {
  const location = useLocation()
  const navigate = useNavigate()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<CompactMessage[]>([INITIAL_GREETING])
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_CHAT_SUGGESTIONS)
  const [input, setInput] = useState('')
  const [inputFocused, setInputFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!open || input.length > 0 || inputFocused) return
    const id = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_CHAT_PLACEHOLDERS.length)
    }, 3500)
    return () => window.clearInterval(id)
  }, [open, input, inputFocused])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      questionRef.current?.focus({ preventScroll: true })
    }, 80)
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        toggleRef.current &&
        !toggleRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [messages, loading, open])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  if (location.pathname === '/assistant') {
    return null
  }

  const closePanel = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
    }
  }

  const handleNewChat = () => {
    setMessages([INITIAL_GREETING])
    setSuggestions([...INITIAL_CHAT_SUGGESTIONS])
    setInput('')
    if (questionRef.current) {
      questionRef.current.style.height = 'auto'
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }))
    }
  }

  const answer = async (value: string, isRetry = false) => {
    const text = value.trim().slice(0, 500)
    if (!text || loading) return

    const history: ChatHistoryItem[] = messages
      .filter((msg) => msg.id !== 'welcome-0' && !msg.error)
      .map((msg) => ({
        role: msg.fromGuide ? 'assistant' : 'user',
        content: msg.text,
      }))

    const now = Date.now()
    setMessages((prev) => {
      const next = isRetry
        ? prev.filter((m) => !(m.error && m.retryQuery === text))
        : [...prev, { id: `u-${now}`, fromGuide: false, text }]
      return next.length > 30 ? next.slice(next.length - 30) : next
    })

    if (!isRetry) {
      setInput('')
      if (questionRef.current) {
        questionRef.current.style.height = 'auto'
      }
    }

    setLoading(true)
    try {
      const result = await sendChatMessage(text, history)
      setMessages((prev) => {
        const next: CompactMessage[] = [
          ...prev,
          {
            id: `g-${Date.now()}`,
            fromGuide: true,
            text: result.reply,
            hasRagSources: Boolean(result.hasRagSources),
          },
        ]
        return next.length > 30 ? next.slice(next.length - 30) : next
      })
      if (result.suggestions && result.suggestions.length > 0) {
        setSuggestions(result.suggestions)
      }
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Quran Bytes AI right now. Please try again.'
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          fromGuide: true,
          text: errorText,
          error: true,
          retryQuery: text,
        },
      ])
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

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            key="qb-ai-card"
            ref={panelRef}
            id="help-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="help-title"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed inset-x-3 bottom-[calc(max(16px,env(safe-area-inset-bottom))+56px)] z-[220] flex h-[72dvh] max-h-[540px] w-auto flex-col overflow-hidden rounded-2xl border border-[#103727]/15 bg-[#FAF6EE]/95 shadow-[0_24px_64px_-16px_rgba(16,55,39,0.34)] backdrop-blur-xl sm:inset-x-auto sm:bottom-[calc(max(16px,env(safe-area-inset-bottom))+60px)] sm:right-[max(16px,env(safe-area-inset-right))] sm:h-[540px] sm:w-[440px] md:w-[480px]"
          >
            {/* Compact Header */}
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#103727]/10 bg-[#FAF6EE]/90 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#103727] text-[#ded0a0]"
                  aria-hidden="true"
                >
                  <svg
                    className="h-4.5 w-4.5"
                    viewBox="0 0 40 40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  >
                    <use href="#icon-star" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h2
                    id="help-title"
                    className="truncate font-serif text-lg font-medium leading-tight text-[#103727]"
                  >
                    Quran Bytes AI
                  </h2>
                  <p className="truncate text-[10.5px] text-[#545e52]">
                    Qur’an &amp; Islamic guidance
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  title="Open full-page assistant"
                  aria-label="Open full-page assistant"
                  onClick={() => {
                    closePanel(false)
                    navigate('/assistant')
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#103727]/12 bg-white/75 text-xs text-[#103727] transition-colors hover:bg-white"
                >
                  ↗
                </button>
                <button
                  type="button"
                  id="help-reset"
                  title="New chat"
                  aria-label="Start a new chat"
                  onClick={handleNewChat}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#103727]/12 bg-white/75 px-2.5 text-xs font-medium text-[#103727] transition-colors hover:bg-white"
                >
                  <span aria-hidden="true">+</span>
                  <span className="hidden sm:inline">New</span>
                </button>
                <button
                  type="button"
                  id="help-close"
                  aria-label="Close AI chat"
                  onClick={() => closePanel(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#103727]/15 bg-white/85 text-xs font-medium text-[#103727] transition-colors hover:bg-white"
                >
                  ✕
                </button>
              </div>
            </header>

            {/* Message Thread */}
            <div
              ref={messagesRef}
              className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5"
              id="help-messages"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="AI conversation"
              tabIndex={0}
            >
              <div className="flex flex-col gap-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex items-start gap-2',
                      msg.fromGuide ? 'justify-start' : 'justify-end',
                    )}
                  >
                    {msg.fromGuide && (
                      <span
                        className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#103727]/15 bg-[#e6ede3] text-[9px] font-bold text-[#103727]"
                        aria-hidden="true"
                      >
                        QB
                      </span>
                    )}
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px]',
                        msg.fromGuide
                          ? 'rounded-tl-sm border border-[#103727]/12 bg-white/90 text-[#171c18] shadow-sm'
                          : 'rounded-tr-sm bg-[#103727] text-[#FAF6EE]',
                      )}
                    >
                      <div className="mb-1 flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'text-[9.5px] font-semibold uppercase tracking-[0.12em]',
                              msg.fromGuide ? 'text-[#545e52]' : 'text-[#d1d8c6]',
                            )}
                          >
                            {msg.fromGuide ? 'Quran Bytes AI' : 'You'}
                          </span>
                          {msg.hasRagSources && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#103727]/20 bg-[#e6f3ec] px-2 py-0.5 text-[9.5px] font-semibold text-[#103727]">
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
                              Verified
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
                              className="shrink-0 rounded px-1 py-0.5 text-[10px] font-semibold text-[#545e52] transition-colors hover:bg-[#eef2e6] hover:text-[#103727]"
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
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4e594d]">
                          {msg.welcomeNote}
                        </p>
                      )}
                      {msg.error && msg.retryQuery && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => void answer(msg.retryQuery!, true)}
                          className="mt-2 inline-flex items-center rounded-full border border-[#8c3224]/30 bg-[#f9ece9] px-3 py-1 text-xs font-semibold text-[#8c3224] transition-colors hover:bg-[#f4dfd9]"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex items-start gap-2" role="status" aria-live="polite">
                    <span
                      className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#103727]/15 bg-[#e6ede3] text-[9px] font-bold text-[#103727]"
                      aria-hidden="true"
                    >
                      QB
                    </span>
                    <div className="rounded-2xl rounded-tl-sm border border-[#103727]/12 bg-white/90 px-3.5 py-2.5 shadow-sm">
                      <span className="mb-1 block text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#545e52]">
                        Quran Bytes AI
                      </span>
                      <p className="flex items-center gap-1.5 py-0.5 text-xs text-[#4e594d]">
                        <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.3s]" />
                        <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.15s]" />
                        <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727]" />
                        <span className="sr-only">Thinking…</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Suggestions & Composer */}
            <div className="shrink-0 border-t border-[#103727]/10 bg-[#FAF6EE]/90 px-3.5 pb-3 pt-2.5">
              <div
                className="no-scrollbar mb-2 flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap"
                id="help-suggestions"
                aria-label="Suggested questions"
              >
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    data-question={suggestion}
                    disabled={loading}
                    onClick={() => void answer(suggestion)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-[#103727]/15 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#103727] transition-colors hover:border-[#103727]/35 hover:bg-white disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <form
                className="flex items-end gap-2 rounded-2xl border border-[#103727]/20 bg-white px-3 py-1.5 shadow-sm"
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
                    el.style.height = `${Math.min(el.scrollHeight, 88)}px`
                  }}
                  onKeyDown={handleKeyDown}
                  className="max-h-[88px] flex-1 resize-none bg-transparent py-1 text-base text-[#171c18] outline-none placeholder:text-[#7c8476] sm:text-[13.5px]"
                />
                <button
                  type="submit"
                  aria-label="Send question"
                  disabled={loading || !input.trim()}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#103727] text-[#FAF6EE] transition-colors hover:bg-[#17523e] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <SvgIcon name="icon-arrow" />
                </button>
              </form>

              <span className="sr-only" id="help-composer-hint">
                Enter sends your question. Shift and Enter adds a new line.
              </span>
              <p className="help-privacy mt-1.5 text-center text-[10.5px] text-[#6a7262]">
                Powered by Quran Bytes AI · Qur’an &amp; Islamic guidance only.
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={toggleRef}
        className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] right-[max(16px,env(safe-area-inset-right))] z-[150] inline-flex h-[48px] cursor-pointer items-center gap-2 rounded-full border border-[#8e956f]/60 bg-[#103727] px-4 text-[#FAF6EE] shadow-[0_10px_28px_-8px_rgba(16,55,39,0.48)] transition-all duration-150 hover:scale-[1.03] hover:bg-[#17523e] active:scale-[0.97] sm:px-5"
        id="help-toggle"
        type="button"
        aria-label="Ask Quran Bytes AI"
        aria-controls="help-panel"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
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
          {open ? 'Close AI' : 'Ask AI'}
        </span>
      </button>
    </>
  )
}

export default SiteHelpWidget
