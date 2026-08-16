export type WlmStatus = 'VALID' | 'REJECTED'
export type WlmClassification = 'ENTRY' | 'INTERNAL' | 'MIXED'

export interface WlmSummary {
  total_apis: number
  entry_api_count: number
  internal_api_count: number
  mixed_api_count: number
  total_observed_requests: number
  total_internal_workload: number
  total_external_workload: number
  workload_amplification: number
}

export interface WlmSession {
  session_id: string
  status: WlmStatus
  generated_at: string
  summary: WlmSummary
}

export interface WlmSessionListResponse {
  sessions: WlmSession[]
}
