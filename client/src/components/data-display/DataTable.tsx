import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  columnFilteringFeature,
  createColumnHelper as createColHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import { ChevronDown, ChevronUp, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/feedback/LoadingSkeleton'
import { ErrorBanner } from '@/components/feedback/ErrorBanner'
import { appConfig } from '@/app/config/app.config'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/utils'

// Stable feature set defined outside component
const tableFeatureSet = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
})

export { createColHelper as createColumnHelper }
export type { ColumnDef, RowData }
export type DataTableFeatures = typeof tableFeatureSet

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[]
  data: TData[]
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
  onRetry?: () => void
  globalFilterPlaceholder?: string
  emptyTitle?: string
  emptyDescription?: string
  className?: string
  urlState?: boolean
  serverSidePagination?: boolean
  pageCount?: number
  onPaginationChange?: (pageIndex: number, pageSize: number) => void
  onSortingChange?: (sortId: string, desc: boolean) => void
}

const PAGE_PARAM = 'page'
const PAGE_SIZE_PARAM = 'pageSize'
const SORT_ID_PARAM = 'sortId'
const SORT_DESC_PARAM = 'sortDesc'
const FILTER_PARAM = 'q'

export function DataTable<TData extends RowData>({
  columns,
  data,
  isLoading,
  isError,
  errorMessage = 'Failed to load data.',
  onRetry,
  globalFilterPlaceholder = 'Search…',
  emptyTitle = 'No results',
  emptyDescription = 'There is nothing here yet.',
  className,
  urlState = false,
  serverSidePagination = false,
  pageCount,
  onPaginationChange,
  onSortingChange,
}: DataTableProps<TData>) {
  const [searchParams, setSearchParams] = useSearchParams()

  const initialPage = urlState ? Math.max(0, Number(searchParams.get(PAGE_PARAM) ?? 1) - 1) : 0
  const initialPageSize = urlState
    ? Number(searchParams.get(PAGE_SIZE_PARAM) ?? appConfig.pagination.defaultPageSize)
    : appConfig.pagination.defaultPageSize
  const initialSortId = urlState ? (searchParams.get(SORT_ID_PARAM) ?? '') : ''
  const initialSortDesc = urlState ? searchParams.get(SORT_DESC_PARAM) === 'true' : false
  const initialFilter = urlState ? (searchParams.get(FILTER_PARAM) ?? '') : ''

  const [filterInput, setFilterInput] = useState(initialFilter)
  const debouncedFilter = useDebounce(filterInput)

  const stableColumns = useMemo(() => columns, [columns])
  const stableData = useMemo(() => data, [data])

  const table = useTable({
    features: tableFeatureSet,
    columns: stableColumns,
    data: stableData,
    initialState: {
      pagination: { pageIndex: initialPage, pageSize: initialPageSize },
      sorting: initialSortId ? [{ id: initialSortId, desc: initialSortDesc }] : [],
      globalFilter: initialFilter,
    },
    ...(serverSidePagination && pageCount !== undefined
      ? { manualPagination: true, pageCount }
      : {}),
    ...(serverSidePagination ? { manualSorting: true } : {}),
  })

  // Sync debounced filter into the table
  useEffect(() => {
    table.setGlobalFilter(debouncedFilter)
  }, [debouncedFilter, table])

  const { sorting, pagination, globalFilter } = table.state

  // Sync state to URL query params
  useEffect(() => {
    if (!urlState) return
    const params = new URLSearchParams(searchParams)
    const pageIndex = pagination?.pageIndex ?? 0
    const pageSize = pagination?.pageSize ?? appConfig.pagination.defaultPageSize

    params.set(PAGE_PARAM, String(pageIndex + 1))
    params.set(PAGE_SIZE_PARAM, String(pageSize))

    const sort = sorting?.[0]
    if (sort) {
      params.set(SORT_ID_PARAM, sort.id)
      params.set(SORT_DESC_PARAM, String(sort.desc))
    } else {
      params.delete(SORT_ID_PARAM)
      params.delete(SORT_DESC_PARAM)
    }

    if (globalFilter) {
      params.set(FILTER_PARAM, String(globalFilter))
    } else {
      params.delete(FILTER_PARAM)
    }

    setSearchParams(params, { replace: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlState, sorting, pagination, globalFilter])

  // Notify parent of server-side state changes
  useEffect(() => {
    if (!serverSidePagination || !onPaginationChange || !pagination) return
    onPaginationChange(pagination.pageIndex, pagination.pageSize)
  }, [serverSidePagination, onPaginationChange, pagination])

  useEffect(() => {
    if (!serverSidePagination || !onSortingChange || !sorting?.length) return
    const sort = sorting[0]
    onSortingChange(sort.id, sort.desc)
  }, [serverSidePagination, onSortingChange, sorting])

  const handleFilterChange = useCallback((val: string) => setFilterInput(val), [])

  if (isLoading) return <TableSkeleton rows={5} columns={columns.length} />
  if (isError) return <ErrorBanner message={errorMessage} onRetry={onRetry} />

  const rows = table.getRowModel().rows
  const currentPage = pagination?.pageIndex ?? 0
  const currentPageSize = pagination?.pageSize ?? appConfig.pagination.defaultPageSize
  const totalPages = serverSidePagination ? (pageCount ?? 1) : table.getPageCount()

  function getSortIcon(canSort: boolean, isSorted: false | 'asc' | 'desc') {
    if (!canSort) return null
    if (isSorted === 'asc') return <ChevronUp className="h-4 w-4 ml-1 inline" />
    if (isSorted === 'desc') return <ChevronDown className="h-4 w-4 ml-1 inline" />
    return <ChevronsUpDown className="h-4 w-4 ml-1 inline opacity-40" />
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center gap-3">
        <Input
          placeholder={globalFilterPlaceholder}
          value={filterInput}
          onChange={(e) => handleFilterChange(e.target.value)}
          className="max-w-sm"
          aria-label="Search"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const isSorted = header.column.getIsSorted?.() ?? false
                  const canSort = header.column.getCanSort?.() ?? false
                  return (
                    <TableHead
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler?.() : undefined}
                      className={cn(canSort && 'cursor-pointer select-none')}
                      aria-sort={
                        isSorted === 'asc'
                          ? 'ascending'
                          : isSorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                    >
                      {header.isPlaceholder ? null : (
                        <span className="inline-flex items-center">
                          <table.FlexRender header={header} />
                          {getSortIcon(canSort, isSorted)}
                        </span>
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-48 text-center p-0">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Rows per page</span>
          <Select
            value={String(currentPageSize)}
            onValueChange={(v) => table.setPageSize(Number(v))}
          >
            <SelectTrigger className="h-8 w-[70px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {appConfig.pagination.pageSizeOptions.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <span>
          Page {currentPage + 1} of {Math.max(1, totalPages)}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage?.()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage?.()}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
