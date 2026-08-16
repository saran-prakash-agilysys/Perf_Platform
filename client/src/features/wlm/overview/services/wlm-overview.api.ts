import { getWlmResult } from '../../services/wlm-result.api'
import type { WlmResult } from '../../types/wlm-result.types'

export async function getLatestWlmRun(): Promise<WlmResult | null> {
  const { sessions } = await import('../../services/wlm-result.api').then(m =>
    m.getWlmSessions(),
  )
  const validSessions = sessions
    .filter(s => s.status === 'VALID')
    .sort(
      (a, b) =>
        new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime(),
    )
  if (validSessions.length === 0) return null
  return getWlmResult(validSessions[0].session_id)
}
