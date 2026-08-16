export interface Invoice {
  id: string
  invoiceNumber: string
  customer: string
  status: 'pending' | 'paid' | 'overdue' | 'cancelled'
  amount: number
  dueDate: string
  issuedAt: string
}

export interface InvoiceListParams {
  page?: number
  pageSize?: number
  sortId?: string
  sortDesc?: boolean
  q?: string
}

export interface InvoiceListResponse {
  items: Invoice[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
