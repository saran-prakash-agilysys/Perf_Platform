import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import type { WlmSummary } from '../types/wlm-result.types'

interface WlmSummaryCardsProps {
  summary: WlmSummary
}

export function WlmSummaryCards({ summary }: WlmSummaryCardsProps) {
  const cards = [
    { label: 'Total APIs', value: formatNumber(summary.total_apis) },
    { label: 'Entry APIs', value: formatNumber(summary.entry_api_count) },
    { label: 'Internal APIs', value: formatNumber(summary.internal_api_count) },
    { label: 'Mixed APIs', value: formatNumber(summary.mixed_api_count) },
  ]

  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{card.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
