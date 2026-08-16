import { useQuery } from '@tanstack/react-query'
import { DataTable, createColumnHelper } from '@/components/data-display/DataTable'
import type { DataTableFeatures } from '@/components/data-display/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { usePageTitle } from '@/hooks/usePageTitle'
import { formatCurrency } from '@/lib/format'
import { formatDate } from '@/lib/date'
import type { Invoice } from '../types/invoices.types'
import { invoicesApi } from '../services/invoices.api'

const helper = createColumnHelper<DataTableFeatures, Invoice>()

const columns = helper.columns([
  helper.accessor('invoiceNumber', { header: 'Invoice #' }),
  helper.accessor('customer', { header: 'Customer' }),
  helper.accessor('status', {
    header: 'Status',
    cell: (ctx) => <StatusBadge status={ctx.getValue()} />,
  }),
  helper.accessor('amount', {
    header: 'Amount',
    cell: (ctx) => formatCurrency(ctx.getValue()),
  }),
  helper.accessor('dueDate', {
    header: 'Due Date',
    cell: (ctx) => formatDate(ctx.getValue()),
  }),
  helper.accessor('issuedAt', {
    header: 'Issued',
    cell: (ctx) => formatDate(ctx.getValue()),
  }),
])

export default function InvoicesListPage() {
  usePageTitle(['Invoices', 'Sales'])

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sales', 'invoices', 'list'],
    queryFn: () => invoicesApi.list(),
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Invoices"
        description="View and manage all sales invoices."
      />
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        urlState
        globalFilterPlaceholder="Search invoices…"
        emptyTitle="No invoices yet"
        emptyDescription="Invoices generated for your customers will appear here."
      />
    </div>
  )
}
