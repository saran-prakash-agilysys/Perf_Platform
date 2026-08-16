import type { ReactNode } from 'react'
import { TanStackQueryProvider } from './TanStackQueryProvider'
import { ThemeProvider } from './ThemeProvider'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <TanStackQueryProvider>
      <ThemeProvider>{children}</ThemeProvider>
    </TanStackQueryProvider>
  )
}
