import type { ApiError } from '@/types/api.types'

export class ApiRequestError extends Error {
  readonly code: string
  readonly status: number
  readonly details: unknown
  readonly correlationId?: string

  constructor(error: ApiError) {
    super(error.message)
    this.name = 'ApiRequestError'
    this.code = error.code
    this.status = error.status
    this.details = error.details
    this.correlationId = error.correlationId
  }
}

export function normalizeError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>

    // WLM business error: { status: "REJECTED", error_type, message, api?, ... }
    if (typeof b.error_type === 'string') {
      return {
        code: b.error_type,
        message: typeof b.message === 'string' ? b.message : 'WLM validation failed.',
        status,
        details: b,
      }
    }

    // Nested error object: { error: { code, message } }
    if (b.error && typeof b.error === 'object') {
      const nested = b.error as Record<string, unknown>
      return {
        code: typeof nested.code === 'string' ? nested.code : `HTTP_${status}`,
        message: typeof nested.message === 'string' ? nested.message : 'An unexpected error occurred.',
        status,
        details: body,
      }
    }

    // Standard flat error: { code, message }
    return {
      code: typeof b.code === 'string' ? b.code : `HTTP_${status}`,
      message: typeof b.message === 'string' ? b.message : 'An unexpected error occurred.',
      status,
      details: b.details,
      correlationId: typeof b.correlationId === 'string' ? b.correlationId : undefined,
    }
  }
  return { code: `HTTP_${status}`, message: 'An unexpected error occurred.', status }
}
