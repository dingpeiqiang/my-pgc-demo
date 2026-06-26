import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import defaultConfig from '@/mock/config/default-config.json'
import type { AlertThreshold, DataCaliber, RiskRuleConfig, RoleConfig } from '@/types'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

interface ConfigState {
  calibers: DataCaliber[]
  thresholds: AlertThreshold[]
  riskRules: RiskRuleConfig[]
  roles: RoleConfig[]
  riskCapacityRatioThreshold: number
}

export const useConfigStore = defineStore('config', () => {
  const state = ref<ConfigState>(
    getStorage<ConfigState>(STORAGE_KEYS.config, defaultConfig as ConfigState),
  )

  const enabledCaliber = computed(() => state.value.calibers.find((c) => c.enabled))

  function save() {
    setStorage(STORAGE_KEYS.config, state.value)
  }

  function setEnabledCaliber(id: string) {
    state.value.calibers.forEach((c) => {
      c.enabled = c.id === id
    })
    save()
  }

  return {
    calibers: computed(() => state.value.calibers),
    thresholds: computed(() => state.value.thresholds),
    riskRules: computed(() => state.value.riskRules),
    roles: computed(() => state.value.roles),
    riskCapacityRatioThreshold: computed(() => state.value.riskCapacityRatioThreshold),
    enabledCaliber,
    state,
    save,
    setEnabledCaliber,
  }
})