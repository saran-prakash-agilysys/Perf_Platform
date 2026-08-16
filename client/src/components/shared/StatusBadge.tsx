import { Badge, type BadgeProps } from '@/components/ui/badge'

type Status = 'active' | 'inactive' | 'pending' | 'cancelled' | 'completed' | 'error' | string

const statusVariantMap: Record<string, BadgeProps['variant']> = {
  active: 'success',
  completed: 'success',
  pending: 'warning',
  inactive: 'secondary',
  cancelled: 'secondary',
  error: 'destructive',
}

interface StatusBadgeProps {
  status: Status
  label?: string
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const variant = statusVariantMap[status.toLowerCase()] ?? 'outline'
  return <Badge variant={variant}>{label ?? status}</Badge>
}
