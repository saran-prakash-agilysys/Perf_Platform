import type { RouteObject } from 'react-router-dom'

export interface RouteMeta {
  id: string
  label: string
  module: string
  submodule?: string
  breadcrumb?: string
  title?: string
}

export type AppRouteObject = RouteObject & {
  meta?: RouteMeta
  children?: AppRouteObject[]
}
