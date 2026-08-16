import { getWlmSessions } from '../../services/wlm-result.api'
import type { WlmSessionListResponse } from '../../types/wlm-session.types'

export async function listWlmSessions(): Promise<WlmSessionListResponse> {
  return getWlmSessions()
}
