import { apiClient } from '@/services/api/api-client'
import type { UploadMetricsResponse, UploadDependenciesResponse } from '../types/wlm-api.types'

export async function uploadMetrics(file: File): Promise<UploadMetricsResponse> {
  const formData = new FormData()
  formData.append('file', file)
  return apiClient.post<UploadMetricsResponse>('/wlm/upload/metrics', formData)
}

export async function uploadDependencies(
  sessionId: string,
  file: File,
): Promise<UploadDependenciesResponse> {
  const formData = new FormData()
  formData.append('file', file)
  return apiClient.post<UploadDependenciesResponse>(
    `/wlm/upload/dependencies/${sessionId}`,
    formData,
  )
}
