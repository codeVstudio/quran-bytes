import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useLocation } from 'react-router-dom'
import type { HelpMessage } from '@/@types/quran'
import SvgIcon from '@/components/shared/SvgIcon'
import {
  INITIAL_CHAT_SUGGESTIONS,
  ROTATING_CHAT_PLACEHOLDERS,
  sendChatMessage,
  type ChatHistoryItem,
} from '@/services/chatApi'

const INITIAL_GREETING: HelpMessage = {
  id: 'welcome-0',
  fromGuide: true,
  text: 'Assalamu alaikum. What would you like to explore?',
  welcomeNote:
    'Ask about Qur’an verses, translations, Duas, Hadith, or Islamic guidance grounded in verified sources.',
}

export function SiteHelpWidget() {
  const location = useLocation()
  const widgetRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [inputFocused, setInputFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<HelpMessage[]>([INITIAL_GREETING])
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_CHAT_SUGGESTIONS)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!open || input.length > 0 || inputFocused) return
    const id = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_CHAT_PLACEHOLDERS.length)
    }, 3500)
    return () => window.clearInterval(id)
  }, [open, input, inputFocused])

  const syncHelpViewport = useCallback(() => {
    const widget = widgetRef.current
    if (!widget) return
    if (!open || !window.visualViewport) {
      widget.style.removeProperty('--help-vv-bottom')
      widget.style.removeProperty('--help-max-height')
      return
    }
    const vv = window.visualViewport
    const bottomInset = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)))
    const reservedChrome = vv.height < 520 ? 72 : 104
    const availableHeight = Math.max(180, Math.floor(vv.height - reservedChrome))
    widget.style.setProperty('--help-vv-bottom', `${bottomInset}px`)
    widget.style.setProperty('--help-max-height', `${availableHeight}px`)
  }, [open])

  useEffect(() => {
    syncHelpViewport()
    if (!window.visualViewport) {
      window.addEventListener('resize', syncHelpViewport, { passive: true })
      return () => window.removeEventListener('resize', syncHelpViewport)
    }
    const vv = window.visualViewport
    vv.addEventListener('resize', syncHelpViewport, { passive: true })
    vv.addEventListener('scroll', syncHelpViewport, { passive: true })
    window.addEventListener('resize', syncHelpViewport, { passive: true })
    return () => {
      vv.removeEventListener('resize', syncHelpViewport)
      vv.removeEventListener('scroll', syncHelpViewport)
      window.removeEventListener('resize', syncHelpViewport)
    }
  }, [syncHelpViewport])

  useEffect(() => {
    if (!open) return
    const q = questionRef.current
    if (q) {
      q.style.height = 'auto'
      q.style.height = `${Math.min(q.scrollHeight, 96)}px`
      q.focus({ preventScroll: true })
    }
  }, [open])

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }, [messages, loading])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (open && widgetRef.current && !widgetRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  if (location.pathname === '/assistant') {
    return null
  }

  const closePanel = (restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
    }
  }

  const answer = async (value: string) => {
    const text = value.trim().slice(0, 500)
    if (!text || loading) return

    const history: ChatHistoryItem[] = messages
      .filter((msg) => msg.id !== 'welcome-0')
      .map((msg) => ({
        role: msg.fromGuide ? 'assistant' : 'user',
        content: msg.text,
      }))

    const now = Date.now()
    setMessages((prev) => {
      const next: HelpMessage[] = [...prev, { id: `u-${now}`, fromGuide: false, text }]
      return next.length > 25 ? next.slice(next.length - 25) : next
    })
    setInput('')
    if (questionRef.current) {
      questionRef.current.style.height = 'auto'
    }

    setLoading(true)
    try {
      const result = await sendChatMessage(text, history)
      setMessages((prev) => {
        const next: HelpMessage[] = [
          ...prev,
          { id: `g-${Date.now()}`, fromGuide: true, text: result.reply },
        ]
        return next.length > 25 ? next.slice(next.length - 25) : next
      })
      if (result.suggestions && result.suggestions.length > 0) {
        setSuggestions(result.suggestions)
      }
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Unable to reach Quran Bytes AI right now. Please try again.'
      setMessages((prev) => {
        const next: HelpMessage[] = [
          ...prev,
          { id: `e-${Date.now()}`, fromGuide: true, text: errorText },
        ]
        return next.length > 25 ? next.slice(next.length - 25) : next
      })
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
    <aside
      ref={widgetRef}
      className="site-help"
      id="site-help"
      aria-label="Quran Bytes AI assistant"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          closePanel(true)
        }
      }}
    >
      <section
        className="help-panel"
        id="help-panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="help-title"
        hidden={!open}
      >
        <header className="help-header">
          <div className="help-identity">
            <span className="help-avatar" aria-hidden="true">
              <svg viewBox="0 0 40 40">
                <use href="#icon-star" />
              </svg>
            </span>
            <div>
              <h2 id="help-title">Quran Bytes</h2>
              <p>AI Islamic Assistant</p>
            </div>
          </div>
          <div className="help-header-actions">
            <button
              className="help-icon-button"
              id="help-reset"
              type="button"
              aria-label="Start a new conversation"
              title="New conversation"
              onClick={() => {
                setMessages([INITIAL_GREETING])
                setSuggestions(INITIAL_CHAT_SUGGESTIONS)
                setInput('')
              }}
            >
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button
              className="help-icon-button"
              id="help-close"
              type="button"
              aria-label="Close site help"
              onClick={() => closePanel(true)}
            >
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </header>

        <div
          ref={messagesRef}
          className="help-messages"
          id="help-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="AI conversation"
          tabIndex={0}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`help-message help-message-${msg.fromGuide ? 'guide' : 'you'}`}
            >
              {msg.fromGuide && (
                <span className="help-message-avatar" aria-hidden="true">
                  QB
                </span>
              )}
              <div className="help-bubble">
                <span className="help-speaker">
                  {msg.fromGuide ? 'Quran Bytes AI' : 'You'}
                </span>
                <p dir="auto" className="whitespace-pre-line leading-relaxed">
                  {msg.text}
                </p>
                {msg.welcomeNote && <p className="help-welcome-note">{msg.welcomeNote}</p>}
                {msg.fromGuide &&
                  msg.id !== 'welcome-0' &&
                  typeof navigator !== 'undefined' &&
                  'clipboard' in navigator && (
                    <button
                      type="button"
                      className="help-copy"
                      aria-label={copiedId === msg.id ? 'Reply copied' : 'Copy this reply'}
                      onClick={() => void handleCopy(msg.id, msg.text)}
                    >
                      {copiedId === msg.id ? 'Copied' : 'Copy'}
                    </button>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="help-message help-message-guide" role="status" aria-live="polite">
              <span className="help-message-avatar" aria-hidden="true">
                QB
              </span>
              <div className="help-bubble">
                <span className="help-speaker">Quran Bytes AI</span>
                <p className="flex items-center gap-1.5 py-0.5 text-xs text-[#4e594d]">
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#1B4332] [animation-delay:-0.3s]" />
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#1B4332] [animation-delay:-0.15s]" />
                  <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#1B4332]" />
                  <span className="sr-only">Thinking…</span>
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="help-suggestions" id="help-suggestions" aria-label="Suggested questions">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              data-question={suggestion}
              disabled={loading}
              className="disabled:cursor-not-allowed disabled:opacity-55"
              onClick={() => void answer(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form className="help-form" id="help-form" onSubmit={handleSubmit}>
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
              el.style.height = `${Math.min(el.scrollHeight, 96)}px`
            }}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" aria-label="Send question" disabled={loading || !input.trim()}>
            <SvgIcon name="icon-arrow" />
          </button>
        </form>

        <div className="help-footer">
          <span className="sr-only" id="help-composer-hint">
            Enter sends your question. Shift and Enter adds a new line.
          </span>
          <p className="help-privacy">
            Powered by Quran Bytes AI · Qur’an &amp; Islamic guidance only.
          </p>
        </div>
      </section>

      <button
        ref={toggleRef}
        className="help-launcher"
        id="help-toggle"
        type="button"
        aria-label="Ask Quran Bytes AI"
        aria-controls="help-panel"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M23 13.5a9.5 9.5 0 0 1-9.5 9.5c-1.5 0-3-.35-4.25-.95L4 24l1.9-5.25A9.5 9.5 0 1 1 23 13.5Z" />
          <path d="M9 11h9M9 15h6" />
        </svg>
      </button>
    </aside>
  )
}

export default SiteHelpWidget
