import { LayoutDashboard } from 'lucide-react'
import type { NavItem } from '@/app/navigation/navigation.types'

export const dashboardNavigation: NavItem = {
  id: 'dashboard',
  label: 'Dashboard',
  path: '/',
  icon: LayoutDashboard,
}
