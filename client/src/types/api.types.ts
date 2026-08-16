export interface ApiError {
  code: string
  message: string
  status: number
  details?: unknown
  correlationId?: string
}

export interface ApiResponse<T> {
  data: T
  message?: string
}
