import { AlertCircle } from 'lucide-react'
import { isWlmErrorBody } from '../types/wlm-api.types'

interface WlmValidationErrorProps {
  message: string
  details?: unknown
}

export function WlmValidationError({ message, details }: WlmValidationErrorProps) {
  const wlmError = isWlmErrorBody(details) ? details : null

  return (
    <div
      className="rounded-md border border-destructive/50 bg-destructive/10 p-4 space-y-2 text-sm"
      role="alert"
    >
      <div className="flex items-start gap-2 text-destructive font-medium">
        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>

      {wlmError && wlmError.api && (
        <dl className="pl-6 space-y-1 text-muted-foreground">
          <div className="flex gap-2">
            <dt className="font-medium text-foreground">API:</dt>
            <dd>{wlmError.api}</dd>
          </div>
          {wlmError.total !== undefined && (
            <div className="flex gap-2">
              <dt className="font-medium text-foreground">Total:</dt>
              <dd>{wlmError.total}</dd>
            </div>
          )}
          {wlmError.internal !== undefined && (
            <div className="flex gap-2">
              <dt className="font-medium text-foreground">Internal:</dt>
              <dd>{wlmError.internal}</dd>
            </div>
          )}
          {wlmError.external !== undefined && (
            <div className="flex gap-2">
              <dt className="font-medium text-foreground">External:</dt>
              <dd>{wlmError.external}</dd>
            </div>
          )}
          {wlmError.expected && (
            <div className="flex gap-2">
              <dt className="font-medium text-foreground">Expected:</dt>
              <dd>{wlmError.expected}</dd>
            </div>
          )}
          {wlmError.actual && (
            <div className="flex gap-2">
              <dt className="font-medium text-foreground">Actual:</dt>
              <dd>{wlmError.actual}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
