export const APP_NAME = 'Platform'
export const STORAGE_PREFIX = 'platform-ui'
export const STORAGE_KEYS = {
  THEME: `${STORAGE_PREFIX}:theme`,
  SIDEBAR: `${STORAGE_PREFIX}:sidebar`,
  TABLE: (module: string, submodule: string, tableId: string) =>
    `${STORAGE_PREFIX}:table:${module}:${submodule}:${tableId}`,
} as const
