<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { ElMessage } from 'element-plus'
import cities from '@/mock/org/cities.json'
import products from '@/mock/products/catalog.json'
import p7 from '@/mock/monitor/periods/7d.json'
import p30 from '@/mock/monitor/periods/30d.json'
import drillProvince from '@/mock/monitor/drill/A001/province.json'
import drillCity from '@/mock/monitor/drill/A001/city.json'
import drillChannel from '@/mock/monitor/drill/A001/channel.json'
import drillSegment from '@/mock/monitor/drill/A001/segment.json'
import type { AlertItem, DrillLevel, DrillStackItem, MonitorDisposeType } from '@/types'
import AlertLevelTag from '@/components/AlertLevelTag.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useAlertStore } from '@/stores/alert'
import { useConfigStore } from '@/stores/config'
import { useTodoStore } from '@/stores/todo'
import { useUserStore } from '@/stores/user'
import { useOntologyStore } from '@/stores/ontology'
import { useAiSimulator } from '@/composables/useAiSimulator'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'
import { formatDateTime, formatPercent } from '@/utils/format'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

type WorkTab = 'alerts' | 'metrics' | 'trace'

const route = useRoute()
const router = useRouter()
const alertStore = useAlertStore()
const configStore = useConfigStore()
const todoStore = useTodoStore()
const userStore = useUserStore()
const ontologyStore = useOntologyStore()
const { getAlertDiagnosis } = useAiSimulator()
const { loading: aiLoading, run: runAi } = useSimulatedLoading()

const period = ref('30d')
const cityFilter = ref('all')
const productFilter = ref('all')
const levelFilter = ref<'all' | AlertItem['level']>('all')
const metricSearch = ref('')
const workTab = ref<WorkTab>('alerts')
const drillStack = ref<DrillStackItem[]>([{ level: 'province', code: '51', name: '全省' }])
const drillLevel = ref<DrillLevel>('province')
const aiText = ref('')
const disposeType = ref<MonitorDisposeType>('optimize')
const disposeComment = ref('')

const DISPOSE_LABEL: Record<MonitorDisposeType, string> = {
  optimize: '运营优化',
  limit: '限投渠道',
  follow: '持续观察',
  false_alarm: '误报关闭',
}

const periodData = computed(() => (period.value === '7d' ? p7 : p30))

const trendOption = computed(() => ({
  color: ['#0066CC', '#52C41A'],
  tooltip: { trigger: 'axis' },
  legend: { data: ['营收(百万)', '转化率%'], bottom: 0 },
  grid: { left: 48, right: 48, top: 24, bottom: 36 },
  xAxis: { type: 'category', data: periodData.value.trend.dates },
  yAxis: [{ type: 'value' }, { type: 'value', splitLine: { show: false } }],
  series: [
    { name: '营收(百万)', type: 'line', smooth: true, data: periodData.value.trend.revenue },
    { name: '转化率%', type: 'line', smooth: true, yAxisIndex: 1, data: periodData.value.trend.conv },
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
    grid: { left: 48, right: 12, top: 24, bottom: 28 },
    xAxis: { type: 'category', data: d.chart.categories, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: d.chart.values, barMaxWidth: 28 }],
  }
})

const levelPieOption = computed(() => {
  const list = filteredAlerts.value
  const counts = { high: 0, medium: 0, low: 0 }
  list.forEach((a) => {
    counts[a.level] += 1
  })
  return {
    color: ['#ff4d4f', '#faad14', '#8c8c8c'],
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['48%', '72%'],
        label: { formatter: '{b}\n{c}条' },
        data: [
          { name: '高危', value: counts.high },
          { name: '中危', value: counts.medium },
          { name: '低危', value: counts.low },
        ].filter((x) => x.value > 0),
      },
    ],
  }
})

const cityBarOption = computed(() => {
  const map = new Map<string, number>()
  filteredAlerts.value.forEach((a) => {
    map.set(a.cityName, (map.get(a.cityName) ?? 0) + 1)
  })
  const entries = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  return {
    color: ['#0066CC'],
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 12, top: 16, bottom: 28 },
    xAxis: { type: 'category', data: entries.map((e) => e[0]), axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', data: entries.map((e) => e[1]), barMaxWidth: 24 }],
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
  if (levelFilter.value !== 'all') {
    list = list.filter((a) => a.level === levelFilter.value)
  }
  if (metricSearch.value) {
    const q = metricSearch.value.toLowerCase()
    list = list.filter(
      (a) =>
        a.metricName.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q),
    )
  }
  return list
})

const selectedAlert = computed(() =>
  alertStore.allAlerts.find((a) => a.id === alertStore.selectedId),
)

const kpi = computed(() => ({
  revenue: periodData.value.kpis.revenue,
  convRate: periodData.value.kpis.convRate,
  userScale: periodData.value.kpis.userScale,
  pending: alertStore.pendingAlertCount,
  highPending: alertStore.highPendingCount,
}))

const enabledThresholds = computed(() => configStore.thresholds)

function persistFilters() {
  setStorage(STORAGE_KEYS.filters('monitor'), {
    period: period.value,
    cityFilter: cityFilter.value,
    productFilter: productFilter.value,
    levelFilter: levelFilter.value,
    workTab: workTab.value,
  })
}

function loadFilters() {
  const f = getStorage<Record<string, string> | null>(STORAGE_KEYS.filters('monitor'), null)
  if (!f) return
  if (f.period) period.value = f.period
  if (f.cityFilter) cityFilter.value = f.cityFilter
  if (f.productFilter) productFilter.value = f.productFilter
  if (f.levelFilter) levelFilter.value = f.levelFilter as typeof levelFilter.value
  if (f.workTab) workTab.value = f.workTab as WorkTab
}

function selectAlert(row: AlertItem) {
  alertStore.select(row.id)
  aiText.value = alertStore.diagnosisCache[row.id] ?? ''
  drillStack.value = [
    { level: 'province', code: '51', name: '全省' },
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

function buildAiFromAlert(a: AlertItem) {
  const cached = alertStore.diagnosisCache[a.id]
  if (cached) return cached
  const sim = getAlertDiagnosis(a.id)
  if (sim) return sim
  const d = a.aiDiagnosis
  return `【异动归因】${a.cityName} · ${a.metricName}（${a.productName}）\n波动：${formatPercent(a.changeRate)}\n根因：${d.rootCause}\n风险：${d.risk}\n建议：${d.suggestion}`
}

async function runAiDiagnosis() {
  if (!selectedAlert.value) {
    ElMessage.warning('请先在告警清单中选择一条异动')
    return
  }
  await runAi(2500)
  aiText.value = buildAiFromAlert(selectedAlert.value)
  alertStore.cacheDiagnosis(selectedAlert.value.id, aiText.value)
  ontologyStore.appendLog({
    module: '运营盯盘',
    action: `AI 归因 ${selectedAlert.value.id}`,
    entityId: selectedAlert.value.productId,
  })
}

function addTodo() {
  if (!selectedAlert.value) {
    ElMessage.warning('请先选择告警')
    return
  }
  const a = selectedAlert.value
  todoStore.add({
    title: `【${a.level === 'high' ? '高危' : '告警'}】${a.cityName} ${a.metricName}排查`,
    type: 'alert',
    priority: a.level === 'high' ? 'high' : a.level === 'medium' ? 'medium' : 'low',
    targetRoute: '/operation-monitor',
    targetQuery: { alertId: a.id },
  })
  ElMessage.success('已加入待办，总览待办区可见')
}

function submitDispose() {
  if (!selectedAlert.value) {
    ElMessage.warning('请选择待闭环的告警')
    return
  }
  if (!disposeComment.value.trim()) {
    ElMessage.warning('请填写处置说明（生产留痕必填）')
    return
  }
  const a = selectedAlert.value
  alertStore.submitMonitorDispose({
    alertId: a.id,
    productId: a.productId,
    productName: a.productName,
    metricName: a.metricName,
    cityName: a.cityName,
    disposeType: disposeType.value,
    comment: disposeComment.value.trim(),
    operator: userStore.displayName,
  })
  disposeComment.value = ''
  aiText.value = ''
  ElMessage.success('告警已闭环，处置记录已留痕')
  ontologyStore.appendLog({
    module: '运营盯盘',
    action: `闭环 ${DISPOSE_LABEL[disposeType.value]} · ${a.productName}`,
    entityId: a.productId,
  })
}

function goAuditForAlert() {
  if (!selectedAlert.value) return
  router.push({
    path: '/risk-audit',
    query: { productId: selectedAlert.value.productId },
  })
}

async function scrollToAlert(id: string) {
  alertStore.select(id)
  workTab.value = 'alerts'
  const a = alertStore.allAlerts.find((x) => x.id === id)
  if (a) selectAlert(a)
  await nextTick()
  const row = document.querySelector(`[data-alert-id="${id}"]`)
  row?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

watch([period, cityFilter, productFilter, levelFilter, workTab], persistFilters)

onMounted(() => {
  loadFilters()
  const alertId = route.query.alertId as string | undefined
  if (alertId) void scrollToAlert(alertId)
  if (route.query.drill === 'province') drillLevel.value = 'province'
})
</script>

<template>
  <div class="monitor-page">
    <PageHeader subtitle="日常盯盘 · 异动下钻 · AI 归因 · 待办与处置留痕闭环">
      <el-button @click="router.push('/dashboard')">运营总览</el-button>
      <el-button type="primary" plain @click="router.push('/risk-audit')">合规稽核</el-button>
    </PageHeader>

    <div class="step-strip card-panel">
      <span class="step"><i>1</i>看指标与告警</span>
      <span class="arrow">→</span>
      <span class="step"><i>2</i>选中异动下钻</span>
      <span class="arrow">→</span>
      <span class="step"><i>3</i>AI 归因 / 待办</span>
      <span class="arrow">→</span>
      <span class="step"><i>4</i>处置闭环留痕</span>
      <el-button link type="primary" class="rule-link" @click="router.push('/system-config?tab=threshold')">
        告警阈值配置
      </el-button>
    </div>

    <div class="layout">
      <aside class="watch-aside card-panel">
        <div class="aside-head">
          <span class="sub-title">盯盘视角</span>
          <el-tag size="small" effect="plain" type="warning">实时</el-tag>
        </div>
        <div class="filter-block">
          <span class="filter-lbl">统计周期</span>
          <el-radio-group v-model="period" size="small" class="full">
            <el-radio-button value="7d">近7天</el-radio-button>
            <el-radio-button value="30d">近30天</el-radio-button>
          </el-radio-group>
        </div>
        <div class="filter-block">
          <span class="filter-lbl">地市</span>
          <el-select v-model="cityFilter" size="small" class="full">
            <el-option v-for="c in cities" :key="c.code" :label="c.name" :value="c.code" />
          </el-select>
        </div>
        <div class="filter-block">
          <span class="filter-lbl">产品</span>
          <el-select v-model="productFilter" size="small" class="full" filterable>
            <el-option label="全部在营产品" value="all" />
            <el-option v-for="p in products" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </div>
        <div class="filter-block">
          <span class="filter-lbl">告警等级</span>
          <el-select v-model="levelFilter" size="small" class="full">
            <el-option label="全部等级" value="all" />
            <el-option label="仅高危" value="high" />
            <el-option label="中危" value="medium" />
            <el-option label="低危" value="low" />
          </el-select>
        </div>
        <el-input v-model="metricSearch" size="small" placeholder="指标 / 产品 / 告警号" clearable />

        <div class="kpi-compact">
          <div class="kc-item">
            <span class="label">营收(百万)</span>
            <span class="val">{{ kpi.revenue }}</span>
          </div>
          <div class="kc-item">
            <span class="label">转化率</span>
            <span class="val">{{ kpi.convRate }}%</span>
          </div>
          <div class="kc-item">
            <span class="label">用户规模</span>
            <span class="val">{{ (kpi.userScale / 10000).toFixed(0) }}万</span>
          </div>
          <div class="kc-item warn">
            <span class="label">待处理告警</span>
            <span class="val">{{ kpi.pending }}<small v-if="kpi.highPending"> / 高危 {{ kpi.highPending }}</small></span>
          </div>
        </div>

        <div class="threshold-compact">
          <div class="sub-title sm">生效阈值摘要</div>
          <ul>
            <li v-for="t in enabledThresholds.slice(0, 5)" :key="t.id">
              <el-tag
                :type="t.level === 'high' ? 'danger' : t.level === 'medium' ? 'warning' : 'info'"
                size="small"
              >
                {{ t.metricCode }}
              </el-tag>
              {{ t.metricName }} {{ t.operator }} {{ t.threshold }}
            </li>
          </ul>
          <p v-if="!enabledThresholds.length" class="muted">暂无阈值，请至规则配置维护</p>
        </div>
      </aside>

      <main class="work-main">
        <div class="card-panel chart-panel">
          <div class="sub-title">核心指标趋势（统一口径）</div>
          <VChart :option="trendOption" autoresize style="height: 220px" />
        </div>

        <div class="card-panel toolbar">
          <el-radio-group v-model="workTab" size="small">
            <el-radio-button value="alerts">异动告警</el-radio-button>
            <el-radio-button value="metrics">指标下钻</el-radio-button>
            <el-radio-button value="trace">处置留痕</el-radio-button>
          </el-radio-group>
          <span class="toolbar-hint">共 {{ filteredAlerts.length }} 条待处理异动</span>
        </div>

        <div class="mid-grid">
          <div class="card-panel chart-side">
            <template v-if="workTab === 'alerts'">
              <div class="sub-title sm">告警等级结构</div>
              <VChart :option="levelPieOption" autoresize style="height: 160px" />
              <div class="sub-title sm mt">地市告警分布</div>
              <VChart :option="cityBarOption" autoresize style="height: 160px" />
            </template>
            <template v-else-if="workTab === 'metrics'">
              <div class="sub-title">维度下钻</div>
              <el-breadcrumb separator="/" class="drill-crumb">
                <el-breadcrumb-item v-for="s in drillStack" :key="s.level + s.code" @click="onBreadcrumb(s.level)">
                  <a href="javascript:;">{{ s.name }}</a>
                </el-breadcrumb-item>
              </el-breadcrumb>
              <VChart :option="drillOption" autoresize style="height: 240px; margin-top: 8px" />
              <el-button size="small" :disabled="drillLevel === 'segment'" @click="drillDeeper">
                下一层下钻
              </el-button>
              <p v-if="!selectedAlert" class="muted sm-hint">在「异动告警」中选择一条记录后，下钻将锚定该地市</p>
            </template>
            <template v-else>
              <div class="sub-title sm">闭环统计</div>
              <p class="trace-stat">
                累计处置 <strong>{{ alertStore.disposeRecords.length }}</strong> 条
              </p>
              <p class="muted sm-hint">处置后告警从待办清单移除，记录可审计追溯</p>
            </template>
          </div>

          <div class="card-panel list-panel">
            <template v-if="workTab === 'alerts'">
              <div class="sub-title">异动告警清单</div>
              <el-table
                :data="filteredAlerts"
                size="small"
                highlight-current-row
                max-height="380"
                :row-key="(row: AlertItem) => row.id"
                :row-class-name="({ row }: { row: AlertItem }) => (row.id === alertStore.selectedId ? 'is-selected' : '')"
                @row-click="selectAlert"
              >
                <el-table-column label="等级" width="72">
                  <template #default="{ row }">
                    <span :data-alert-id="row.id"><AlertLevelTag :level="row.level" /></span>
                  </template>
                </el-table-column>
                <el-table-column prop="metricName" label="指标" min-width="110" show-overflow-tooltip />
                <el-table-column label="幅度" width="76" align="right">
                  <template #default="{ row }">{{ formatPercent(row.changeRate) }}</template>
                </el-table-column>
                <el-table-column prop="productName" label="产品" min-width="120" show-overflow-tooltip />
                <el-table-column prop="cityName" label="地市" width="72" />
                <el-table-column label="发生时间" width="132">
                  <template #default="{ row }">{{ formatDateTime(row.occurredAt) }}</template>
                </el-table-column>
              </el-table>
            </template>

            <template v-else-if="workTab === 'metrics'">
              <div class="sub-title">选中异动摘要</div>
              <div v-if="selectedAlert" class="alert-summary">
                <p>
                  <AlertLevelTag :level="selectedAlert.level" />
                  {{ selectedAlert.metricName }} · {{ selectedAlert.productName }}
                </p>
                <p>{{ selectedAlert.cityName }} · {{ formatPercent(selectedAlert.changeRate) }}</p>
                <p class="muted">{{ formatDateTime(selectedAlert.occurredAt) }}</p>
              </div>
              <el-empty v-else description="请先在「异动告警」页签选择记录" :image-size="64" />
            </template>

            <template v-else>
              <div class="sub-title">处置留痕（生产审计）</div>
              <el-table :data="alertStore.disposeRecords" size="small" max-height="380">
                <el-table-column prop="productName" label="产品" min-width="110" show-overflow-tooltip />
                <el-table-column prop="metricName" label="指标" width="100" show-overflow-tooltip />
                <el-table-column prop="cityName" label="地市" width="64" />
                <el-table-column label="处置" width="88">
                  <template #default="{ row }">{{ DISPOSE_LABEL[row.disposeType] }}</template>
                </el-table-column>
                <el-table-column prop="operator" label="经办" width="72" />
                <el-table-column label="时间" width="132">
                  <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
                </el-table-column>
                <el-table-column prop="comment" label="说明" show-overflow-tooltip />
              </el-table>
            </template>
          </div>
        </div>
      </main>

      <aside class="action-aside card-panel">
        <div class="sub-title">归因与闭环</div>
        <p v-if="selectedAlert" class="sel-hint">
          当前：<strong>{{ selectedAlert.metricName }}</strong>
          <br />
          <span class="muted">{{ selectedAlert.productName }} · {{ selectedAlert.cityName }}</span>
        </p>
        <p v-else class="sel-hint muted">在清单中选择一条异动告警</p>

        <div class="btn-row">
          <el-button type="primary" size="small" :loading="aiLoading" @click="runAiDiagnosis">AI 智能归因</el-button>
          <el-button size="small" @click="addTodo">加入待办</el-button>
        </div>
        <el-button
          v-if="selectedAlert?.productId === 'PROD_015'"
          size="small"
          type="warning"
          plain
          class="full mt"
          @click="goAuditForAlert"
        >
          跳转合规稽核（0元专项）
        </el-button>
        <el-button
          size="small"
          link
          type="primary"
          @click="router.push(`/ontology?keyword=${selectedAlert?.productId ?? 'PROD_001'}`)"
        >
          领域知识库检索
        </el-button>

        <div class="ai-box">{{ aiText || '选择告警后点击「AI 智能归因」' }}</div>

        <el-form label-position="top" class="dispose-form">
          <el-form-item label="闭环处置类型">
            <el-radio-group v-model="disposeType" size="small">
              <el-radio value="optimize">运营优化</el-radio>
              <el-radio value="limit">限投渠道</el-radio>
              <el-radio value="follow">持续观察</el-radio>
              <el-radio value="false_alarm">误报关闭</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="处置说明（留痕）">
            <el-input
              v-model="disposeComment"
              type="textarea"
              :rows="4"
              placeholder="说明根因研判、动作范围、计划完成时间"
            />
          </el-form-item>
          <el-button type="primary" class="full" @click="submitDispose">提交闭环并留痕</el-button>
        </el-form>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
.step-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #595959;

  .step i {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-right: 6px;
    border-radius: 50%;
    background: #fff7e6;
    color: #d46b08;
    font-style: normal;
    font-size: 12px;
  }

  .arrow {
    color: #bfbfbf;
  }

  .rule-link {
    margin-left: auto;
  }
}

.layout {
  display: grid;
  grid-template-columns: 260px 1fr 300px;
  gap: 16px;
  align-items: start;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;

  &.sm {
    font-size: 13px;
    margin-top: 4px;
  }
}

.aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.filter-block {
  margin-bottom: 10px;

  .filter-lbl {
    display: block;
    font-size: 12px;
    color: #8c8c8c;
    margin-bottom: 4px;
  }
}

.full {
  width: 100%;
}

.mt {
  margin-top: 10px;
}

.kpi-compact {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 16px 0 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;

  .kc-item .label {
    display: block;
    font-size: 11px;
    color: #8c8c8c;
  }

  .kc-item .val {
    font-size: 16px;
    font-weight: 600;

    small {
      font-size: 11px;
      font-weight: 400;
      color: #fa8c16;
    }
  }

  .kc-item.warn .val {
    color: #fa8c16;
  }
}

.threshold-compact ul {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 11px;
  line-height: 1.75;
  color: #595959;
}

.muted {
  color: #8c8c8c;
  font-size: 12px;
}

.sm-hint {
  margin-top: 8px;
  line-height: 1.5;
}

.chart-panel {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;

  .toolbar-hint {
    margin-left: auto;
    font-size: 12px;
    color: #8c8c8c;
  }
}

.mid-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 16px;
}

.drill-crumb {
  margin-bottom: 4px;
}

.alert-summary {
  font-size: 13px;
  line-height: 1.6;
}

.trace-stat {
  font-size: 14px;
  margin: 8px 0;
}

.sel-hint {
  font-size: 13px;
  line-height: 1.5;
  margin: 0 0 12px;
}

.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.ai-box {
  margin: 12px 0;
  padding: 10px;
  background: #fafafa;
  border-radius: 6px;
  white-space: pre-wrap;
  font-size: 12px;
  line-height: 1.55;
  min-height: 100px;
  max-height: 200px;
  overflow-y: auto;
}

.dispose-form {
  margin-top: 8px;
}

:deep(.el-table .is-selected) {
  background: #fff7e6 !important;
}

:deep(.el-table__row) {
  cursor: pointer;
}

@media (max-width: 1280px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .mid-grid {
    grid-template-columns: 1fr;
  }
}
</style>