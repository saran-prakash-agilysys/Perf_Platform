import type { WlmStatus, WlmClassification, WlmSummary } from './wlm-session.types'

export type { WlmStatus, WlmClassification, WlmSummary }

export interface WlmApiResult {
  name: string
  total: number
  internal: number
  external: number
  classification: WlmClassification
  parents: string[]
  children: string[]
}

export interface WlmResult {
  status: WlmStatus
  session_id: string
  generated_at: string
  summary: WlmSummary
  apis: WlmApiResult[]
}
