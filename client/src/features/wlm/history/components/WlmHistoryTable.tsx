import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { DataTable, createColumnHelper } from '@/components/data-display/DataTable'
import type { DataTableFeatures } from '@/components/data-display/DataTable'
import { WlmStatusBadge } from '../../components/WlmStatusBadge'
import { formatNumber } from '@/lib/format'
import { formatDateTime } from '@/lib/date'
import type { WlmSession } from '../../types/wlm-session.types'

const helper = createColumnHelper<DataTableFeatures, WlmSession>()

export function WlmHistoryTable({
  sessions,
  isLoading,
}: {
  sessions: WlmSession[]
  isLoading?: boolean
}) {
  const navigate = useNavigate()

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor('generated_at', {
          header: 'Generated At',
          cell: (ctx) => formatDateTime(ctx.getValue()),
        }),
        helper.accessor('status', {
          header: 'Status',
          cell: (ctx) => <WlmStatusBadge value={ctx.getValue()} />,
        }),
        helper.accessor((row) => row.summary.total_apis, {
          id: 'total_apis',
          header: 'APIs',
          cell: (ctx) => formatNumber(ctx.getValue()),
        }),
        helper.accessor((row) => row.summary.total_observed_requests, {
          id: 'total_requests',
          header: 'Requests',
          cell: (ctx) => formatNumber(ctx.getValue()),
        }),
        helper.accessor((row) => row.summary.total_internal_workload, {
          id: 'internal',
          header: 'Internal',
          cell: (ctx) => formatNumber(ctx.getValue()),
        }),
        helper.accessor((row) => row.summary.total_external_workload, {
          id: 'external',
          header: 'External',
          cell: (ctx) => formatNumber(ctx.getValue()),
        }),
        helper.accessor((row) => row.summary.workload_amplification, {
          id: 'amplification',
          header: 'Amplification',
          cell: (ctx) => ctx.getValue().toFixed(2),
        }),
        helper.display({
          id: 'actions',
          header: 'View',
          cell: (ctx) => (
            <button
              className="text-sm text-primary hover:underline min-h-[44px] min-w-[44px] flex items-center"
              onClick={() => navigate(`/wlm/history/${ctx.row.original.session_id}`)}
              aria-label={`View run from ${formatDateTime(ctx.row.original.generated_at)}`}
            >
              View
            </button>
          ),
        }),
      ]),
    [navigate],
  )

  return (
    <DataTable
      columns={columns}
      data={sessions}
      isLoading={isLoading}
      urlState
      globalFilterPlaceholder="Search runs…"
      emptyTitle="No WLM runs found"
      emptyDescription="Generate a WLM to create the first run."
    />
  )
}
