import type { RouteObject } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { ErrorLayout } from '@/layouts/ErrorLayout'

export const dashboardRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <ErrorLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('./pages/DashboardPage')).default,
        }),
      },
    ],
  },
]
