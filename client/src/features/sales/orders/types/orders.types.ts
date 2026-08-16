export interface Order {
  id: string
  orderNumber: string
  customer: string
  status: 'pending' | 'active' | 'completed' | 'cancelled'
  total: number
  createdAt: string
}

export interface OrderListParams {
  page?: number
  pageSize?: number
  sortId?: string
  sortDesc?: boolean
  q?: string
}

export interface OrderListResponse {
  items: Order[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
