import axios from 'axios'
import endpointConfig from '@/configs/endpoint.config'
import BaseService from './BaseService'

export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  message: string
  history: ChatHistoryItem[]
}

export interface ChatResponse {
  reply?: string
  response?: string
  message?: string
  answer?: string
  suggestions?: unknown
  detail?: string
}

export interface ChatReplyResult {
  reply: string
  suggestions?: string[]
}

export const INITIAL_CHAT_SUGGESTIONS: string[] = [
  'Explain Surah Al-Fatihah',
  'Dua for peace and ease',
  'Virtues of patience in Quran',
]

export const ROTATING_CHAT_PLACEHOLDERS: string[] = [
  'Ask about a Surah or Ayah (e.g., 94:5)...',
  'Ask for an authentic daily Dua...',
  'Ask about patience, gratitude, or Seerah...',
  'Ask for the meaning of a Qur’anic verse...',
]

export async function sendChatMessage(
  message: string,
  history: ChatHistoryItem[],
): Promise<ChatReplyResult> {
  try {
    const response = await BaseService.post<ChatResponse>(endpointConfig.chat, {
      message,
      history,
    })
    const data = response.data
    const reply = data?.reply ?? data?.response ?? data?.answer ?? data?.message
    const suggestions = Array.isArray(data?.suggestions)
      ? data.suggestions
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim())
          .slice(0, 3)
      : undefined

    if (typeof reply === 'string' && reply.trim()) {
      return {
        reply: reply.trim(),
        suggestions: suggestions && suggestions.length > 0 ? suggestions : undefined,
      }
    }
    throw new Error('The assistant returned an empty response. Please try again.')
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const detail =
        (err.response?.data as { detail?: string; message?: string } | undefined)?.detail ||
        (err.response?.data as { detail?: string; message?: string } | undefined)?.message
      if (typeof detail === 'string' && detail.trim()) {
        throw new Error(detail.trim())
      }
      if (err.code === 'ECONNABORTED') {
        throw new Error('The assistant is taking too long to respond. Please try again.')
      }
    }
    if (err instanceof Error && err.message) {
      throw err
    }
    throw new Error('Unable to reach Quran Bytes AI right now. Please try again shortly.')
  }
}
