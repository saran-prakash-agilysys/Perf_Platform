import { apiClient } from '@/services/api/api-client'
import type { OrderListParams, OrderListResponse, Order } from '../types/orders.types'

export const ordersApi = {
  list: (params?: OrderListParams) =>
    apiClient.get<OrderListResponse>('/sales/orders', { params: params as Record<string, string | number | boolean | undefined | null> }),

  getById: (id: string) =>
    apiClient.get<Order>(`/sales/orders/${id}`),
}
