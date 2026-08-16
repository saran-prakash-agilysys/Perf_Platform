import { useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorBanner } from '@/components/feedback/ErrorBanner'
import { PageSkeleton } from '@/components/feedback/LoadingSkeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useWlmSessions } from '../hooks/useWlmSessions'
import { WlmHistoryTable } from '../components/WlmHistoryTable'
import { GenerateWlmDialog } from '../../overview/components/GenerateWlmDialog'

export default function WlmHistoryPage() {
  usePageTitle(['History', 'WLM'])
  const [dialogOpen, setDialogOpen] = useState(false)
  const { data, isLoading, isError, refetch } = useWlmSessions()

  const sessions = data?.sessions ?? []

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        <PageHeader
          title="WLM History"
          description="All available generated WLM runs."
          actions={
            <Button onClick={() => setDialogOpen(true)}>
              <Wand2 className="h-4 w-4 mr-2" />
              Generate WLM
            </Button>
          }
        />

        {isLoading ? (
          <PageSkeleton />
        ) : isError ? (
          <ErrorBanner
            title="Failed to load WLM history"
            message="Could not retrieve sessions. Please retry."
            onRetry={refetch}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No WLM runs found"
            description="Generate a WLM to create the first run."
            action={
              <Button onClick={() => setDialogOpen(true)}>
                <Wand2 className="h-4 w-4 mr-2" />
                Generate WLM
              </Button>
            }
          />
        ) : (
          <WlmHistoryTable sessions={sessions} isLoading={isLoading} />
        )}
      </div>

      <GenerateWlmDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}
