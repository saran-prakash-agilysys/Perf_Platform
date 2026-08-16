import { WlmSummaryCards } from '../../components/WlmSummaryCards'
import { WlmWorkloadSummary } from './WlmWorkloadSummary'
import { WlmResultTable } from '../../components/WlmResultTable'
import { WlmStatusBadge } from '../../components/WlmStatusBadge'
import { formatDateTime } from '@/lib/date'
import type { WlmResult } from '../../types/wlm-result.types'

interface WlmLatestRunSummaryProps {
  result: WlmResult
}

export function WlmLatestRunSummary({ result }: WlmLatestRunSummaryProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Generated at:</span>
          <span className="font-medium">{formatDateTime(result.generated_at)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Status:</span>
          <WlmStatusBadge value={result.status} />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Session:</span>
          <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{result.session_id}</code>
        </div>
      </div>

      <WlmSummaryCards summary={result.summary} />
      <WlmWorkloadSummary summary={result.summary} />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">API Workload Details</h3>
        <WlmResultTable apis={result.apis} />
      </div>
    </div>
  )
}
