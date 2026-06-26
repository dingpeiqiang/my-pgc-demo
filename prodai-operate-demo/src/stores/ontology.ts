import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface OntologyLog {
  id: string
  module: string
  action: string
  entityId?: string
  time: string
}

export const useOntologyStore = defineStore('ontology', () => {
  const selectedNodeId = ref<string | null>(null)
  const logs = ref<OntologyLog[]>([
    {
      id: 'L1',
      module: '市场分析',
      action: '查询指标血缘 REVENUE_RATE',
      entityId: 'METRIC_REV',
      time: '2026-06-26T08:00:00',
    },
    {
      id: 'L2',
      module: '运营监控',
      action: '关联告警 A001 与产品 PROD_001',
      entityId: 'PROD_001',
      time: '2026-06-25T09:30:00',
    },
  ])

  function appendLog(entry: Omit<OntologyLog, 'id' | 'time'>) {
    logs.value.unshift({
      ...entry,
      id: `L-${Date.now()}`,
      time: new Date().toISOString(),
    })
  }

  function selectNode(id: string | null) {
    selectedNodeId.value = id
  }

  return { selectedNodeId, logs, appendLog, selectNode }
})