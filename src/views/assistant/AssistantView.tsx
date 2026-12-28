import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import type { AssistantMessage } from '@/@types/quran'
import SubpageLayout from '@/components/layouts/SubpageLayout'
import SvgIcon from '@/components/shared/SvgIcon'
import {
  ASSISTANT_STARTER_PROMPTS,
  ROTATING_CHAT_PLACEHOLDERS,
  sendChatMessage,
  type ChatHistoryItem,
} from '@/services/chatApi'

interface RichAssistantMessage extends AssistantMessage {
  hasRagSources?: boolean
  error?: boolean
  retryQuery?: string
}

const WELCOME_MSG: RichAssistantMessage = {
  id: 'init-0',
  role: 'assistant',
  text: 'Assalamu alaikum. Ask for any Surah & ayah (like 94:5-6 or 2:255), search Qur’anic themes, or explore authentic Duas and Hadith.',
  links: [
    { label: 'Read Qur’an', to: '/read' },
    { label: 'Explore Translation', to: '/translation' },
    { label: 'Dua & Hadith', to: '/dua-hadith' },
  ],
}

export function AssistantView() {
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const [messages, setMessages] = useState<RichAssistantMessage[]>([WELCOME_MSG])
  const [suggestions, setSuggestions] = useState<string[]>(ASSISTANT_STARTER_PROMPTS)
  const [question, setQuestion] = useState('')
  const [inputFocused, setInputFocused] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (question.length > 0 || inputFocused) return
    const id = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_CHAT_PLACEHOLDERS.length)
    }, 3500)
    return () => window.clearInterval(id)
  }, [question, inputFocused])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, loading])

  const sendQuery = async (raw: string, isRetry = false) => {
    const text = raw.trim().slice(0, 500)
    if (!text || loading) return

    const history: ChatHistoryItem[] = messages
      .filter((msg) => msg.id !== 'init-0' && !msg.error)
      .map((msg) => ({
        role: msg.role,
        content: msg.text,
      }))

    if (!isRetry) {
      const userMsg: RichAssistantMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
      }
      setMessages((prev) => [...prev, userMsg])
      setQuestion('')
    } else {
      setMessages((prev) => prev.filter((msg) => !(msg.error && msg.retryQuery === text)))
    }

    setLoading(true)

    try {
      const result = await sendChatMessage(text, history)
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: result.reply,
          hasRagSources: Boolean(result.hasRagSources),
        },
      ])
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
          role: 'assistant',
          text: errorText,
          error: true,
          retryQuery: text,
        },
      ])
    } finally {
      setLoading(false)
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendQuery(question)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void sendQuery(question)
    }
  }

  const handleCopy = async (id: string, msg: RichAssistantMessage) => {
    const content = [msg.arabic, msg.text, msg.reference].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500)
    } catch {
      /* Ignore clipboard denial */
    }
  }

  const handleNewConversation = () => {
    setMessages([WELCOME_MSG])
    setSuggestions(ASSISTANT_STARTER_PROMPTS)
    setQuestion('')
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
  }

  return (
    <SubpageLayout shellClassName="assistant-shell bg-[#FAF6EE]">
      <div className="subpage-topbar">
        <Link
          to="/get-started"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#1B4332]/15 bg-white/75 px-3.5 text-sm font-medium text-[#103727] shadow-sm transition-all hover:border-[#1B4332]/35 hover:bg-white"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Explore</span>
        </Link>
        <button
          type="button"
          id="assistant-new-chat-btn"
          className="inline-flex h-9 items-center justify-center rounded-full border border-[#1B4332]/20 bg-white/75 px-4 text-sm font-medium text-[#103727] transition-all hover:border-[#1B4332]/40 hover:bg-white"
          onClick={handleNewConversation}
        >
          New Conversation
        </button>
      </div>

      <header className="tool-header">
        <div>
          <p className="label subpage-kicker">AI Islamic Assistant</p>
          <h1 className="subpage-title">
            Ask, Search &amp; <em>Reflect</em>
          </h1>
          <p className="tool-meta">
            Powered by Quran Bytes AI · Searches Qur’an verses and cited Islamic guidance. Consult a
            qualified scholar for personal rulings.
          </p>
        </div>
      </header>

      <section className="assistant-workspace" aria-label="Islamic study assistant conversation">
        <div ref={listRef} className="assistant-thread" role="log" aria-live="polite">
          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`assistant-bubble assistant-bubble-${msg.role}`}
            >
              <div className="assistant-bubble-head">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label">
                    {msg.role === 'assistant' ? 'Quran Bytes Assistant' : 'You'}
                  </span>
                  {msg.hasRagSources && (
                    <span
                      className="assistant-verified-badge inline-flex items-center gap-1 rounded-full border border-[#103727]/20 bg-[#e6f3ec] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#103727]"
                    >
                      <svg
                        className="h-3 w-3 shrink-0"
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="m5 10 3.2 3.2L15 6.5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Qur’an Reference Verified
                    </span>
                  )}
                </div>

                {msg.role === 'assistant' && msg.id !== 'init-0' && !msg.error && (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => void handleCopy(msg.id, msg)}
                  >
                    {copiedId === msg.id ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>

              {msg.arabic && (
                <p className="arabic assistant-arabic" lang="ar" dir="rtl">
                  {msg.arabic}
                </p>
              )}

              <p className="assistant-body-text whitespace-pre-line leading-relaxed">{msg.text}</p>

              {msg.error && msg.retryQuery && (
                <div className="mt-3">
                  <button
                    type="button"
                    className="assistant-retry-btn inline-flex items-center gap-1.5 rounded-full border border-[#8c3224]/30 bg-[#f9ece9] px-3.5 py-1 text-xs font-semibold text-[#8c3224] transition hover:bg-[#f4dfd9]"
                    disabled={loading}
                    onClick={() => void sendQuery(msg.retryQuery!, true)}
                  >
                    Retry
                  </button>
                </div>
              )}

              {msg.reference && <p className="source-label">{msg.reference}</p>}

              {msg.links && msg.links.length > 0 && (
                <div className="assistant-links">
                  {msg.links.map((lnk) => (
                    <Link key={`${msg.id}-${lnk.to}`} to={lnk.to} className="topic-chip">
                      {lnk.label} ↗
                    </Link>
                  ))}
                </div>
              )}
            </article>
          ))}

          {loading && (
            <div
              className="assistant-bubble assistant-bubble-assistant"
              role="status"
              aria-live="polite"
            >
              <span className="label">Quran Bytes Assistant</span>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#4e594d]">
                <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.3s]" />
                <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727] [animation-delay:-0.15s]" />
                <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-[#103727]" />
                <span className="ml-1 text-xs">Consulting Quran Bytes AI…</span>
              </p>
            </div>
          )}
        </div>

        <div className="topic-chip-row assistant-prompts" aria-label="Suggested prompts">
          {suggestions.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="topic-chip disabled:cursor-not-allowed disabled:opacity-55"
              onClick={() => void sendQuery(prompt)}
              disabled={loading}
            >
              {prompt}
            </button>
          ))}
        </div>

        <form className="assistant-composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="assistant-input">
            Ask about Qur’an, Hadith, Dua, or Islamic teachings
          </label>
          <textarea
            ref={inputRef}
            id="assistant-input"
            rows={2}
            dir="auto"
            placeholder={ROTATING_CHAT_PLACEHOLDERS[placeholderIndex]}
            value={question}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={500}
            disabled={loading}
          />
          <button
            type="submit"
            className="solid-btn-inline assistant-send-btn"
            disabled={loading || !question.trim()}
          >
            <span>Send</span>
            <SvgIcon name="icon-arrow" />
          </button>
        </form>
      </section>
    </SubpageLayout>
  )
}

export default AssistantView
