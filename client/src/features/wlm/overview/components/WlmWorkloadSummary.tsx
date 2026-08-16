import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import type { WlmSummary } from '../../types/wlm-result.types'

interface WlmWorkloadSummaryProps {
  summary: WlmSummary
}

export function WlmWorkloadSummary({ summary }: WlmWorkloadSummaryProps) {
  const rows = [
    { label: 'Total Observed Requests', value: formatNumber(summary.total_observed_requests) },
    { label: 'Total Internal Workload', value: formatNumber(summary.total_internal_workload) },
    { label: 'Total External Workload', value: formatNumber(summary.total_external_workload) },
    { label: 'Workload Amplification', value: summary.workload_amplification.toFixed(2) },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Workload Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1">
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              <dd className="text-lg font-semibold">{row.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
