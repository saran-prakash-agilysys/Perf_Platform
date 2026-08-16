import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, ChevronLeft, LayoutDashboard, Menu } from 'lucide-react'
import { useState } from 'react'
import logoUrl from '@/assets/agilysys_logo.png'
import type { NavItem } from '@/app/navigation/navigation.types'
import { isNavItemActive } from '@/app/navigation/navigation.utils'
import { useUiStore } from '@/store/ui.store'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { APP_NAME } from '@/app/config/constants'
import { cn } from '@/lib/utils'

interface SidebarProps {
  items: NavItem[]
}

function NavItemLink({
  item,
  collapsed,
}: {
  item: NavItem
  collapsed: boolean
}) {
  const { pathname } = useLocation()
  const isActive = isNavItemActive(item, pathname)
  const Icon = item.icon ?? LayoutDashboard
  const hasChildren = item.children && item.children.length > 0
  const [open, setOpen] = useState(isActive)

  if (hasChildren) {
    return (
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button
            className={cn(
              'flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground',
              collapsed && 'justify-center px-2',
            )}
            aria-expanded={open}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{item.label}</span>
                <ChevronRight
                  className={cn('h-4 w-4 transition-transform', open && 'rotate-90')}
                />
              </>
            )}
          </button>
        </CollapsibleTrigger>
        {!collapsed && (
          <CollapsibleContent className="pl-6 space-y-0.5">
            {item.children!.map((child) => (
              <NavItemLink key={child.id} item={child} collapsed={false} />
            ))}
          </CollapsibleContent>
        )}
      </Collapsible>
    )
  }

  const linkContent = (
    <Link
      to={item.path}
      className={cn(
        'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        isActive
          ? 'bg-sidebar-accent text-sidebar-primary font-semibold'
          : 'text-sidebar-foreground',
        collapsed && 'justify-center px-2',
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  )

  if (collapsed) {
    return <SimpleTooltip label={item.label}>{linkContent}</SimpleTooltip>
  }

  return linkContent
}

function SidebarContent({
  items,
  collapsed,
  onCollapseToggle,
  showToggle = true,
}: {
  items: NavItem[]
  collapsed: boolean
  onCollapseToggle?: () => void
  showToggle?: boolean
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar border-r border-sidebar-border">
      {/* Logo / Brand */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-sidebar-border px-4',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold text-sidebar-foreground"
          >
            <img src={logoUrl} alt="Agilysys" className="h-7 w-7 object-contain" />
            <span>{APP_NAME}</span>
          </Link>
        )}
        {collapsed && (
          <Link to="/" aria-label="Home">
            <img src={logoUrl} alt="Agilysys" className="h-7 w-7 object-contain" />
          </Link>
        )}
        {showToggle && onCollapseToggle && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={onCollapseToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-2">
        <nav className="space-y-0.5 px-2" aria-label="Main navigation">
          {items.map((item) => (
            <NavItemLink key={item.id} item={item} collapsed={collapsed} />
          ))}
        </nav>
      </ScrollArea>

      <Separator />
      <div className="p-3 text-xs text-sidebar-foreground/50 text-center">
        {!collapsed && 'v1.0'}
      </div>
    </div>
  )
}

export function Sidebar({ items }: SidebarProps) {
  const { sidebarCollapsed, setSidebarCollapsed } = useUiStore()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [mobileOpen, setMobileOpen] = useState(false)

  if (isMobile) {
    return (
      <>
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-3 top-3.5 z-40 h-9 w-9 md:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-64 p-0">
            <SidebarContent
              items={items}
              collapsed={false}
              showToggle={false}
            />
          </SheetContent>
        </Sheet>
      </>
    )
  }

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col h-full transition-all duration-200',
        sidebarCollapsed ? 'w-14' : 'w-60',
      )}
    >
      <SidebarContent
        items={items}
        collapsed={sidebarCollapsed}
        onCollapseToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
    </aside>
  )
}
