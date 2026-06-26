import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import alertsJson from '@/mock/alerts.json'
import type { AlertItem } from '@/types'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'
import { useConfigStore } from '@/stores/config'

export const useAlertStore = defineStore('alert', () => {
  const allAlerts = ref<AlertItem[]>(alertsJson as AlertItem[])
  const disposedIds = ref<string[]>(getStorage<string[]>(STORAGE_KEYS.disposedAlerts, []))
  const selectedId = ref<string | null>(null)
  const diagnosisCache = ref<Record<string, string>>({})

  const activeAlerts = computed(() =>
    allAlerts.value.filter((a) => !disposedIds.value.includes(a.id)),
  )

  const dashboardHighAlerts = computed(() =>
    activeAlerts.value.filter((a) => a.level === 'high').slice(0, 3),
  )

  const monitorAlerts = computed(() => {
    const config = useConfigStore()
    let list = activeAlerts.value
    const hideLowNoise = config.thresholds.length >= 4
    if (hideLowNoise) {
      list = list.filter((a) => !(a.level === 'low' && Math.abs(a.changeRate) < 2))
    }
    return list
  })

  function select(id: string) {
    selectedId.value = id
  }

  function dispose(id: string) {
    if (!disposedIds.value.includes(id)) {
      disposedIds.value.push(id)
      setStorage(STORAGE_KEYS.disposedAlerts, disposedIds.value)
    }
  }

  function cacheDiagnosis(id: string, text: string) {
    diagnosisCache.value[id] = text
  }

  return {
    allAlerts,
    activeAlerts,
    dashboardHighAlerts,
    monitorAlerts,
    selectedId,
    diagnosisCache,
    select,
    dispose,
    cacheDiagnosis,
  }
})