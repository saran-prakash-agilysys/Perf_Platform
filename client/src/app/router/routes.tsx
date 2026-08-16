import { dashboardRoutes } from '@/features/dashboard'
import { salesRoutes } from '@/features/sales'
import { wlmRoutes } from '@/features/wlm'
import type { RouteObject } from 'react-router-dom'

export const appRoutes: RouteObject[] = [...dashboardRoutes, ...wlmRoutes, ...salesRoutes]
