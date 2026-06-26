<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { ElMessage } from 'element-plus'
import cities from '@/mock/org/cities.json'
import products from '@/mock/products/catalog.json'
import p7 from '@/mock/monitor/periods/7d.json'
import p30 from '@/mock/monitor/periods/30d.json'
import drillProvince from '@/mock/monitor/drill/A001/province.json'
import drillCity from '@/mock/monitor/drill/A001/city.json'
import drillChannel from '@/mock/monitor/drill/A001/channel.json'
import drillSegment from '@/mock/monitor/drill/A001/segment.json'
import type { AlertItem, DrillLevel, DrillStackItem } from '@/types'
import AlertLevelTag from '@/components/AlertLevelTag.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useAlertStore } from '@/stores/alert'
import { useTodoStore } from '@/stores/todo'
import { useOntologyStore } from '@/stores/ontology'
import { useAiSimulator } from '@/composables/useAiSimulator'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'
import { formatDateTime, formatPercent } from '@/utils/format'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

use([CanvasRenderer, LineChart, BarChart, GridComponent, TooltipComponent])

const route = useRoute()
const router = useRouter()
const alertStore = useAlertStore()
const todoStore = useTodoStore()
const ontologyStore = useOntologyStore()
const { getAlertDiagnosis } = useAiSimulator()
const { loading: aiLoading, run: runAi } = useSimulatedLoading()

const period = ref('30d')
const cityFilter = ref('all')
const productFilter = ref('all')
const metricSearch = ref('')
const drillStack = ref<DrillStackItem[]>([{ level: 'province', code: '37', name: '全省' }])
const drillLevel = ref<DrillLevel>('province')
const aiText = ref('')
const tableRef = ref()

const periodData = computed(() => (period.value === '7d' ? p7 : p30))

const trendOption = computed(() => ({
  color: ['#0066CC', '#52C41A'],
  tooltip: { trigger: 'axis' },
  legend: { data: ['营收(百万)', '转化率%'] },
  xAxis: { type: 'category', data: periodData.value.trend.dates },
  yAxis: [{ type: 'value' }, { type: 'value', splitLine: { show: false } }],
  series: [
    { name: '营收(百万)', type: 'line', data: periodData.value.trend.revenue },
    { name: '转化率%', type: 'line', yAxisIndex: 1, data: periodData.value.trend.conv },
  ],
}))

const drillMaps: Record<DrillLevel, { chart: { categories: string[]; values: number[] }; name: string }> = {
  province: drillProvince,
  city: drillCity,
  channel: drillChannel,
  segment: drillSegment,
}

const drillOption = computed(() => {
  const d = drillMaps[drillLevel.value]
  return {
    color: ['#0066CC'],
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: d.chart.categories },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: d.chart.values }],
  }
})

const filteredAlerts = computed(() => {
  let list = alertStore.monitorAlerts
  if (cityFilter.value !== 'all') {
    list = list.filter((a) => a.cityCode === cityFilter.value)
  }
  if (productFilter.value !== 'all') {
    list = list.filter((a) => a.productId === productFilter.value)
  }
  if (metricSearch.value) {
    const q = metricSearch.value.toLowerCase()
    list = list.filter(
      (a) =>
        a.metricName.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q),
    )
  }
  return list
})

const selectedAlert = computed(() =>
  alertStore.allAlerts.find((a) => a.id === alertStore.selectedId),
)

function persistFilters() {
  setStorage(STORAGE_KEYS.filters('monitor'), {
    period: period.value,
    cityFilter: cityFilter.value,
    productFilter: productFilter.value,
  })
}

function loadFilters() {
  const f = getStorage<Record<string, string> | null>(STORAGE_KEYS.filters('monitor'), null)
  if (!f) return
  if (f.period) period.value = f.period
  if (f.cityFilter) cityFilter.value = f.cityFilter
  if (f.productFilter) productFilter.value = f.productFilter
}

function selectAlert(row: AlertItem) {
  alertStore.select(row.id)
  drillStack.value = [
    { level: 'province', code: '37', name: '全省' },
    { level: 'city', code: row.cityCode, name: row.cityName },
  ]
  drillLevel.value = 'city'
}

const drillOrder: DrillLevel[] = ['province', 'city', 'channel', 'segment']

function drillDeeper() {
  const idx = drillOrder.indexOf(drillLevel.value)
  if (idx < drillOrder.length - 1) {
    const next = drillOrder[idx + 1]
    drillLevel.value = next
    const names: Record<DrillLevel, string> = {
      province: '全省',
      city: selectedAlert.value?.cityName ?? '成都',
      channel: '营业厅',
      segment: '高价值存量',
    }
    drillStack.value.push({ level: next, code: next, name: names[next] })
  }
}

function onBreadcrumb(level: DrillLevel) {
  drillLevel.value = level
  const idx = drillStack.value.findIndex((s) => s.level === level)
  if (idx >= 0) drillStack.value = drillStack.value.slice(0, idx + 1)
}

async function runAiDiagnosis() {
  if (!selectedAlert.value) {
    ElMessage.warning('请先选择告警')
    return
  }
  await runAi(2500)
  aiText.value = getAlertDiagnosis(selectedAlert.value.id)
  alertStore.cacheDiagnosis(selectedAlert.value.id, aiText.value)
  ontologyStore.appendLog({
    module: '运营监控',
    action: `AI 归因 ${selectedAlert.value.id}`,
    entityId: selectedAlert.value.productId,
  })
}

function addTodo() {
  if (!selectedAlert.value) return
  todoStore.add({
    title: `【${selectedAlert.value.level === 'high' ? '高危' : '告警'}】${selectedAlert.value.cityName} ${selectedAlert.value.metricName}排查`,
    type: 'alert',
    priority: selectedAlert.value.level === 'high' ? 'high' : selectedAlert.value.level === 'medium' ? 'medium' : 'low',
    targetRoute: '/operation-monitor',
    targetQuery: { alertId: selectedAlert.value.id },
  })
  ElMessage.success('已加入待办，首页可见')
}

async function scrollToAlert(id: string) {
  alertStore.select(id)
  await nextTick()
  const row = document.querySelector(`[data-alert-id="${id}"]`)
  row?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

watch([period, cityFilter, productFilter], persistFilters)

onMounted(() => {
  loadFilters()
  const alertId = route.query.alertId as string | undefined
  if (alertId) {
    void scrollToAlert(alertId)
    const a = alertStore.allAlerts.find((x) => x.id === alertId)
    if (a) selectAlert(a)
  }
  if (route.query.drill === 'province') drillLevel.value = 'province'
})
</script>

<template>
  <div class="monitor-page">
    <PageHeader>
      <el-button type="primary" @click="router.push('/risk-audit')">合规稽核</el-button>
    </PageHeader>

    <div class="card-panel toolbar">
      <el-input v-model="metricSearch" placeholder="指标/产品搜索" clearable style="width: 200px" />
      <el-select v-model="period" style="width: 100px">
        <el-option label="7天" value="7d" />
        <el-option label="30天" value="30d" />
      </el-select>
      <el-select v-model="cityFilter" style="width: 120px">
        <el-option v-for="c in cities" :key="c.code" :label="c.name" :value="c.code" />
      </el-select>
      <el-select v-model="productFilter" style="width: 180px">
        <el-option label="全部产品" value="all" />
        <el-option v-for="p in products" :key="p.id" :label="p.name" :value="p.id" />
      </el-select>
      <el-button link type="primary" @click="router.push('/system-config?tab=threshold')">
        告警规则配置
      </el-button>
    </div>

    <div class="kpi-row card-panel">
      <div class="kpi">
        <span class="label">营收（百万）</span>
        <span class="val">{{ periodData.kpis.revenue }}</span>
      </div>
      <div class="kpi">
        <span class="label">转化率</span>
        <span class="val">{{ periodData.kpis.convRate }}%</span>
      </div>
      <div class="kpi">
        <span class="label">用户规模</span>
        <span class="val">{{ (periodData.kpis.userScale / 10000).toFixed(0) }}万</span>
      </div>
    </div>

    <div class="main">
      <div class="left">
        <div class="card-panel">
          <div class="sub-title">核心指标趋势</div>
          <VChart :option="trendOption" autoresize style="height: 240px" />
        </div>

        <div class="card-panel">
          <div class="sub-title">异常告警列表</div>
          <el-table
            ref="tableRef"
            :data="filteredAlerts"
            size="small"
            highlight-current-row
            :row-key="(row: AlertItem) => row.id"
            :row-class-name="({ row }: { row: AlertItem }) => (row.id === alertStore.selectedId ? 'is-selected' : '')"
            @row-click="selectAlert"
          >
            <el-table-column label="等级" width="72">
              <template #default="{ row }">
                <span :data-alert-id="row.id"><AlertLevelTag :level="row.level" /></span>
              </template>
            </el-table-column>
            <el-table-column prop="metricName" label="指标" />
            <el-table-column label="幅度" width="80">
              <template #default="{ row }">{{ formatPercent(row.changeRate) }}</template>
            </el-table-column>
            <el-table-column prop="productName" label="产品" show-overflow-tooltip />
            <el-table-column prop="cityName" label="地市" width="72" />
            <el-table-column label="时间" width="140">
              <template #default="{ row }">{{ formatDateTime(row.occurredAt) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <div class="right card-panel">
        <div class="sub-title">下钻分析</div>
        <el-breadcrumb separator="/">
          <el-breadcrumb-item
            v-for="s in drillStack"
            :key="s.level"
            @click="onBreadcrumb(s.level)"
          >
            <a href="javascript:;">{{ s.name }}</a>
          </el-breadcrumb-item>
        </el-breadcrumb>
        <VChart :option="drillOption" autoresize style="height: 200px; margin-top: 12px" />
        <el-button size="small" @click="drillDeeper">下一层下钻</el-button>

        <div class="sub-title mt">AI 智能归因</div>
        <el-button type="primary" :loading="aiLoading" size="small" @click="runAiDiagnosis">
          AI 排查
        </el-button>
        <el-button size="small" @click="addTodo">加入待办</el-button>
        <div class="ai-panel">{{ aiText || '选择告警后点击 AI 排查' }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.kpi-row {
  display: flex;
  gap: 48px;
  margin-bottom: 16px;
}

.kpi .label {
  display: block;
  color: #8c8c8c;
  font-size: 12px;
}

.kpi .val {
  font-size: 22px;
  font-weight: 600;
}

.main {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 16px;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 8px;
}

.mt {
  margin-top: 16px;
}

.ai-panel {
  margin-top: 8px;
  padding: 10px;
  background: #fafafa;
  border-radius: 6px;
  white-space: pre-wrap;
  font-size: 12px;
  min-height: 120px;
}

@media (max-width: 1200px) {
  .main {
    grid-template-columns: 1fr;
  }
}
</style>