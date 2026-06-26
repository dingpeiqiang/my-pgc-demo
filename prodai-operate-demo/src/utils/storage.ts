const PREFIX = 'po_demo_'

export function getStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function setStorage<T>(key: string, value: T): void {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

export function removeStorage(key: string): void {
  localStorage.removeItem(PREFIX + key)
}

export const STORAGE_KEYS = {
  filters: (pageId: string) => `filters_${pageId}`,
  initiationDraft: 'initiation_draft',
  marketDraft: 'market_judgment_draft',
  todos: 'todos',
  config: 'config',
  disposedAlerts: 'disposed_alerts',
  monitorDisposeRecords: 'monitor_dispose_records',
  auditTasks: 'audit_tasks',
  auditViolations: 'audit_violations',
  auditDisposeRecords: 'audit_dispose_records',
} as const