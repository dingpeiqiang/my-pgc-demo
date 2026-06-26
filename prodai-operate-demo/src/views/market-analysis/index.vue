<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, HeatmapChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { ElMessage } from 'element-plus'
import cities from '@/mock/org/cities.json'
import d30 from '@/mock/market/datasets/30d_all_flow.json'
import d7 from '@/mock/market/datasets/7d_all_flow.json'
import alignmentLog from '@/mock/market/alignmentLog.json'
import reportTemplates from '@/mock/market/reports/templates.json'
import judgmentHistory from '@/mock/market/judgment-history.json'
import lineageRev from '@/mock/market/lineage/REVENUE_RATE.json'
import { useConfigStore } from '@/stores/config'
import { useOntologyStore } from '@/stores/ontology'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'
import SimulatedProgressDialog from '@/components/SimulatedProgressDialog.vue'
import PageHeader from '@/components/PageHeader.vue'
import OperationContextBar from '@/components/OperationContextBar.vue'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

use([CanvasRenderer, BarChart, PieChart, HeatmapChart, GridComponent, TooltipComponent, VisualMapComponent])

const PRODUCT_LABEL: Record<string, string> = {
  all: '全部类型',
  '5g': '5G套餐',
  bb: '宽带融合',
  rights: '权益增值',
}

const PERIOD_LABEL: Record<string, string> = {
  '7d': '近7天',
  '30d': '近30天',
  '90d': '近90天',
  '12m': '近12月',
}

const route = useRoute()
const router = useRouter()
const configStore = useConfigStore()
const ontologyStore = useOntologyStore()
const { loading: syncLoading, run: runSync } = useSimulatedLoading()
const { loading: reportLoading, run: runReport } = useSimulatedLoading()

const step = ref(1)
const period = ref('30d')
const city = ref('all')
const productType = ref('all')
const caliberId = ref(configStore.enabledCaliber?.id ?? 'CAL-001')
const sources = ref({ internal: true, competitor: true, policy: true })
const nlInput = ref('')
const reportHtml = ref('')
const dataSynced = ref(false)
const lastSyncAt = ref<string | null>(null)
const alignVisible = ref(false)
const alignResultVisible = ref(false)
const lineageVisible = ref(false)
const historyDetailVisible = ref(false)
const historyDetail = ref<(typeof judgmentHistory)[0] | null>(null)
const carryInitiationVisible = ref(false)

const cityName = computed(() => cities.find((c) => c.code === city.value)?.name ?? '全省')
const caliberLabel = computed(() => {
  const c = configStore.calibers.find((x) => x.id === caliberId.value)
  return c ? `${c.name} ${c.version}` : '—'
})

const scopeComplete = computed(
  () => !!period.value && !!city.value && !!productType.value && !!caliberId.value,
)

const dataset = computed(() => {
  if (period.value === '7d') return d7
  return d30
})

const kpiCards = computed(() => {
  const bar = dataset.value.competitorBar
  const maxShare = Math.max(...bar.values)
  const leader = bar.categories[bar.values.indexOf(maxShare)]
  const heat = dataset.value.penetrationHeat
  const minPen = Math.min(...heat.values)
  const weakCity = heat.cities[heat.values.indexOf(minPen)]
  const topPref = [...dataset.value.preferencePie].sort((a, b) => b.value - a.value)[0]
  return [
    { label: '本品份额领先', value: `${bar.values[0]}%`, hint: `对标：${bar.categories.join(' / ')}` },
    { label: '区域渗透低点', value: `${minPen}%`, hint: `${weakCity}，建议渠道下沉` },
    { label: '结构偏好', value: topPref?.name ?? '—', hint: `占比约 ${topPref?.value ?? 0}%` },
    { label: '领先运营商', value: leader, hint: `份额 ${maxShare}%` },
  ]
})

const barOption = computed(() => ({
  color: ['#0066CC'],
  tooltip: { trigger: 'axis' },
  grid: { left: 40, right: 16, top: 24, bottom: 32 },
  xAxis: { type: 'category', data: dataset.value.competitorBar.categories },
  yAxis: { type: 'value', name: '份额%' },
  series: [{ type: 'bar', data: dataset.value.competitorBar.values, name: '市场份额' }],
}))

const pieOption = computed(() => ({
  color: ['#0066CC', '#52C41A', '#FA8C16', '#722ED1'],
  tooltip: { trigger: 'item' },
  series: [
    {
      type: 'pie',
      radius: ['40%', '68%'],
      data: dataset.value.preferencePie,
    },
  ],
}))

const heatOption = computed(() => {
  const citiesList = dataset.value.penetrationHeat.cities
  const vals = dataset.value.penetrationHeat.values
  const data: [number, number, number][] = citiesList.map((_, i) => [i, 0, vals[i]])
  return {
    tooltip: { position: 'top' },
    grid: { height: 80, top: 40 },
    xAxis: { type: 'category', data: citiesList, splitArea: { show: true } },
    yAxis: { type: 'category', data: ['渗透率'], splitArea: { show: true } },
    visualMap: { min: 60, max: 90, calculable: true, orient: 'horizontal', left: 'center', bottom: 0 },
    series: [{ type: 'heatmap', data, label: { show: true } }],
  }
})

function persistDraft() {
  setStorage(STORAGE_KEYS.marketDraft, {
    step: step.value,
    period: period.value,
    city: city.value,
    productType: productType.value,
    caliberId: caliberId.value,
    sources: sources.value,
    nlInput: nlInput.value,
    reportHtml: reportHtml.value,
    dataSynced: dataSynced.value,
    lastSyncAt: lastSyncAt.value,
  })
  setStorage(STORAGE_KEYS.filters('market'), {
    period: period.value,
    city: city.value,
    productType: productType.value,
    caliberId: caliberId.value,
    sources: sources.value,
  })
}

function loadDraft() {
  const f = getStorage(STORAGE_KEYS.filters('market'), null as Record<string, unknown> | null)
  if (f) {
    if (f.period) period.value = f.period as string
    if (f.city) city.value = f.city as string
    if (f.productType) productType.value = f.productType as string
    if (f.caliberId) caliberId.value = f.caliberId as string
    if (f.sources) sources.value = f.sources as typeof sources.value
  }
  const d = getStorage<{
    step?: number
    nlInput?: string
    reportHtml?: string
    dataSynced?: boolean
    lastSyncAt?: string | null
  } | null>(STORAGE_KEYS.marketDraft, null)
  if (d) {
    step.value = d.step ?? 1
    nlInput.value = d.nlInput ?? ''
    reportHtml.value = d.reportHtml ?? ''
    dataSynced.value = d.dataSynced ?? false
    lastSyncAt.value = d.lastSyncAt ?? null
  }
}

async function confirmScopeAndSync() {
  if (!scopeComplete.value) {
    ElMessage.warning('请完整选择统计周期、地市、产品类型与数据口径')
    return
  }
  if (!sources.value.internal && !sources.value.competitor && !sources.value.policy) {
    ElMessage.warning('请至少勾选一类数据源')
    return
  }
  alignVisible.value = true
}

async function onAlignDone() {
  alignResultVisible.value = true
  await runSync(800)
  dataSynced.value = true
  lastSyncAt.value = new Date().toISOString()
  step.value = Math.max(step.value, 3)
  persistDraft()
  ontologyStore.appendLog({
    module: '市场研判',
    action: '完成口径对齐并拉取研判数据集',
    entityId: caliberId.value,
  })
}

function goInsight() {
  if (!dataSynced.value) {
    ElMessage.warning('请先完成拉数与口径对齐')
    return
  }
  step.value = Math.max(step.value, 3)
}

async function generateReport() {
  if (!dataSynced.value) {
    ElMessage.warning('请先完成数据同步')
    return
  }
  await runReport(3000)
  const scope = `**研判范围**：${PERIOD_LABEL[period.value] ?? period.value} · ${cityName.value} · ${PRODUCT_LABEL[productType.value] ?? productType.value} · ${caliberLabel.value}`
  const sourcesOn = [
    sources.value.internal && '内部运营',
    sources.value.competitor && '外部竞品',
    sources.value.policy && '行业政策',
  ]
    .filter(Boolean)
    .join('、')
  reportHtml.value = `${reportTemplates.MARKET_REPORT_STD}\n\n---\n${scope}\n**数据源**：${sourcesOn}\n**生成时间**：${new Date().toLocaleString('zh-CN')}`
  if (nlInput.value.trim()) {
    reportHtml.value += `\n\n### 补充诉求\n${nlInput.value.trim()}`
  }
  step.value = Math.max(step.value, 4)
  persistDraft()
  ElMessage.success('市场研判报告已生成，可编辑后用于立项')
}

function downloadReport() {
  if (!reportHtml.value) return
  const blob = new Blob([reportHtml.value], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `市场研判报告_${cityName.value}_${period.value}.txt`
  a.click()
  ElMessage.success('报告已导出')
}

function openCarryInitiation() {
  if (!reportHtml.value) {
    ElMessage.warning('请先生成研判报告')
    return
  }
  carryInitiationVisible.value = true
}

function confirmCarryInitiation() {
  carryInitiationVisible.value = false
  step.value = 5
  persistDraft()
  const productMap: Record<string, string> = {
    '5g': '5G套餐',
    bb: '宽带',
    rights: '权益',
    all: '',
  }
  router.push({
    path: '/product-initiation',
    query: {
      step: '1',
      from: 'market',
      productType: productMap[productType.value] ?? '',
      cities: city.value !== 'all' ? cityName.value : '',
    },
  })
  ElMessage.success('已携带研判结论进入新品立项')
}

function onChartClick() {
  lineageVisible.value = true
  ontologyStore.appendLog({
    module: '市场研判',
    action: '查看指标血缘 REVENUE_RATE',
    entityId: 'METRIC_REV',
  })
}

function goStep(s: number) {
  if (s === 3 && !dataSynced.value) return
  if (s === 4 && !reportHtml.value) return
  if (s <= step.value) step.value = s
}

function openHistory(row: (typeof judgmentHistory)[0]) {
  historyDetail.value = row
  historyDetailVisible.value = true
}

function formatSyncTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

watch([period, city, productType, caliberId, sources, nlInput, reportHtml], persistDraft, { deep: true })

onMounted(() => {
  loadDraft()
  if (route.query.period) period.value = String(route.query.period)
  if (route.query.city) city.value = String(route.query.city)
  if (route.query.step) step.value = Number(route.query.step) || step.value
  caliberId.value = configStore.enabledCaliber?.id ?? caliberId.value
})
</script>

<template>
  <div class="market-page">
    <PageHeader>
      <el-button type="primary" :disabled="!reportHtml" @click="openCarryInitiation">用于新品立项</el-button>
    </PageHeader>

    <OperationContextBar :show-value="true" />

    <el-steps :active="step - 1" align-center class="flow-steps" finish-status="success">
      <el-step title="划定研判范围" @click="goStep(1)" />
      <el-step title="拉数与口径" @click="goStep(2)" />
      <el-step title="市场洞察" @click="goStep(3)" />
      <el-step title="研判报告" @click="goStep(4)" />
      <el-step title="用于立项" @click="goStep(5)" />
    </el-steps>

    <!-- Step 1: 范围 -->
    <div v-show="step === 1" class="step-panel">
      <div class="grid-2">
        <div class="card-panel">
          <div class="sub-title">研判范围（生产必填）</div>
          <el-form label-width="100px">
            <el-form-item label="统计周期" required>
              <el-select v-model="period" style="width: 100%">
                <el-option label="近7天" value="7d" />
                <el-option label="近30天" value="30d" />
                <el-option label="近90天" value="90d" />
                <el-option label="近12月" value="12m" />
              </el-select>
            </el-form-item>
            <el-form-item label="地市范围" required>
              <el-select v-model="city" style="width: 100%">
                <el-option v-for="c in cities" :key="c.code" :label="c.name" :value="c.code" />
              </el-select>
            </el-form-item>
            <el-form-item label="产品类型" required>
              <el-select v-model="productType" style="width: 100%">
                <el-option label="全部类型" value="all" />
                <el-option label="5G套餐" value="5g" />
                <el-option label="宽带融合" value="bb" />
                <el-option label="权益增值" value="rights" />
              </el-select>
            </el-form-item>
            <el-form-item label="统一口径" required>
              <el-select v-model="caliberId" style="width: 100%">
                <el-option
                  v-for="c in configStore.calibers"
                  :key="c.id"
                  :label="`${c.name} ${c.version}`"
                  :value="c.id"
                />
              </el-select>
              <el-button type="primary" link class="link-mt" @click="router.push('/system-config?tab=caliber')">
                口径管理
              </el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="card-panel">
          <div class="sub-title">数据源勾选</div>
          <p class="muted">按汇报/立项场景选择参与分析的数据域，下一步将做口径标准化对齐。</p>
          <el-checkbox v-model="sources.internal">内部运营数据</el-checkbox>
          <el-checkbox v-model="sources.competitor">外部竞品数据</el-checkbox>
          <el-checkbox v-model="sources.policy">行业政策数据</el-checkbox>
          <el-button type="primary" class="full-btn" @click="step = 2">下一步：拉数与口径</el-button>
        </div>
      </div>
    </div>

    <!-- Step 2: 拉数 -->
    <div v-show="step === 2" class="step-panel">
      <div class="grid-2">
        <div class="card-panel">
          <div class="sub-title">当前研判任务摘要</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="周期">{{ PERIOD_LABEL[period] }}</el-descriptions-item>
            <el-descriptions-item label="地市">{{ cityName }}</el-descriptions-item>
            <el-descriptions-item label="产品">{{ PRODUCT_LABEL[productType] }}</el-descriptions-item>
            <el-descriptions-item label="口径">{{ caliberLabel }}</el-descriptions-item>
          </el-descriptions>
          <el-button class="full-btn" @click="step = 1">返回修改范围</el-button>
        </div>
        <div class="card-panel">
          <div class="sub-title">拉数与口径标准化</div>
          <p v-if="syncLoading" class="muted">正在应用统一口径并汇总主题数据…</p>
          <template v-else-if="dataSynced">
            <el-alert type="success" :closable="false" show-icon title="数据已就绪" />
            <p class="sync-meta">最近同步：{{ formatSyncTime(lastSyncAt) }}</p>
            <el-button type="primary" class="full-btn" @click="goInsight">进入市场洞察</el-button>
          </template>
          <template v-else>
            <p class="muted">将按省市场部统一口径拉取内部、竞品与政策标签数据，并输出对齐日志。</p>
            <el-button type="primary" :loading="syncLoading" class="full-btn" @click="confirmScopeAndSync">
              执行口径对齐并拉数
            </el-button>
          </template>
        </div>
      </div>
    </div>

    <!-- Step 3: 洞察 -->
    <div v-show="step === 3" class="step-panel">
      <div class="kpi-row">
        <div v-for="k in kpiCards" :key="k.label" class="kpi card-panel">
          <div class="kpi-label">{{ k.label }}</div>
          <div class="kpi-value">{{ k.value }}</div>
          <div class="kpi-hint">{{ k.hint }}</div>
        </div>
      </div>
      <div class="charts-grid">
        <div class="card-panel chart-card" @click="onChartClick">
          <div class="sub-title">竞品对标 <span class="tip">点击查指标血缘</span></div>
          <VChart :option="barOption" autoresize style="height: 220px" />
        </div>
        <div class="card-panel chart-card">
          <div class="sub-title">区域渗透率</div>
          <VChart :option="heatOption" autoresize style="height: 200px" />
        </div>
        <div class="card-panel chart-card">
          <div class="sub-title">用户行为偏好结构</div>
          <VChart :option="pieOption" autoresize style="height: 220px" />
        </div>
      </div>
      <div class="step-actions">
        <el-button @click="step = 2">上一步</el-button>
        <el-button type="primary" @click="step = 4">生成研判报告</el-button>
      </div>
    </div>

    <!-- Step 4: 报告 -->
    <div v-show="step === 4" class="step-panel">
      <div class="grid-report">
        <div class="card-panel">
          <div class="sub-title">AI 研判助手</div>
          <el-input
            v-model="nlInput"
            type="textarea"
            :rows="4"
            placeholder="补充汇报侧重点，如：重点看融合 ARPU、南充渠道、校园细分…"
          />
          <el-button type="primary" :loading="reportLoading" class="full-btn" @click="generateReport">
            一键生成市场研判报告
          </el-button>
          <el-button class="full-btn" :disabled="!reportHtml" @click="downloadReport">导出报告</el-button>
        </div>
        <div class="card-panel report-box">
          <div class="sub-title">报告正文（可编辑）</div>
          <el-input v-model="reportHtml" type="textarea" :rows="18" placeholder="生成后在此修订，将作为立项附件依据" />
          <div class="step-actions">
            <el-button @click="step = 3">返回洞察</el-button>
            <el-button type="success" :disabled="!reportHtml" @click="openCarryInitiation">确认并用于立项</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 5: 立项衔接 -->
    <div v-show="step === 5" class="step-panel">
      <div class="card-panel carry-panel">
        <el-result icon="success" title="研判材料已齐备">
          <template #sub-title>
            可将报告结论与范围（{{ PERIOD_LABEL[period] }} · {{ cityName }} ·
            {{ PRODUCT_LABEL[productType] }}）带入新品立项，自动预填产品类型与地市。
          </template>
          <template #extra>
            <el-button type="primary" @click="confirmCarryInitiation">进入新品立项</el-button>
            <el-button @click="step = 4">继续修订报告</el-button>
          </template>
        </el-result>
      </div>
    </div>

    <div class="card-panel history">
      <div class="sub-title">历史研判记录（生产留痕）</div>
      <el-table :data="judgmentHistory" size="small" @row-click="openHistory">
        <el-table-column prop="id" label="编号" width="120" />
        <el-table-column prop="title" label="研判主题" min-width="200" />
        <el-table-column prop="period" label="周期" width="90" />
        <el-table-column prop="productType" label="产品" width="100" />
        <el-table-column prop="createdAt" label="日期" width="110" />
        <el-table-column prop="status" label="状态" width="100" />
      </el-table>
    </div>

    <SimulatedProgressDialog
      v-model:visible="alignVisible"
      title="数据口径标准化对齐"
      :duration-ms="2800"
      @done="onAlignDone"
    />

    <el-dialog v-model="alignResultVisible" title="口径对齐结果" width="520px" append-to-body>
      <el-table :data="alignmentLog" size="small">
        <el-table-column prop="step" label="步骤" />
        <el-table-column prop="status" label="状态" width="80" />
        <el-table-column prop="rows" label="记录数" width="100" />
      </el-table>
    </el-dialog>

    <el-drawer v-model="lineageVisible" title="指标血缘" size="400px" append-to-body>
      <p><strong>指标：</strong>{{ lineageRev.metricName }}（{{ lineageRev.metricCode }}）</p>
      <p><strong>数据源：</strong>{{ lineageRev.source }}</p>
      <p><strong>口径：</strong>{{ lineageRev.caliber }}</p>
      <p><strong>所属系统：</strong>{{ lineageRev.systems.join('、') }}</p>
      <p><strong>本体实体：</strong>{{ lineageRev.ontologyEntities.join('、') }}</p>
    </el-drawer>

    <el-dialog v-model="historyDetailVisible" :title="historyDetail?.title" width="480px" append-to-body>
      <template v-if="historyDetail">
        <p><strong>编号：</strong>{{ historyDetail.id }}</p>
        <p><strong>口径：</strong>{{ historyDetail.caliber }}</p>
        <p><strong>结论：</strong>{{ historyDetail.conclusion }}</p>
        <p><strong>状态：</strong>{{ historyDetail.status }}</p>
      </template>
    </el-dialog>

    <el-dialog v-model="carryInitiationVisible" title="用于新品立项" width="440px" append-to-body>
      <p>将把当前研判范围与报告摘要关联至立项草稿，并在立项页预填产品类型与目标地市（如有）。</p>
      <template #footer>
        <el-button @click="carryInitiationVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCarryInitiation">确认跳转</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.flow-steps {
  margin-bottom: 20px;
  cursor: pointer;
}

.step-panel {
  margin-bottom: 16px;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.grid-report {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 12px;

  .tip {
    font-weight: 400;
    font-size: 12px;
    color: #8c8c8c;
  }
}

.muted {
  color: #8c8c8c;
  font-size: 13px;
  margin-bottom: 12px;
}

.full-btn {
  width: 100%;
  margin-top: 12px;
}

.link-mt {
  margin-top: 4px;
}

.sync-meta {
  margin: 12px 0 0;
  font-size: 13px;
  color: #595959;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.kpi {
  text-align: center;
  padding: 14px 10px !important;
}

.kpi-label {
  font-size: 12px;
  color: #8c8c8c;
}

.kpi-value {
  font-size: 22px;
  font-weight: 600;
  color: #0066cc;
  margin: 6px 0;
}

.kpi-hint {
  font-size: 12px;
  color: #595959;
}

.charts-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.step-actions {
  margin-top: 16px;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.carry-panel {
  max-width: 640px;
  margin: 0 auto;
}

.history {
  margin-top: 8px;
}

@media (max-width: 1200px) {
  .grid-2,
  .grid-report,
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>