import { useQuery } from '@tanstack/react-query'
import { DataTable, createColumnHelper } from '@/components/data-display/DataTable'
import type { DataTableFeatures } from '@/components/data-display/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { usePageTitle } from '@/hooks/usePageTitle'
import { formatCurrency } from '@/lib/format'
import { formatDate } from '@/lib/date'
import type { Order } from '../types/orders.types'
import { ordersApi } from '../services/orders.api'

const helper = createColumnHelper<DataTableFeatures, Order>()

const columns = helper.columns([
  helper.accessor('orderNumber', { header: 'Order #' }),
  helper.accessor('customer', { header: 'Customer' }),
  helper.accessor('status', {
    header: 'Status',
    cell: (ctx) => <StatusBadge status={ctx.getValue()} />,
  }),
  helper.accessor('total', {
    header: 'Total',
    cell: (ctx) => formatCurrency(ctx.getValue()),
  }),
  helper.accessor('createdAt', {
    header: 'Created',
    cell: (ctx) => formatDate(ctx.getValue()),
  }),
])

export default function OrdersListPage() {
  usePageTitle(['Orders', 'Sales'])

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sales', 'orders', 'list'],
    queryFn: () => ordersApi.list(),
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Orders"
        description="Manage and review all sales orders."
      />
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        urlState
        globalFilterPlaceholder="Search orders…"
        emptyTitle="No orders yet"
        emptyDescription="Orders placed by your customers will appear here."
      />
    </div>
  )
}
