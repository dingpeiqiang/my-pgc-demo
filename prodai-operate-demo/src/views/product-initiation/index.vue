<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import cities from '@/mock/org/cities.json'
import cases from '@/mock/initiation/cases.json'
import initiationHistory from '@/mock/initiation/initiation-history.json'
import feasibility5g from '@/mock/initiation/feasibility/5G套餐.json'
import type { InitiationForm } from '@/types'
import { useConfigStore } from '@/stores/config'
import { useOntologyStore } from '@/stores/ontology'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'
import SimulatedProgressDialog from '@/components/SimulatedProgressDialog.vue'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'
import PageHeader from '@/components/PageHeader.vue'
import OperationContextBar from '@/components/OperationContextBar.vue'

const route = useRoute()
const router = useRouter()
const configStore = useConfigStore()
const ontologyStore = useOntologyStore()
const { loading: syncLoading, run: runSync } = useSimulatedLoading()
const { loading: reportLoading, run: runReport } = useSimulatedLoading()

const step = ref(1)
const form = ref<InitiationForm>({
  productType: '',
  targetCities: [],
  feeModel: '',
  targetSegment: '',
  expectedRevenue: 0,
  channels: [],
  lifecycle: '',
})
const caliberId = ref(configStore.enabledCaliber?.id ?? 'CAL-001')
const marketRef = ref('')
const dataSynced = ref(false)
const lastSyncAt = ref<string | null>(null)
const reportText = ref('')
const syncDialogVisible = ref(false)
const caseDetailVisible = ref(false)
const caseDetail = ref<(typeof cases)[0] | null>(null)
const historyDetailVisible = ref(false)
const historyDetail = ref<(typeof initiationHistory)[0] | null>(null)
const approveVisible = ref(false)
const submittedInitId = ref('')

const cityOptions = computed(() => cities.filter((c) => c.code !== 'all'))

const caliberLabel = computed(() => {
  const c = configStore.calibers.find((x) => x.id === caliberId.value)
  return c ? `${c.name} ${c.version}` : '—'
})

const basicsComplete = computed(
  () =>
    !!form.value.productType &&
    form.value.targetCities.length > 0 &&
    !!form.value.feeModel &&
    form.value.expectedRevenue > 0 &&
    !!caliberId.value,
)

const feasibility = computed(() => {
  if (form.value.productType === '5G套餐') return feasibility5g
  return {
    similarProducts: ['同类产品A', '同类产品B'],
    capacity: 50000,
    competitorNote: '区域竞争温和',
    defaultChannels: ['营业厅', 'APP'],
    lifecycle: '成长期（12个月）',
  }
})

const riskLevel = computed<'high' | 'medium' | 'low'>(() => {
  if (form.value.feeModel.includes('0元')) return 'high'
  const cap = feasibility.value.capacity
  const ratio = cap > 0 ? form.value.expectedRevenue / cap : 0
  if (ratio < configStore.riskCapacityRatioThreshold && form.value.expectedRevenue > 0) return 'medium'
  return 'low'
})

const riskLabel = { high: '高风险', medium: '中风险', low: '低风险' } as const
const riskColor = { high: '#f5222d', medium: '#fa8c16', low: '#52c41a' } as const

const riskHints = computed(() => {
  const hints: string[] = []
  if (form.value.feeModel.includes('0元')) {
    hints.push('资费含「0元」表述，将触发专项风控规则校验（参考历史案例 CASE-04）。')
  }
  const cap = feasibility.value.capacity
  if (cap > 0 && form.value.expectedRevenue > cap * configStore.riskCapacityRatioThreshold) {
    hints.push('预期营收与区域容量比偏高，建议下调目标或缩小地市范围。')
  }
  if (riskLevel.value === 'low') hints.push('当前要素下预校验通过，可生成可研并提交审批。')
  return hints
})

const taskSummary = computed(() => ({
  productType: form.value.productType || '—',
  cities: form.value.targetCities.length ? form.value.targetCities.join('、') : '—',
  feeModel: form.value.feeModel || '—',
  revenue: form.value.expectedRevenue ? `${form.value.expectedRevenue} 万元` : '—',
  caliber: caliberLabel.value,
}))

function persistDraft() {
  setStorage(STORAGE_KEYS.initiationDraft, {
    form: form.value,
    step: step.value,
    caliberId: caliberId.value,
    marketRef: marketRef.value,
    reportText: reportText.value,
    dataSynced: dataSynced.value,
    lastSyncAt: lastSyncAt.value,
    submittedInitId: submittedInitId.value,
  })
  setStorage(STORAGE_KEYS.filters('initiation'), {
    productType: form.value.productType,
    targetCities: form.value.targetCities,
    caliberId: caliberId.value,
  })
}

function loadDraft() {
  const f = getStorage(STORAGE_KEYS.filters('initiation'), null as Record<string, unknown> | null)
  if (f) {
    if (f.productType) form.value.productType = f.productType as string
    if (Array.isArray(f.targetCities)) form.value.targetCities = f.targetCities as string[]
    if (f.caliberId) caliberId.value = f.caliberId as string
  }
  const d = getStorage<{
    form: InitiationForm
    step: number
    caliberId?: string
    marketRef?: string
    reportText?: string
    dataSynced?: boolean
    lastSyncAt?: string | null
    submittedInitId?: string
  } | null>(STORAGE_KEYS.initiationDraft, null)
  if (d?.form) {
    form.value = { ...form.value, ...d.form }
    step.value = d.step ?? 1
    caliberId.value = d.caliberId ?? caliberId.value
    marketRef.value = d.marketRef ?? ''
    reportText.value = d.reportText ?? ''
    dataSynced.value = d.dataSynced ?? false
    lastSyncAt.value = d.lastSyncAt ?? null
    submittedInitId.value = d.submittedInitId ?? ''
  }
}

function applyDecomposeDefaults() {
  form.value.channels = feasibility.value.defaultChannels
  form.value.lifecycle = feasibility.value.lifecycle
}

function validateBasics(): boolean {
  if (!form.value.productType) {
    ElMessage.warning('请选择产品类型')
    return false
  }
  if (!form.value.targetCities.length) {
    ElMessage.warning('请至少选择一个目标地市')
    return false
  }
  if (!form.value.feeModel) {
    ElMessage.warning('请填写资费模式')
    return false
  }
  if (form.value.expectedRevenue <= 0) {
    ElMessage.warning('预期营收须大于 0')
    return false
  }
  if (!caliberId.value) {
    ElMessage.warning('请选择营收统计口径')
    return false
  }
  return true
}

function goStep2() {
  if (!validateBasics()) return
  applyDecomposeDefaults()
  step.value = 2
  persistDraft()
}

async function onSyncDone() {
  await runSync(900)
  dataSynced.value = true
  lastSyncAt.value = new Date().toISOString()
  step.value = Math.max(step.value, 3)
  persistDraft()
  ontologyStore.appendLog({
    module: '新品立项',
    action: '同步可行性与容量数据',
    entityId: form.value.productType,
  })
}

function startSync() {
  if (!basicsComplete.value) {
    ElMessage.warning('请先完整填写立项要素')
    return
  }
  syncDialogVisible.value = true
}

function goRiskStep() {
  if (!dataSynced.value) {
    ElMessage.warning('请先完成可行性数据同步')
    return
  }
  step.value = 3
}

async function generateReport() {
  if (!dataSynced.value) {
    ElMessage.warning('请先完成数据同步')
    return
  }
  if (!validateBasics()) return
  await runReport(2000)
  const marketBlock = marketRef.value
    ? `\n关联市场研判：${marketRef.value}`
    : '\n关联市场研判：未关联（建议在立项前完成市场研判）'
  reportText.value = `【新品立项可研报告】
文档编号：INIT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-DRAFT
统计口径：${caliberLabel.value}${marketBlock}

一、立项概要
产品类型：${form.value.productType}
目标地市：${form.value.targetCities.join('、')}
资费模式：${form.value.feeModel}
目标客群：${form.value.targetSegment || '未填'}
预期营收：${form.value.expectedRevenue} 万元
建议渠道：${(form.value.channels ?? []).join('、') || '—'}
产品周期：${form.value.lifecycle || '—'}

二、可行性分析
历史同类产品：${feasibility.value.similarProducts.join('、')}
区域用户容量：约 ${feasibility.value.capacity.toLocaleString()} 户
竞品与区域：${feasibility.value.competitorNote}

三、风控预校验
综合评级：${riskLabel[riskLevel.value]}
${riskHints.value.map((h) => `· ${h}`).join('\n')}

四、结论与建议
${
  riskLevel.value === 'high'
    ? '不建议按当前资费方案直接上线，请调整资费结构或发起专项风控会签后再提交审批。'
    : riskLevel.value === 'medium'
      ? '有条件通过：建议在审批环节明确营收拆解与渠道投放上限，上市后纳入运营盯盘。'
      : '建议进入标准审批流程，重点关注转化与流失指标，上市后联动运营盯盘闭环。'
}

生成时间：${new Date().toLocaleString('zh-CN')}`
  step.value = Math.max(step.value, 4)
  persistDraft()
  ElMessage.success('可研报告已生成，可编辑后提交审批')
}

function downloadReport() {
  if (!reportText.value) return
  const blob = new Blob([reportText.value], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `立项可研_${form.value.productType}_${Date.now()}.txt`
  a.click()
  ElMessage.success('报告已导出')
}

function openApprove() {
  if (!reportText.value) {
    ElMessage.warning('请先生成可研报告')
    return
  }
  if (riskLevel.value === 'high') {
    ElMessage.warning('高风险立项建议先调整资费或走专项风控会签')
  }
  approveVisible.value = true
}

function confirmApprove() {
  approveVisible.value = false
  submittedInitId.value = `INIT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.floor(Math.random() * 900) + 100)}`
  step.value = 5
  persistDraft()
  ontologyStore.appendLog({
    module: '新品立项',
    action: '提交立项审批',
    entityId: submittedInitId.value,
  })
  ElMessage.success('已提交审批，可在历史立项记录中跟踪状态')
}

function goStep(s: number) {
  if (s === 2 && !basicsComplete.value) return
  if (s === 3 && !dataSynced.value) return
  if (s === 4 && !reportText.value) return
  if (s === 5 && !submittedInitId.value) return
  if (s <= step.value) step.value = s
}

function openCase(row: (typeof cases)[0]) {
  caseDetail.value = row
  caseDetailVisible.value = true
}

function openHistory(row: (typeof initiationHistory)[0]) {
  historyDetail.value = row
  historyDetailVisible.value = true
}

function formatSyncTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

function goMarket() {
  router.push('/market-analysis')
}

watch([form, caliberId, marketRef, reportText], persistDraft, { deep: true })

onMounted(() => {
  loadDraft()
  caliberId.value = configStore.enabledCaliber?.id ?? caliberId.value
  if (route.query.step) step.value = Number(route.query.step) || step.value
  if (route.query.from === 'market') {
    const pt = String(route.query.productType || '')
    if (pt) form.value.productType = pt
    const citiesQ = String(route.query.cities || '')
    if (citiesQ) form.value.targetCities = [citiesQ]
    marketRef.value = `市场研判带入 · ${pt || '产品'} · ${citiesQ || '范围见研判报告'}`
    step.value = 1
    persistDraft()
    ElMessage.success('已带入市场研判范围，请补全资费与营收后同步可行性数据')
  }
})
</script>

<template>
  <div class="init-page">
    <PageHeader>
      <el-button @click="goMarket">先做市场研判</el-button>
      <el-button type="primary" :disabled="!reportText" @click="openApprove">提交审批</el-button>
    </PageHeader>

    <OperationContextBar :show-value="true" />

    <el-steps :active="step - 1" align-center class="flow-steps" finish-status="success">
      <el-step title="填写立项要素" @click="goStep(1)" />
      <el-step title="同步可行性" @click="goStep(2)" />
      <el-step title="风控预校验" @click="goStep(3)" />
      <el-step title="可研报告" @click="goStep(4)" />
      <el-step title="提交审批" @click="goStep(5)" />
    </el-steps>

    <!-- Step 1 -->
    <div v-show="step === 1" class="step-panel">
      <div class="grid-2">
        <div class="card-panel">
          <div class="sub-title">立项要素（生产必填）</div>
          <el-form label-width="108px">
            <el-form-item label="产品类型" required>
              <el-select v-model="form.productType" placeholder="请选择" style="width: 100%">
                <el-option label="5G套餐" value="5G套餐" />
                <el-option label="宽带" value="宽带" />
                <el-option label="校园" value="校园" />
                <el-option label="权益" value="权益" />
                <el-option label="体验" value="体验" />
              </el-select>
            </el-form-item>
            <el-form-item label="目标地市" required>
              <el-select v-model="form.targetCities" multiple placeholder="可多选" style="width: 100%">
                <el-option v-for="c in cityOptions" :key="c.code" :label="c.name" :value="c.name" />
              </el-select>
            </el-form-item>
            <el-form-item label="资费模式" required>
              <el-input v-model="form.feeModel" placeholder="如：128元/月；避免未评审的「0元」表述" />
            </el-form-item>
            <el-form-item label="目标客群">
              <el-input v-model="form.targetSegment" placeholder="如：高价值存量、校园新生" />
            </el-form-item>
            <el-form-item label="预期营收" required>
              <el-input-number v-model="form.expectedRevenue" :min="0" :step="10" style="width: 100%" />
              <span class="unit">万元（按所选口径统计）</span>
            </el-form-item>
            <el-form-item label="营收口径" required>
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
          <div class="sub-title">研判依据与参考</div>
          <p class="muted">立项前建议完成市场研判；从研判页跳转将自动记录关联说明。</p>
          <el-input
            v-model="marketRef"
            type="textarea"
            :rows="3"
            placeholder="可填写研判编号或结论摘要，将写入可研报告"
          />
          <el-alert
            v-if="route.query.from === 'market'"
            class="alert-mt"
            type="info"
            :closable="false"
            show-icon
            title="已接收市场研判带入参数"
          />
          <div class="ref-cases">
            <span class="ref-label">相似历史案例</span>
            <el-tag
              v-for="c in cases.filter((x) => !form.productType || x.productType === form.productType).slice(0, 3)"
              :key="c.id"
              size="small"
              class="case-tag"
              @click="openCase(c)"
            >
              {{ c.name }}
            </el-tag>
          </div>
          <el-button type="primary" class="full-btn" @click="goStep2">下一步：同步可行性</el-button>
        </div>
      </div>
    </div>

    <!-- Step 2 -->
    <div v-show="step === 2" class="step-panel">
      <div class="grid-2">
        <div class="card-panel">
          <div class="sub-title">立项任务摘要</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="产品">{{ taskSummary.productType }}</el-descriptions-item>
            <el-descriptions-item label="地市">{{ taskSummary.cities }}</el-descriptions-item>
            <el-descriptions-item label="资费">{{ taskSummary.feeModel }}</el-descriptions-item>
            <el-descriptions-item label="预期营收">{{ taskSummary.revenue }}</el-descriptions-item>
            <el-descriptions-item label="口径">{{ taskSummary.caliber }}</el-descriptions-item>
          </el-descriptions>
          <el-button class="full-btn" @click="step = 1">返回修改要素</el-button>
        </div>
        <div class="card-panel">
          <div class="sub-title">可行性数据同步</div>
          <p v-if="syncLoading" class="muted">正在拉取容量、竞品与渠道建议…</p>
          <template v-else-if="dataSynced">
            <el-alert type="success" :closable="false" show-icon title="可行性数据已就绪" />
            <p class="sync-meta">最近同步：{{ formatSyncTime(lastSyncAt) }}</p>
            <ul class="feas-list">
              <li>同类产品：{{ feasibility.similarProducts.join('、') }}</li>
              <li>区域容量：{{ feasibility.capacity.toLocaleString() }} 户</li>
              <li>渠道建议：{{ (form.channels ?? []).join('、') }}</li>
            </ul>
            <el-button type="primary" class="full-btn" @click="goRiskStep">进入风控预校验</el-button>
          </template>
          <template v-else>
            <p class="muted">
              将按统一口径汇总目标地市容量、竞品布局及历史同类产品表现，并自动拆解渠道与生命周期建议。
            </p>
            <el-button type="primary" :loading="syncLoading" class="full-btn" @click="startSync">
              执行可行性同步
            </el-button>
          </template>
        </div>
      </div>
    </div>

    <!-- Step 3 -->
    <div v-show="step === 3" class="step-panel">
      <div class="kpi-row">
        <div class="kpi card-panel">
          <div class="kpi-label">风控预评级</div>
          <div class="kpi-value" :style="{ color: riskColor[riskLevel] }">{{ riskLabel[riskLevel] }}</div>
          <div class="kpi-hint">基于资费规则与容量营收比</div>
        </div>
        <div class="kpi card-panel">
          <div class="kpi-label">区域容量</div>
          <div class="kpi-value">{{ feasibility.capacity.toLocaleString() }}</div>
          <div class="kpi-hint">户（同步数据）</div>
        </div>
        <div class="kpi card-panel">
          <div class="kpi-label">预期营收</div>
          <div class="kpi-value">{{ form.expectedRevenue || '—' }}</div>
          <div class="kpi-hint">万元</div>
        </div>
        <div class="kpi card-panel">
          <div class="kpi-label">竞品环境</div>
          <div class="kpi-value kpi-value--sm">{{ feasibility.competitorNote }}</div>
        </div>
      </div>
      <div class="grid-2">
        <div class="card-panel">
          <div class="sub-title">规则命中说明</div>
          <div class="risk-light">
            <span class="dot" :style="{ background: riskColor[riskLevel] }" />
            <strong :style="{ color: riskColor[riskLevel] }">{{ riskLabel[riskLevel] }}</strong>
          </div>
          <ul class="hint-list">
            <li v-for="(h, i) in riskHints" :key="i">{{ h }}</li>
          </ul>
          <el-button type="primary" link @click="router.push('/system-config?tab=risk')">查看风控规则配置</el-button>
        </div>
        <div class="card-panel">
          <div class="sub-title">审批路径预览（演示）</div>
          <el-timeline>
            <el-timeline-item timestamp="提交" type="primary">产品负责人发起</el-timeline-item>
            <el-timeline-item timestamp="会签">省市场部产品主管</el-timeline-item>
            <el-timeline-item timestamp="终审">省市场部副总监</el-timeline-item>
            <el-timeline-item v-if="riskLevel === 'high'" timestamp="专项" type="danger">风控专项会签</el-timeline-item>
          </el-timeline>
          <div class="step-actions">
            <el-button @click="step = 2">上一步</el-button>
            <el-button type="primary" @click="step = 4">生成可研报告</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 4 -->
    <div v-show="step === 4" class="step-panel">
      <div class="grid-report">
        <div class="card-panel">
          <div class="sub-title">报告生成</div>
          <p class="muted">报告将固化口径、研判关联、可行性结论与风控结论，作为审批附件。</p>
          <el-button type="primary" :loading="reportLoading" class="full-btn" @click="generateReport">
            一键生成立项可研
          </el-button>
          <el-button class="full-btn" :disabled="!reportText" @click="downloadReport">导出报告</el-button>
          <el-button type="success" class="full-btn" :disabled="!reportText" @click="openApprove">提交审批</el-button>
        </div>
        <div class="card-panel report-box">
          <div class="sub-title">可研正文（可编辑）</div>
          <el-input v-model="reportText" type="textarea" :rows="20" placeholder="生成后在此修订" />
          <div class="step-actions">
            <el-button @click="step = 3">返回风控校验</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 5 -->
    <div v-show="step === 5" class="step-panel">
      <div class="card-panel carry-panel">
        <el-result icon="success" title="立项已提交审批">
          <template #sub-title>
            立项单号：{{ submittedInitId || '—' }}。审批通过后可在运营盯盘配置监控，合规稽核将按规则持续扫描。
          </template>
          <template #extra>
            <el-button type="primary" @click="router.push('/operation-monitor')">前往运营盯盘</el-button>
            <el-button @click="step = 4">查看可研报告</el-button>
          </template>
        </el-result>
      </div>
    </div>

    <div class="card-panel history">
      <div class="sub-title">历史立项记录（生产留痕）</div>
      <el-table :data="initiationHistory" size="small" @row-click="openHistory">
        <el-table-column prop="id" label="单号" width="130" />
        <el-table-column prop="title" label="立项主题" min-width="180" />
        <el-table-column prop="productType" label="类型" width="90" />
        <el-table-column prop="revenue" label="营收(万)" width="90" />
        <el-table-column prop="riskLevel" label="风险" width="70" />
        <el-table-column prop="status" label="状态" width="90" />
        <el-table-column prop="submittedAt" label="提交日" width="110" />
      </el-table>
    </div>

    <div class="card-panel cases">
      <div class="sub-title">历史立项案例库</div>
      <el-table :data="cases" size="small" @row-click="openCase">
        <el-table-column prop="name" label="项目名称" />
        <el-table-column prop="productType" label="类型" width="100" />
        <el-table-column prop="revenue" label="预期营收(万)" width="120" />
        <el-table-column prop="result" label="结果" width="120" />
      </el-table>
    </div>

    <SimulatedProgressDialog
      v-model:visible="syncDialogVisible"
      title="可行性数据同步"
      :duration-ms="2400"
      @done="onSyncDone"
    />

    <el-dialog v-model="approveVisible" title="确认提交审批" width="440px" append-to-body>
      <p>将提交当前可研报告至审批流：</p>
      <ul class="approve-list">
        <li>张经理 — 省市场部产品主管</li>
        <li>李总监 — 省市场部副总监</li>
        <li v-if="riskLevel === 'high'">风控岗 — 专项会签（高风险）</li>
      </ul>
      <el-alert v-if="riskLevel === 'high'" type="warning" :closable="false" show-icon title="当前为高风险评级，建议确认资费调整后再提交" />
      <template #footer>
        <el-button @click="approveVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmApprove">确认提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="caseDetailVisible" :title="caseDetail?.name" width="480px" append-to-body>
      <template v-if="caseDetail">
        <p>{{ caseDetail.summary }}</p>
        <p><strong>成果：</strong>{{ caseDetail.result }}</p>
      </template>
    </el-dialog>

    <el-dialog v-model="historyDetailVisible" :title="historyDetail?.title" width="480px" append-to-body>
      <template v-if="historyDetail">
        <p><strong>单号：</strong>{{ historyDetail.id }}</p>
        <p><strong>地市：</strong>{{ historyDetail.cities }}</p>
        <p><strong>风险：</strong>{{ historyDetail.riskLevel }}</p>
        <p><strong>状态：</strong>{{ historyDetail.status }}</p>
        <p><strong>审批人：</strong>{{ historyDetail.approver }}</p>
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
  grid-template-columns: 300px 1fr;
  gap: 16px;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 12px;
}

.unit {
  margin-left: 8px;
  color: #8c8c8c;
  font-size: 12px;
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

.alert-mt {
  margin: 12px 0;
}

.ref-cases {
  margin-top: 16px;
}

.ref-label {
  display: block;
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 8px;
}

.case-tag {
  margin: 0 6px 6px 0;
  cursor: pointer;
}

.sync-meta {
  margin: 12px 0;
  font-size: 13px;
  color: #595959;
}

.feas-list {
  margin: 0 0 12px;
  padding-left: 18px;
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

  &--sm {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
  }
}

.kpi-hint {
  font-size: 12px;
  color: #595959;
}

.risk-light {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.hint-list {
  margin: 0 0 12px;
  padding-left: 18px;
  font-size: 13px;
  color: #595959;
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

.history,
.cases {
  margin-top: 8px;
}

.approve-list {
  margin: 8px 0 16px;
  padding-left: 20px;
}

@media (max-width: 1200px) {
  .grid-2,
  .grid-report,
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>