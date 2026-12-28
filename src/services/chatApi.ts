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
  detail?: string
}

export async function sendChatMessage(
  message: string,
  history: ChatHistoryItem[],
): Promise<string> {
  try {
    const response = await BaseService.post<ChatResponse>(endpointConfig.chat, {
      message,
      history,
    })
    const data = response.data
    const reply = data?.reply ?? data?.response ?? data?.answer ?? data?.message
    if (typeof reply === 'string' && reply.trim()) {
      return reply.trim()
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
