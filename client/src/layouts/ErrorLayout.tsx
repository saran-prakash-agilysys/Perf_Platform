import { useNavigate, useRouteError } from 'react-router-dom'
import { AlertTriangle, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ErrorLayout() {
  const error = useRouteError() as { status?: number; statusText?: string } | null
  const navigate = useNavigate()

  const is404 = error?.status === 404
  const title = is404 ? '404 — Page Not Found' : 'Something went wrong'
  const description = is404
    ? 'The page you are looking for does not exist or has been moved.'
    : 'An unexpected error occurred. Please try again later.'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center bg-background">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden="true" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="flex gap-3">
        <Button onClick={() => navigate(-1)} variant="outline">
          Go Back
        </Button>
        <Button onClick={() => navigate('/')}>
          <Home className="mr-2 h-4 w-4" /> Go Home
        </Button>
      </div>
    </div>
  )
}
