import { describe, it, expect } from 'vitest'
import {
  isNavItemActive,
  resolveBreadcrumbs,
  resolvePageTitle,
} from '@/app/navigation/navigation.utils'
import type { NavItem } from '@/app/navigation/navigation.types'

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/' },
  {
    id: 'sales',
    label: 'Sales',
    path: '/sales',
    children: [
      { id: 'sales.orders', label: 'Orders', path: '/sales/orders' },
      { id: 'sales.invoices', label: 'Invoices', path: '/sales/invoices' },
    ],
  },
]

describe('isNavItemActive', () => {
  it('matches the root item at /', () => {
    expect(isNavItemActive(navItems[0], '/')).toBe(true)
  })

  it('does not match root item at /sales', () => {
    expect(isNavItemActive(navItems[0], '/sales')).toBe(false)
  })

  it('matches parent when child is active', () => {
    expect(isNavItemActive(navItems[1], '/sales/orders')).toBe(true)
  })

  it('matches child directly', () => {
    expect(isNavItemActive(navItems[1].children![0], '/sales/orders')).toBe(true)
  })

  it('does not match sibling child', () => {
    expect(isNavItemActive(navItems[1].children![0], '/sales/invoices')).toBe(false)
  })
})

describe('resolveBreadcrumbs', () => {
  it('returns empty array for unmatched path', () => {
    expect(resolveBreadcrumbs(navItems, '/unknown')).toEqual([])
  })

  it('resolves top-level module breadcrumb', () => {
    const crumbs = resolveBreadcrumbs(navItems, '/sales')
    expect(crumbs).toEqual([{ label: 'Sales', path: '/sales' }])
  })

  it('resolves module + submodule breadcrumbs', () => {
    const crumbs = resolveBreadcrumbs(navItems, '/sales/orders')
    expect(crumbs).toEqual([
      { label: 'Sales', path: '/sales' },
      { label: 'Orders', path: '/sales/orders' },
    ])
  })

  it('resolves dashboard at /', () => {
    const crumbs = resolveBreadcrumbs(navItems, '/')
    expect(crumbs).toEqual([{ label: 'Dashboard', path: '/' }])
  })
})

describe('resolvePageTitle', () => {
  it('returns submodule label when on submodule path', () => {
    expect(resolvePageTitle(navItems, '/sales/orders')).toBe('Orders')
  })

  it('returns module label when on module path', () => {
    expect(resolvePageTitle(navItems, '/sales')).toBe('Sales')
  })

  it('returns dashboard label at /', () => {
    expect(resolvePageTitle(navItems, '/')).toBe('Dashboard')
  })

  it('returns empty string for unmatched path', () => {
    expect(resolvePageTitle(navItems, '/unknown')).toBe('')
  })
})
