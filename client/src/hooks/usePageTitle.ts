import { useEffect } from 'react'
import { APP_NAME } from '@/app/config/constants'

export function usePageTitle(parts: string[]) {
  useEffect(() => {
    const segments = [...parts.filter(Boolean), APP_NAME]
    document.title = segments.join(' · ')
    return () => {
      document.title = APP_NAME
    }
  }, [parts])
}
