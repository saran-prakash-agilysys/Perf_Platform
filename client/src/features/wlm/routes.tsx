import type { RouteObject } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { ErrorLayout } from '@/layouts/ErrorLayout'

export const wlmRoutes: RouteObject[] = [
  {
    path: '/wlm',
    element: <AppLayout />,
    errorElement: <ErrorLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('./overview/pages/WlmOverviewPage')).default,
        }),
      },
      {
        path: 'history',
        lazy: async () => ({
          Component: (await import('./history/pages/WlmHistoryPage')).default,
        }),
      },
      {
        path: 'history/:sessionId',
        lazy: async () => ({
          Component: (await import('./history/pages/WlmRunDetailsPage')).default,
        }),
      },
    ],
  },
]
