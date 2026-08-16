import { useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorBanner } from '@/components/feedback/ErrorBanner'
import { PageSkeleton } from '@/components/feedback/LoadingSkeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useLatestWlmRun } from '../hooks/useLatestWlmRun'
import { useWlmSessions } from '../../history/hooks/useWlmSessions'
import { WlmLatestRunSummary } from '../components/WlmLatestRunSummary'
import { WlmDownloadButton } from '../../components/WlmDownloadButton'
import { GenerateWlmDialog } from '../components/GenerateWlmDialog'

export default function WlmOverviewPage() {
  usePageTitle(['Overview', 'WLM'])
  const [dialogOpen, setDialogOpen] = useState(false)

  const sessionsQuery = useWlmSessions()
  const { data, isLoading, isError, refetch } = useLatestWlmRun()

  const hasAnySessions = (sessionsQuery.data?.sessions.length ?? 0) > 0
  const isSessionsLoading = sessionsQuery.isLoading

  const headerActions = (
    <div className="flex items-center gap-2">
      {data && <WlmDownloadButton sessionId={data.session_id} variant="outline" />}
      <Button onClick={() => setDialogOpen(true)}>
        <Wand2 className="h-4 w-4 mr-2" />
        Generate WLM
      </Button>
    </div>
  )

  const generateButton = (
    <Button onClick={() => setDialogOpen(true)}>
      <Wand2 className="h-4 w-4 mr-2" />
      Generate WLM
    </Button>
  )

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        <PageHeader
          title="WLM Overview"
          description="Latest workload modelling run and generation."
          actions={headerActions}
        />

        {isLoading || isSessionsLoading ? (
          <PageSkeleton />
        ) : isError ? (
          <ErrorBanner
            title="Failed to load WLM data"
            message="Could not retrieve the latest WLM run. Please retry."
            onRetry={refetch}
          />
        ) : !data && !hasAnySessions ? (
          <EmptyState
            title="No WLM runs available"
            description="Generate your first workload model to see the WLM analysis and workload details here."
            action={generateButton}
          />
        ) : data ? (
          <WlmLatestRunSummary result={data} />
        ) : null}
      </div>

      <GenerateWlmDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}
