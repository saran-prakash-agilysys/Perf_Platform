import { useWlmSessions, useLatestWlmSession } from '../../history/hooks/useWlmSessions'
import { useWlmResult } from '../../history/hooks/useWlmResult'
import type { WlmResult } from '../../types/wlm-result.types'

interface UseLatestWlmRunResult {
  data: WlmResult | undefined
  isLoading: boolean
  isError: boolean
  refetch: () => void
}

export function useLatestWlmRun(): UseLatestWlmRunResult {
  const sessionsQuery = useWlmSessions()
  const latestSession = useLatestWlmSession()
  const resultQuery = useWlmResult(latestSession?.session_id)

  return {
    data: resultQuery.data,
    isLoading: sessionsQuery.isLoading || (!!latestSession && resultQuery.isLoading),
    isError: sessionsQuery.isError || resultQuery.isError,
    refetch: () => {
      void sessionsQuery.refetch()
      void resultQuery.refetch()
    },
  }
}
