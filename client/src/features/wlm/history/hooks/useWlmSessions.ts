import { useQuery } from '@tanstack/react-query'
import { getWlmSessions } from '../../services/wlm-result.api'
import type { WlmSession } from '../../types/wlm-session.types'

export function useWlmSessions() {
  return useQuery({
    queryKey: ['wlm', 'sessions'],
    queryFn: getWlmSessions,
  })
}

/** Returns the latest VALID session, sorted newest-first. */
export function useLatestWlmSession(): WlmSession | undefined {
  const { data } = useWlmSessions()
  return data?.sessions
    .filter((s): s is WlmSession & { status: 'VALID' } => s.status === 'VALID')
    .sort(
      (a, b) =>
        new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime(),
    )[0]
}
