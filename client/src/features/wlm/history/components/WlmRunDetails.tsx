import { WlmRunMeta } from './WlmRunMeta'
import { WlmSummaryCards } from '../../components/WlmSummaryCards'
import { WlmWorkloadSummary } from '../../overview/components/WlmWorkloadSummary'
import { WlmResultTable } from '../../components/WlmResultTable'
import type { WlmResult } from '../../types/wlm-result.types'

interface WlmRunDetailsProps {
  result: WlmResult
}

export function WlmRunDetails({ result }: WlmRunDetailsProps) {
  return (
    <div className="space-y-6">
      <WlmRunMeta
        sessionId={result.session_id}
        generatedAt={result.generated_at}
        status={result.status}
      />
      <WlmSummaryCards summary={result.summary} />
      <WlmWorkloadSummary summary={result.summary} />
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">API Workload Details</h3>
        <WlmResultTable apis={result.apis} />
      </div>
    </div>
  )
}
