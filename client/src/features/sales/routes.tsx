import type { RouteObject } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { ErrorLayout } from '@/layouts/ErrorLayout'

export const salesRoutes: RouteObject[] = [
  {
    path: '/sales',
    element: <AppLayout />,
    errorElement: <ErrorLayout />,
    children: [
      {
        path: 'orders',
        lazy: async () => ({
          Component: (await import('./orders/pages/OrdersListPage')).default,
        }),
      },
      {
        path: 'invoices',
        lazy: async () => ({
          Component: (await import('./invoices/pages/InvoicesListPage')).default,
        }),
      },
    ],
  },
  {
    path: '*',
    element: <ErrorLayout />,
  },
]
