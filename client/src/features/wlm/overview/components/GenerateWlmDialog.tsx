import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, X, FileText, FileSpreadsheet, AlertCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { WlmValidationError } from '../../components/WlmValidationError'
import { useWlmGeneration } from '../../hooks/useWlmGeneration'
import { ApiRequestError } from '@/services/api/api-errors'

interface GenerateWlmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ACCEPTED: Record<string, { ext: string; label: string }> = {
  metrics: { ext: '.xlsx', label: 'Excel (.xlsx)' },
  dependency: { ext: '.json', label: 'JSON (.json)' },
}

function validateFileType(file: File, expectedExt: string): string | null {
  const name = file.name.toLowerCase()
  if (!name.endsWith(expectedExt)) {
    return `Expected a ${expectedExt} file, but "${file.name}" was selected.`
  }
  return null
}

function FileDropZone({
  label,
  accept,
  expectedExt,
  icon: Icon,
  file,
  fileError,
  onFileChange,
  disabled,
}: {
  label: string
  accept: string
  expectedExt: string
  icon: typeof FileText
  file: File | null
  fileError: string | null
  onFileChange: (f: File | null, err: string | null) => void
  disabled: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  function handleFile(f: File) {
    const err = validateFileType(f, expectedExt)
    onFileChange(err ? null : f, err)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) handleFile(dropped)
  }

  const inputId = `file-${label.replace(/\s+/g, '-').toLowerCase()}`
  const errorId = `${inputId}-error`

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>{label}</Label>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${label} file input. ${ACCEPTED.metrics.label}`}
        aria-describedby={fileError ? errorId : undefined}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors min-h-[100px]
          ${dragOver ? 'border-primary bg-primary/5' : fileError ? 'border-destructive/50 bg-destructive/5' : 'border-muted-foreground/30 hover:border-primary/60 hover:bg-muted/50'}
          ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        {file ? (
          <>
            <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-center truncate max-w-[200px]">{file.name}</span>
          </>
        ) : (
          <>
            <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <span className="text-sm text-muted-foreground text-center">
              Drop file or <span className="text-primary font-medium">browse</span>
            </span>
            <span className="text-xs text-muted-foreground/70">{accept}</span>
          </>
        )}
      </div>
      {fileError && (
        <div id={errorId} className="flex items-center gap-1.5 text-xs text-destructive" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {fileError}
        </div>
      )}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="sr-only"
        aria-label={label}
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
          // Reset so same file can be re-selected after clearing
          e.target.value = ''
        }}
      />
    </div>
  )
}

export function GenerateWlmDialog({ open, onOpenChange }: GenerateWlmDialogProps) {
  const navigate = useNavigate()
  const [metricsFile, setMetricsFile] = useState<File | null>(null)
  const [metricsError, setMetricsError] = useState<string | null>(null)
  const [dependencyFile, setDependencyFile] = useState<File | null>(null)
  const [dependencyError, setDependencyError] = useState<string | null>(null)

  function reset() {
    setMetricsFile(null)
    setMetricsError(null)
    setDependencyFile(null)
    setDependencyError(null)
    mutation.reset()
  }

  function handleClose() {
    if (mutation.isPending) return
    onOpenChange(false)
    reset()
  }

  const mutation = useWlmGeneration((result) => {
    onOpenChange(false)
    reset()
    navigate(`/wlm/history/${result.session_id}`)
  })

  const bothFilesSelected = !!metricsFile && !!dependencyFile
  const hasValidationErrors = !!metricsError || !!dependencyError
  const errorMessage = mutation.error?.message
  const errorDetails = mutation.error instanceof ApiRequestError ? mutation.error.details : undefined

  function handleGenerate() {
    if (!metricsFile || !dependencyFile) return
    mutation.mutate({ metricsFile, dependencyFile })
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Generate WLM</DialogTitle>
          <DialogDescription>
            Upload both required files to generate the workload model.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <FileDropZone
            label="Production Metrics"
            accept=".xlsx"
            expectedExt=".xlsx"
            icon={FileSpreadsheet}
            file={metricsFile}
            fileError={metricsError}
            onFileChange={(f, err) => { setMetricsFile(f); setMetricsError(err) }}
            disabled={mutation.isPending}
          />
          <FileDropZone
            label="Dependency Mapping"
            accept=".json"
            expectedExt=".json"
            icon={FileText}
            file={dependencyFile}
            fileError={dependencyError}
            onFileChange={(f, err) => { setDependencyFile(f); setDependencyError(err) }}
            disabled={mutation.isPending}
          />

          {(metricsFile || dependencyFile) && (
            <div className="rounded-md border bg-muted/40 px-3 py-2 space-y-1 text-sm">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Selected files
              </p>
              {metricsFile && (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{metricsFile.name}</span>
                  <button
                    type="button"
                    aria-label="Remove metrics file"
                    onClick={() => { setMetricsFile(null); setMetricsError(null) }}
                    disabled={mutation.isPending}
                    className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              {dependencyFile && (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{dependencyFile.name}</span>
                  <button
                    type="button"
                    aria-label="Remove dependency file"
                    onClick={() => { setDependencyFile(null); setDependencyError(null) }}
                    disabled={mutation.isPending}
                    className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <WlmValidationError message={errorMessage} details={errorDetails} />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={!bothFilesSelected || hasValidationErrors || mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Upload className="h-4 w-4 mr-2 animate-bounce" />
                Generating…
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Generate WLM
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
