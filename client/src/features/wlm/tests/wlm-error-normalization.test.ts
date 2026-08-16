import { describe, it, expect } from 'vitest'
import { normalizeError } from '@/services/api/api-errors'

describe('normalizeError — WLM error shapes', () => {
  it('handles WLM business error with error_type', () => {
    const result = normalizeError(422, {
      status: 'REJECTED',
      error_type: 'WLM_VALIDATION_FAILED',
      message: 'Internal + External does not equal observed Total.',
      api: 'UpdateReservation',
      total: 80,
      internal: 50,
      external: 40,
      expected: '80 = 50 + 40',
      actual: '80 != 90',
    })
    expect(result.code).toBe('WLM_VALIDATION_FAILED')
    expect(result.message).toBe('Internal + External does not equal observed Total.')
    expect(result.status).toBe(422)
    expect((result.details as Record<string, unknown>).api).toBe('UpdateReservation')
  })

  it('handles nested error object (INPUT_PARSING_ERROR)', () => {
    const result = normalizeError(400, {
      error: { code: 'INPUT_PARSING_ERROR', message: 'Invalid Excel format.' },
    })
    expect(result.code).toBe('INPUT_PARSING_ERROR')
    expect(result.message).toBe('Invalid Excel format.')
  })

  it('handles UNKNOWN_API_ERROR shape', () => {
    const result = normalizeError(400, {
      status: 'REJECTED',
      error_type: 'UNKNOWN_API_ERROR',
      message: 'Dependency references unknown API.',
      api: 'FakeAPI',
    })
    expect(result.code).toBe('UNKNOWN_API_ERROR')
    expect(result.message).toBe('Dependency references unknown API.')
  })
})

describe('normalizeError — existing tests still pass', () => {
  it('handles standard flat error', () => {
    const result = normalizeError(422, { code: 'VALIDATION_ERROR', message: 'Invalid input' })
    expect(result.code).toBe('VALIDATION_ERROR')
    expect(result.message).toBe('Invalid input')
  })

  it('falls back to HTTP_<status> when body has no code', () => {
    const result = normalizeError(500, null)
    expect(result.code).toBe('HTTP_500')
  })
})
