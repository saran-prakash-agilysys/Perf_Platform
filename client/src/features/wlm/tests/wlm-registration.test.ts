import { describe, it, expect } from 'vitest'
import { wlmRoutes } from '../routes'
import { wlmNavigation } from '../navigation'

describe('WLM route registration', () => {
  it('exports wlmRoutes as an array', () => {
    expect(Array.isArray(wlmRoutes)).toBe(true)
    expect(wlmRoutes.length).toBeGreaterThan(0)
  })

  it('root route is /wlm', () => {
    const root = wlmRoutes[0]
    expect(root.path).toBe('/wlm')
  })

  it('has three child routes (index, history, history/:sessionId)', () => {
    const root = wlmRoutes[0]
    expect(root.children).toHaveLength(3)
  })

  it('all child routes are lazy-loaded', () => {
    const root = wlmRoutes[0]
    root.children?.forEach((child) => {
      expect(typeof child.lazy).toBe('function')
    })
  })
})

describe('WLM navigation registration', () => {
  it('has id "wlm"', () => {
    expect(wlmNavigation.id).toBe('wlm')
  })

  it('root path is /wlm', () => {
    expect(wlmNavigation.path).toBe('/wlm')
  })

  it('has exactly 2 children (Overview, History)', () => {
    expect(wlmNavigation.children).toHaveLength(2)
  })

  it('children are Overview and History', () => {
    const ids = wlmNavigation.children?.map((c) => c.id)
    expect(ids).toContain('wlm.overview')
    expect(ids).toContain('wlm.history')
  })

  it('does not contain a Generate WLM navigation item', () => {
    const allIds = [wlmNavigation.id, ...(wlmNavigation.children?.map(c => c.id) ?? [])]
    expect(allIds.every(id => !id.includes('generate'))).toBe(true)
  })
})
