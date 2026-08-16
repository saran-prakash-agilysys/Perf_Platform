import { describe, it, expect } from 'vitest'
import { normalizeError } from '@/services/api/api-errors'
import { ApiRequestError } from '@/services/api/api-errors'

describe('normalizeError', () => {
  it('extracts code, message, status from response body', () => {
    const result = normalizeError(422, { code: 'VALIDATION_ERROR', message: 'Invalid input' })
    expect(result).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
      status: 422,
      details: undefined,
      correlationId: undefined,
    })
  })

  it('falls back to HTTP_<status> when body has no code', () => {
    const result = normalizeError(500, null)
    expect(result.code).toBe('HTTP_500')
    expect(result.status).toBe(500)
  })

  it('includes correlationId when present', () => {
    const result = normalizeError(400, { code: 'BAD', message: 'err', correlationId: 'abc-123' })
    expect(result.correlationId).toBe('abc-123')
  })
})

describe('ApiRequestError', () => {
  it('sets status and code properties', () => {
    const err = new ApiRequestError({ code: 'NOT_FOUND', message: 'Not found', status: 404 })
    expect(err.status).toBe(404)
    expect(err.code).toBe('NOT_FOUND')
    expect(err.message).toBe('Not found')
    expect(err).toBeInstanceOf(Error)
  })
})
