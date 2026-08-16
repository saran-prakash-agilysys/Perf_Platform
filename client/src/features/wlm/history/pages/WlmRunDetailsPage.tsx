import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorBanner } from '@/components/feedback/ErrorBanner'
import { PageSkeleton } from '@/components/feedback/LoadingSkeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useWlmResult } from '../hooks/useWlmResult'
import { WlmRunDetails } from '../components/WlmRunDetails'
import { WlmDownloadButton } from '../../components/WlmDownloadButton'

export default function WlmRunDetailsPage() {
  usePageTitle(['Run Details', 'WLM'])
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { data, isLoading, isError, refetch } = useWlmResult(sessionId)

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Run Details"
        description={sessionId ? `Session: ${sessionId}` : ''}
        actions={
          <div className="flex items-center gap-2">
            {data && <WlmDownloadButton sessionId={data.session_id} variant="outline" />}
            <Button variant="outline" onClick={() => navigate('/wlm/history')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to History
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <PageSkeleton />
      ) : isError ? (
        <ErrorBanner
          title="Failed to load run details"
          message="Could not retrieve the WLM result for this session."
          onRetry={refetch}
        />
      ) : data ? (
        <WlmRunDetails result={data} />
      ) : null}
    </div>
  )
}
