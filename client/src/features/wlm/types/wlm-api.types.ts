export interface UploadMetricsResponse {
  session_id: string
}

export interface UploadDependenciesResponse {
  session_id: string
  message: string
}

/** WLM business error body from the backend (status 400 / 422) */
export interface WlmErrorBody {
  status: 'REJECTED'
  error_type: string
  message: string
  api?: string
  total?: number
  internal?: number
  external?: number
  expected?: string
  actual?: string
}

export function isWlmErrorBody(details: unknown): details is WlmErrorBody {
  return (
    !!details &&
    typeof details === 'object' &&
    (details as Record<string, unknown>).status === 'REJECTED' &&
    typeof (details as Record<string, unknown>).error_type === 'string'
  )
}
