import { Outlet } from 'react-router-dom'
import { Suspense } from 'react'
import { Toaster } from 'sonner'
import { Sidebar } from '@/platform/sidebar/Sidebar'
import { Header } from '@/platform/header/Header'
import { PageContainer } from '@/platform/page/PageContainer'
import { navigationItems } from '@/app/navigation/navigation.config'
import { PageSkeleton } from '@/components/feedback/LoadingSkeleton'

export function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar items={navigationItems} />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header />
        <PageContainer>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </PageContainer>
      </div>
      <Toaster richColors position="top-right" />
    </div>
  )
}
