import { apiClient } from '@/services/api/api-client'
import type { WlmResult } from '../types/wlm-result.types'
import type { WlmSessionListResponse } from '../types/wlm-session.types'

export async function getWlmResult(sessionId: string): Promise<WlmResult> {
  return apiClient.get<WlmResult>(`/wlm/result/${sessionId}`)
}

export async function getWlmSessions(): Promise<WlmSessionListResponse> {
  return apiClient.get<WlmSessionListResponse>('/wlm/sessions')
}

export async function downloadWlmExcel(sessionId: string): Promise<{ blob: Blob; filename: string }> {
  return apiClient.download(`/wlm/result/${sessionId}/excel`)
}
