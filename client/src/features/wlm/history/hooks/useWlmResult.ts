import { useQuery } from '@tanstack/react-query'
import { getWlmResult } from '../../services/wlm-result.api'

export function useWlmResult(sessionId: string | undefined) {
  return useQuery({
    queryKey: ['wlm', 'result', sessionId],
    queryFn: () => getWlmResult(sessionId!),
    enabled: !!sessionId,
  })
}
