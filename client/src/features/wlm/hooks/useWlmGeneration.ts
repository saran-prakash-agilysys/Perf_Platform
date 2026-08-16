import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { uploadMetrics, uploadDependencies } from '../services/wlm-upload.api'
import { generateWlm } from '../services/wlm-generation.api'
import type { WlmResult } from '../types/wlm-result.types'

interface GenerateParams {
  metricsFile: File
  dependencyFile: File
}

export function useWlmGeneration(onSuccess?: (result: WlmResult) => void) {
  const queryClient = useQueryClient()

  return useMutation<WlmResult, Error, GenerateParams>({
    mutationFn: async ({ metricsFile, dependencyFile }) => {
      const { session_id } = await uploadMetrics(metricsFile)
      await uploadDependencies(session_id, dependencyFile)
      return generateWlm(session_id)
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['wlm', 'sessions'] })
      void queryClient.invalidateQueries({ queryKey: ['wlm', 'latest'] })
      toast.success('WLM generated successfully')
      onSuccess?.(result)
    },
    onError: () => {
      // Error is displayed inline in the dialog; no global toast on failure
    },
  })
}
