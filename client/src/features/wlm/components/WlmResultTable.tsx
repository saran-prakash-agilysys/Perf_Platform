import { useMemo } from 'react'
import {
  DataTable,
  createColumnHelper,
} from '@/components/data-display/DataTable'
import type { DataTableFeatures } from '@/components/data-display/DataTable'
import { WlmStatusBadge } from './WlmStatusBadge'
import { formatNumber } from '@/lib/format'
import type { WlmApiResult } from '../types/wlm-result.types'

const helper = createColumnHelper<DataTableFeatures, WlmApiResult>()

const columns = helper.columns([
  helper.accessor('name', { header: 'API Name' }),
  helper.accessor('total', {
    header: 'Total',
    cell: (ctx) => formatNumber(ctx.getValue()),
  }),
  helper.accessor('internal', {
    header: 'Internal',
    cell: (ctx) => formatNumber(ctx.getValue()),
  }),
  helper.accessor('external', {
    header: 'External',
    cell: (ctx) => formatNumber(ctx.getValue()),
  }),
  helper.accessor('classification', {
    header: 'Classification',
    cell: (ctx) => <WlmStatusBadge value={ctx.getValue()} />,
  }),
])

interface WlmResultTableProps {
  apis: WlmApiResult[]
  isLoading?: boolean
}

export function WlmResultTable({ apis, isLoading }: WlmResultTableProps) {
  const stableApis = useMemo(() => apis, [apis])

  return (
    <DataTable
      columns={columns}
      data={stableApis}
      isLoading={isLoading}
      globalFilterPlaceholder="Search APIs…"
      emptyTitle="No API data"
      emptyDescription="No API workload results available for this run."
    />
  )
}
