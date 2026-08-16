import { describe, it, expect, beforeEach } from 'vitest'
import { useUiStore } from '@/store/ui.store'

beforeEach(() => {
  useUiStore.setState({ sidebarCollapsed: false, theme: 'system' })
})

describe('useUiStore', () => {
  it('has default values', () => {
    const state = useUiStore.getState()
    expect(state.sidebarCollapsed).toBe(false)
    expect(state.theme).toBe('system')
  })

  it('setSidebarCollapsed updates the value', () => {
    useUiStore.getState().setSidebarCollapsed(true)
    expect(useUiStore.getState().sidebarCollapsed).toBe(true)
  })

  it('setTheme updates the value', () => {
    useUiStore.getState().setTheme('dark')
    expect(useUiStore.getState().theme).toBe('dark')
  })
})
