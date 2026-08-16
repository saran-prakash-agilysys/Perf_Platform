import { WlmStatusBadge } from '../../components/WlmStatusBadge'
import { formatDateTime } from '@/lib/date'

interface WlmRunMetaProps {
  sessionId: string
  generatedAt: string
  status: 'VALID' | 'REJECTED'
}

export function WlmRunMeta({ sessionId, generatedAt, status }: WlmRunMetaProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Generated at:</span>
        <span className="font-medium">{formatDateTime(generatedAt)}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Status:</span>
        <WlmStatusBadge value={status} />
      </div>
      <div className="flex items-center gap-2 text-muted-foreground">
        <span>Session:</span>
        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{sessionId}</code>
      </div>
    </div>
  )
}
