import { apiClient } from '@/services/api/api-client'
import type { InvoiceListParams, InvoiceListResponse, Invoice } from '../types/invoices.types'

export const invoicesApi = {
  list: (params?: InvoiceListParams) =>
    apiClient.get<InvoiceListResponse>('/sales/invoices', { params: params as Record<string, string | number | boolean | undefined | null> }),

  getById: (id: string) =>
    apiClient.get<Invoice>(`/sales/invoices/${id}`),
}
