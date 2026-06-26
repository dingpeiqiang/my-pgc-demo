import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import violationsSeed from '@/mock/audit/violations.json'
import disposeSeed from '@/mock/audit/dispose-records.json'
import type {
  AuditDisposeRecord,
  AuditSpecialType,
  AuditTask,
  AuditViolation,
} from '@/types'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

const defaultTasks: AuditTask[] = [
  {
    id: 'T001',
    name: '月度产商品合规周期稽核',
    type: 'periodic',
    specialType: 'periodic',
    status: 'disposing',
    progress: 100,
    scopeCity: '全省',
    createdAt: '2026-06-01T08:00:00.000Z',
    completedAt: '2026-06-03T18:00:00.000Z',
    resultSummary: {
      passRate: 92.5,
      violationCount: 18,
      scannedProducts: 126,
      pendingDispose: 12,
    },
  },
  {
    id: 'T002',
    name: '0元资费专项稽核（泸州）',
    type: 'special',
    specialType: 'zero_fee',
    status: 'completed',
    progress: 100,
    scopeCity: '泸州',
    createdAt: '2026-06-18T09:00:00.000Z',
    completedAt: '2026-06-19T11:30:00.000Z',
    resultSummary: {
      passRate: 78.2,
      violationCount: 6,
      scannedProducts: 48,
      pendingDispose: 4,
    },
  },
]

const SPECIAL_LABELS: Record<AuditSpecialType, string> = {
  zero_fee: '0元资费专项',
  low_price: '低价资费专项',
  channel: '渠道合规专项',
  periodic: '周期全量',
}

export const useAuditStore = defineStore('audit', () => {
  const tasks = ref<AuditTask[]>(
    getStorage<AuditTask[]>(STORAGE_KEYS.auditTasks, defaultTasks),
  )
  const violations = ref<AuditViolation[]>(
    getStorage<AuditViolation[]>(STORAGE_KEYS.auditViolations, violationsSeed as AuditViolation[]),
  )
  const disposeRecords = ref<AuditDisposeRecord[]>(
    getStorage<AuditDisposeRecord[]>(
      STORAGE_KEYS.auditDisposeRecords,
      disposeSeed as AuditDisposeRecord[],
    ),
  )

  const activeTaskId = ref<string | null>(null)

  const activeTask = computed(() =>
    tasks.value.find((x) => x.id === activeTaskId.value) ?? null,
  )

  function persistTasks() {
    setStorage(STORAGE_KEYS.auditTasks, tasks.value)
  }

  function persistViolations() {
    setStorage(STORAGE_KEYS.auditViolations, violations.value)
  }

  function persistDispose() {
    setStorage(STORAGE_KEYS.auditDisposeRecords, disposeRecords.value)
  }

  function setActiveTask(id: string | null) {
    activeTaskId.value = id
  }

  function createSpecialTask(specialType: AuditSpecialType, scopeCity = '全省') {
    const id = `T-${Date.now()}`
    const label = SPECIAL_LABELS[specialType]
    tasks.value.unshift({
      id,
      name: `${label}稽核（${scopeCity}）`,
      type: specialType === 'periodic' ? 'periodic' : 'special',
      specialType,
      status: 'draft',
      progress: 0,
      scopeCity,
      createdAt: new Date().toISOString(),
    })
    persistTasks()
    activeTaskId.value = id
    return id
  }

  /** @deprecated 兼容旧调用 */
  function addSpecialZeroFee() {
    return createSpecialTask('zero_fee', '全省')
  }

  function updateTask(id: string, patch: Partial<AuditTask>) {
    const t = tasks.value.find((x) => x.id === id)
    if (t) {
      Object.assign(t, patch)
      persistTasks()
    }
  }

  function violationsForTask(taskId: string | null) {
    if (!taskId) return violations.value
    return violations.value.filter((v) => v.taskId === taskId || !v.taskId)
  }

  function pendingViolationCount(taskId?: string | null) {
    const list = taskId ? violationsForTask(taskId) : violations.value
    return list.filter((v) => v.status === 'pending').length
  }

  function updateViolation(id: string, patch: Partial<AuditViolation>) {
    const v = violations.value.find((x) => x.id === id)
    if (v) {
      Object.assign(v, patch)
      persistViolations()
    }
  }

  function appendScanHits(taskId: string, hits: AuditViolation[]) {
    violations.value = [...hits, ...violations.value.filter((v) => v.taskId !== taskId)]
    persistViolations()
  }

  function submitDispose(payload: {
    taskId: string
    productId: string
    productName: string
    disposeType: AuditDisposeRecord['disposeType']
    comment: string
    operator: string
    ruleCode?: string
    violationIds?: string[]
  }) {
    const statusMap: Record<AuditDisposeRecord['disposeType'], AuditViolation['status']> = {
      optimize: 'optimized',
      limit: 'limited',
      offline: 'offline',
      exempt: 'exempt',
    }
    const status = statusMap[payload.disposeType]
    const targets =
      payload.violationIds?.length
        ? violations.value.filter((v) => payload.violationIds!.includes(v.id))
        : violations.value.filter(
            (v) => v.productId === payload.productId && v.status === 'pending',
          )
    targets.forEach((v) => updateViolation(v.id, { status }))

    disposeRecords.value.unshift({
      id: `D-${Date.now()}`,
      taskId: payload.taskId,
      productId: payload.productId,
      productName: payload.productName,
      disposeType: payload.disposeType,
      comment: payload.comment,
      operator: payload.operator,
      createdAt: new Date().toISOString(),
      ruleCode: payload.ruleCode,
    })
    persistDispose()

    const task = tasks.value.find((x) => x.id === payload.taskId)
    if (task?.resultSummary) {
      const pending = pendingViolationCount(payload.taskId)
      task.resultSummary.pendingDispose = pending
      if (pending === 0 && task.status !== 'disposed') {
        task.status = 'disposed'
      } else if (task.status === 'completed') {
        task.status = 'disposing'
      }
      persistTasks()
    }
  }

  return {
    tasks,
    violations,
    disposeRecords,
    activeTaskId,
    activeTask,
    persist: persistTasks,
    setActiveTask,
    createSpecialTask,
    addSpecialZeroFee,
    updateTask,
    violationsForTask,
    pendingViolationCount,
    updateViolation,
    appendScanHits,
    submitDispose,
  }
})