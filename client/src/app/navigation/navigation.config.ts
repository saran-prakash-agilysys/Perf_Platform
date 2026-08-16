import { dashboardNavigation } from '@/features/dashboard/navigation'
import { salesNavigation } from '@/features/sales/navigation'
import { wlmNavigation } from '@/features/wlm/navigation'
import type { NavItem } from './navigation.types'

export const navigationItems: NavItem[] = [dashboardNavigation, wlmNavigation, salesNavigation]
