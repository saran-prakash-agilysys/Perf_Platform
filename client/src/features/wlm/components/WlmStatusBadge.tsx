import { Badge } from '@/components/ui/badge'
import type { WlmStatus, WlmClassification } from '../types/wlm-result.types'

interface WlmStatusBadgeProps {
  value: WlmStatus | WlmClassification
}

const variantMap: Record<string, 'success' | 'destructive' | 'default' | 'secondary' | 'warning'> = {
  VALID: 'success',
  REJECTED: 'destructive',
  ENTRY: 'default',
  INTERNAL: 'secondary',
  MIXED: 'warning',
}

export function WlmStatusBadge({ value }: WlmStatusBadgeProps) {
  const variant = variantMap[value] ?? 'outline'
  return <Badge variant={variant}>{value}</Badge>
}
