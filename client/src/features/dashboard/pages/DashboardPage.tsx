import { TrendingUp, Activity, Users } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { usePageTitle } from '@/hooks/usePageTitle'

const kpis = [
  { title: 'Total Orders', value: '—', description: 'All time', icon: TrendingUp },
  { title: 'Active Invoices', value: '—', description: 'Outstanding', icon: Activity },
  { title: 'Customers', value: '—', description: 'Registered', icon: Users },
]

export default function DashboardPage() {
  usePageTitle(['Dashboard'])

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Dashboard"
        description="Overview of your platform activity."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{kpi.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Welcome to Platform</CardTitle>
          <CardDescription>
            Use the sidebar to navigate to any module. Select Sales &rarr; Orders or Invoices to
            explore the data tables.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This platform follows a modular architecture. Each module owns its own routes,
            navigation, services, and state. Add new modules by following the SOP in
            the README.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
