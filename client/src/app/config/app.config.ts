import { environment } from './environment'

export const appConfig = {
  api: {
    baseUrl: environment.apiBaseUrl,
    timeout: 30_000,
  },
  pagination: {
    defaultPageSize: 20,
    pageSizeOptions: [10, 20, 50, 100],
  },
} as const
