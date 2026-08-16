import { describe, it, expect } from 'vitest'
import { isWlmErrorBody } from '../types/wlm-api.types'
import type { WlmSession } from '../types/wlm-session.types'

describe('isWlmErrorBody', () => {
  it('returns true for a valid WLM error body', () => {
    expect(
      isWlmErrorBody({
        status: 'REJECTED',
        error_type: 'WLM_VALIDATION_FAILED',
        message: 'Something is wrong',
      }),
    ).toBe(true)
  })

  it('returns false for a generic error body', () => {
    expect(isWlmErrorBody({ code: 'ERROR', message: 'Something' })).toBe(false)
  })

  it('returns false for null', () => {
    expect(isWlmErrorBody(null)).toBe(false)
  })
})

describe('WLM latest session selection', () => {
  it('selects the newest VALID session', () => {
    const sessions: WlmSession[] = [
      { session_id: 'old', status: 'VALID', generated_at: '2026-01-01T10:00:00', summary: {} as never },
      { session_id: 'new', status: 'VALID', generated_at: '2026-06-01T10:00:00', summary: {} as never },
      { session_id: 'rejected', status: 'REJECTED', generated_at: '2026-08-01T10:00:00', summary: {} as never },
    ]
    const valid = sessions
      .filter(s => s.status === 'VALID')
      .sort((a, b) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime())
    expect(valid[0].session_id).toBe('new')
  })

  it('returns empty when no VALID sessions exist', () => {
    const sessions: WlmSession[] = [
      { session_id: 'r1', status: 'REJECTED', generated_at: '2026-01-01T10:00:00', summary: {} as never },
    ]
    const valid = sessions.filter(s => s.status === 'VALID')
    expect(valid).toHaveLength(0)
  })
})
