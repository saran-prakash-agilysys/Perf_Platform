import { ShoppingCart } from 'lucide-react'
import type { NavItem } from '@/app/navigation/navigation.types'

export const salesNavigation: NavItem = {
  id: 'sales',
  label: 'Sales',
  path: '/sales',
  icon: ShoppingCart,
  children: [
    {
      id: 'sales.orders',
      label: 'Orders',
      path: '/sales/orders',
    },
    {
      id: 'sales.invoices',
      label: 'Invoices',
      path: '/sales/invoices',
    },
  ],
}
