import type { NavItem } from './navigation.types'

/** Returns true if the item or any descendant matches the current path. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)) {
    return true
  }
  return item.children?.some((child) => isNavItemActive(child, pathname)) ?? false
}

/** Resolves breadcrumb segments from the nav registry for a given pathname. */
export function resolveBreadcrumbs(
  items: NavItem[],
  pathname: string,
): { label: string; path: string }[] {
  for (const item of items) {
    if (item.path !== '/' && pathname.startsWith(item.path)) {
      const crumbs: { label: string; path: string }[] = [
        { label: item.label, path: item.path },
      ]
      if (item.children) {
        for (const child of item.children) {
          if (pathname.startsWith(child.path)) {
            crumbs.push({ label: child.label, path: child.path })
            break
          }
        }
      }
      return crumbs
    }
    if (item.path === '/' && pathname === '/') {
      return [{ label: item.label, path: item.path }]
    }
  }
  return []
}

/** Returns the deepest active NavItem label for use in page titles. */
export function resolvePageTitle(items: NavItem[], pathname: string): string {
  for (const item of items) {
    if (item.children) {
      for (const child of item.children) {
        if (pathname.startsWith(child.path)) return child.label
      }
    }
    if (item.path !== '/' && pathname.startsWith(item.path)) return item.label
    if (item.path === '/' && pathname === '/') return item.label
  }
  return ''
}
