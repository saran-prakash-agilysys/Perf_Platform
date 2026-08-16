import { appConfig } from '@/app/config/app.config'
import { ApiRequestError, normalizeError } from './api-errors'
import type { RequestOptions } from './api-types'

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const url = new URL(`${appConfig.api.baseUrl}${path}`)
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        url.searchParams.set(key, String(val))
      }
    })
  }
  return url.toString()
}

async function request<T>(
  method: string,
  path: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<T> {
  const { params, headers, signal, body } = options
  const url = buildUrl(path, params)

  // Don't set Content-Type for FormData — let the browser include the multipart boundary
  const isFormData = body instanceof FormData
  const baseHeaders: Record<string, string> = { Accept: 'application/json' }
  if (!isFormData) baseHeaders['Content-Type'] = 'application/json'

  const response = await fetch(url, {
    method,
    headers: { ...baseHeaders, ...headers },
    body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
    signal,
  })

  if (!response.ok) {
    let errorBody: unknown
    try {
      errorBody = await response.json()
    } catch {
      errorBody = null
    }
    throw new ApiRequestError(normalizeError(response.status, errorBody))
  }

  if (response.status === 204) return undefined as T

  return response.json() as Promise<T>
}

export interface DownloadResult {
  blob: Blob
  filename: string
}

async function downloadBlob(path: string, options?: RequestOptions): Promise<DownloadResult> {
  const url = buildUrl(path, options?.params)
  const response = await fetch(url, {
    headers: { ...options?.headers },
    signal: options?.signal,
  })

  if (!response.ok) {
    let errorBody: unknown
    try {
      errorBody = await response.json()
    } catch {
      errorBody = null
    }
    throw new ApiRequestError(normalizeError(response.status, errorBody))
  }

  const blob = await response.blob()
  const contentDisposition = response.headers.get('content-disposition') ?? ''
  const filename = contentDisposition.match(/filename="?([^";\n]+)"?/)?.[1] ?? 'download'
  return { blob, filename }
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, options),

  post: <T>(path: string, body: unknown, options?: RequestOptions) =>
    request<T>('POST', path, { ...options, body }),

  put: <T>(path: string, body: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, { ...options, body }),

  patch: <T>(path: string, body: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, { ...options, body }),

  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>('DELETE', path, options),

  download: (path: string, options?: RequestOptions) =>
    downloadBlob(path, options),
}

