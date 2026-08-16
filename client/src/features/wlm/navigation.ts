import { BarChart3 } from 'lucide-react'
import type { NavItem } from '@/app/navigation/navigation.types'

export const wlmNavigation: NavItem = {
  id: 'wlm',
  label: 'WLM',
  icon: BarChart3,
  path: '/wlm',
  children: [
    {
      id: 'wlm.overview',
      label: 'Overview',
      path: '/wlm',
    },
    {
      id: 'wlm.history',
      label: 'History',
      path: '/wlm/history',
    },
  ],
}
