import { Download, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { downloadWlmExcel } from '../services/wlm-result.api'

interface WlmDownloadButtonProps {
  sessionId: string
  variant?: 'default' | 'outline' | 'secondary'
}

export function WlmDownloadButton({ sessionId, variant = 'outline' }: WlmDownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false)

  async function handleDownload() {
    setIsDownloading(true)
    try {
      const { blob, filename } = await downloadWlmExcel(sessionId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download the WLM report. Please try again.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Button
      variant={variant}
      onClick={handleDownload}
      disabled={isDownloading}
      aria-label="Download WLM Excel report"
    >
      {isDownloading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Download className="h-4 w-4 mr-2" />
      )}
      Download WLM
    </Button>
  )
}
