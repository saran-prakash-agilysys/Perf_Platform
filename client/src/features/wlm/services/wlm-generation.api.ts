import { apiClient } from '@/services/api/api-client'
import type { WlmResult } from '../types/wlm-result.types'

export async function generateWlm(sessionId: string): Promise<WlmResult> {
  return apiClient.post<WlmResult>(`/wlm/generate/${sessionId}`, null)
}
