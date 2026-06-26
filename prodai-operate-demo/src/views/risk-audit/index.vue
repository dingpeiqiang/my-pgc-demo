<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { ElMessage } from 'element-plus'
import cities from '@/mock/org/cities.json'
import inefficientTop from '@/mock/audit/inefficient-top.json'
import PageHeader from '@/components/PageHeader.vue'
import { useAuditStore } from '@/stores/audit'
import { useConfigStore } from '@/stores/config'
import { useTodoStore } from '@/stores/todo'
import { useUserStore } from '@/stores/user'
import { useOntologyStore } from '@/stores/ontology'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'
import { formatDateTime } from '@/utils/format'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'
import type { AuditInefficientProduct, AuditSpecialType, AuditViolation } from '@/types'

use([CanvasRenderer, PieChart, BarChart, GridComponent, TooltipComponent])

type WorkTab = 'violations' | 'inefficient' | 'trace'
type SelectedRow =
  | { kind: 'violation'; row: AuditViolation }
  | { kind: 'inefficient'; row: AuditInefficientProduct }

const route = useRoute()
const router = useRouter()
const auditStore = useAuditStore()
const configStore = useConfigStore()
const todoStore = useTodoStore()
const userStore = useUserStore()
const ontologyStore = useOntologyStore()
const { progress, loading: scanning, run: runScan } = useSimulatedLoading()
const { loading: aiLoading, run: runAi } = useSimulatedLoading()

const workTab = ref<WorkTab>('violations')
const cityFilter = ref('all')
const statusFilter = ref<'all' | AuditViolation['status']>('pending')
const ruleFilter = ref('all')
const selected = ref<SelectedRow | null>(null)
const disposeType = ref<'optimize' | 'limit' | 'offline' | 'exempt'>('optimize')
const disposeComment = ref('')
const aiText = ref('')
const newTaskType = ref<AuditSpecialType>('zero_fee')
const newTaskCity = ref('全省')
const scanDrawer = ref(false)

const STATUS_LABEL: Record<AuditViolation['status'], string> = {
  pending: '待处置',
  optimized: '已优化',
  limited: '已限投',
  offline: '已下线',
  exempt: '已豁免',
}

const SEVERITY_LABEL: Record<AuditViolation['severity'], string> = {
  high: '高',
  medium: '中',
  low: '低',
}

const TASK_STATUS: Record<string, string> = {
  draft: '待扫描',
  scanning: '扫描中',
  completed: '待处置',
  disposing: '处置中',
  disposed: '已闭环',
}

const activeTask = computed(() => auditStore.activeTask)

const passRate = computed(() => activeTask.value?.resultSummary?.passRate ?? 92.5)

const kpi = computed(() => {
  const s = activeTask.value?.resultSummary
  const pending = auditStore.pendingViolationCount(auditStore.activeTaskId)
  return {
    passRate: s?.passRate ?? passRate.value,
    violationCount: s?.violationCount ?? auditStore.violations.filter((v) => v.status === 'pending').length,
    scannedProducts: s?.scannedProducts ?? 126,
    pendingDispose: s?.pendingDispose ?? pending,
  }
})

const ringOption = computed(() => ({
  color: ['#52C41A', '#F0F0F0'],
  tooltip: { trigger: 'item' },
  series: [
    {
      type: 'pie',
      radius: ['58%', '78%'],
      avoidLabelOverlap: true,
      label: { show: true, formatter: '{b}\n{d}%' },
      data: [
        { name: '合规通过', value: passRate.value },
        { name: '未通过', value: Number((100 - passRate.value).toFixed(1)) },
      ],
    },
  ],
}))

const ruleBarOption = computed(() => {
  const list = filteredViolations.value
  const map = new Map<string, number>()
  list.forEach((v) => map.set(v.ruleCode, (map.get(v.ruleCode) ?? 0) + 1))
  const codes = [...map.keys()].slice(0, 6)
  return {
    color: ['#0066CC'],
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 12, top: 24, bottom: 28 },
    xAxis: { type: 'category', data: codes, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', data: codes.map((c) => map.get(c) ?? 0), barMaxWidth: 28 }],
  }
})

const ruleOptions = computed(() => {
  const set = new Set(auditStore.violations.map((v) => v.ruleCode))
  return [...set]
})

const baseViolations = computed(() => {
  const tid = auditStore.activeTaskId
  if (!tid) return auditStore.violations
  return auditStore.violations.filter((v) => v.taskId === tid)
})

const filteredViolations = computed(() => {
  let list = baseViolations.value
  if (cityFilter.value !== 'all') {
    const name = cities.find((c) => c.code === cityFilter.value)?.name
    if (name) list = list.filter((v) => v.city === name || v.cityCode === cityFilter.value)
  }
  if (statusFilter.value !== 'all') list = list.filter((v) => v.status === statusFilter.value)
  if (ruleFilter.value !== 'all') list = list.filter((v) => v.ruleCode === ruleFilter.value)
  return list
})

const traceForTask = computed(() => {
  const tid = auditStore.activeTaskId
  if (!tid) return auditStore.disposeRecords.slice(0, 20)
  return auditStore.disposeRecords.filter((r) => r.taskId === tid)
})

const selectedViolation = computed(() =>
  selected.value?.kind === 'violation' ? selected.value.row : null,
)

const selectedInefficient = computed(() =>
  selected.value?.kind === 'inefficient' ? selected.value.row : null,
)

const selectedProductId = computed(
  () => selectedViolation.value?.productId ?? selectedInefficient.value?.productId ?? null,
)

const selectedProductName = computed(
  () =>
    selectedViolation.value?.productName ??
    selectedInefficient.value?.name ??
    '',
)

function ruleMeta(code: string) {
  return configStore.riskRules.find((r) => r.code === code)
}

function buildAiSuggestion() {
  if (selectedViolation.value) {
    const v = selectedViolation.value
    const rule = ruleMeta(v.ruleCode)
    const action = rule?.actionSuggestion ?? '按风控规则执行限投或下线评估'
    return `【合规诊断】${v.productName} · ${v.city}\n命中规则：${v.ruleCode} ${v.ruleName ?? rule?.name ?? ''}\n风险等级：${SEVERITY_LABEL[v.severity]}\n根因研判：资费/投放与规则 ${v.ruleCode} 不一致，需核对备案与渠道合约。\n处置建议：${action}\n关联：可在领域知识库检索「${v.ruleCode}」查看规则约束。`
  }
  if (selectedInefficient.value) {
    const p = selectedInefficient.value
    const rule = configStore.riskRules.find((r) => r.code === 'R-ROI-LOW')
    return `【低效治理】${p.name}\nROI ${p.roi}，营收约 ${p.revenue} 万/月。\n${p.roi < 0.5 ? '建议优先限投高成本低转化渠道，并启动下线评估。' : '建议优化资费结构与触点组合，保留核心高价值客群。'}\n参考规则：${rule?.code ?? 'R-ROI-LOW'} — ${rule?.actionSuggestion ?? '优化 → 限投 → 下线'}`
  }
  return ''
}

async function runAiDiagnosis() {
  if (!selected.value) {
    ElMessage.warning('请先在清单中选择一条记录')
    return
  }
  await runAi(2200)
  aiText.value = buildAiSuggestion()
  ontologyStore.appendLog({
    module: '合规稽核',
    action: `AI 处置建议 ${selectedProductId.value}`,
    entityId: selectedProductId.value ?? undefined,
  })
}

function selectViolation(row: AuditViolation) {
  selected.value = { kind: 'violation', row }
  aiText.value = ''
}

function selectInefficient(row: AuditInefficientProduct) {
  selected.value = { kind: 'inefficient', row }
  aiText.value = ''
  if (row.roi < 0.55) disposeType.value = 'limit'
  else disposeType.value = 'optimize'
}

function selectTask(row: { id: string }) {
  auditStore.setActiveTask(row.id)
  selected.value = null
  aiText.value = ''
}

function persistFilters() {
  setStorage(STORAGE_KEYS.filters('audit'), {
    cityFilter: cityFilter.value,
    statusFilter: statusFilter.value,
    ruleFilter: ruleFilter.value,
    workTab: workTab.value,
  })
}

function loadFilters() {
  const f = getStorage<Record<string, string> | null>(STORAGE_KEYS.filters('audit'), null)
  if (!f) return
  if (f.cityFilter) cityFilter.value = f.cityFilter
  if (f.statusFilter) statusFilter.value = f.statusFilter as typeof statusFilter.value
  if (f.ruleFilter) ruleFilter.value = f.ruleFilter
  if (f.workTab) workTab.value = f.workTab as WorkTab
}

async function startScan() {
  const tid = auditStore.activeTaskId
  if (!tid) {
    ElMessage.warning('请先选择或新建稽核任务')
    return
  }
  const task = auditStore.tasks.find((x) => x.id === tid)
  if (!task) return
  if (task.status === 'scanning') return

  auditStore.updateTask(tid, { status: 'scanning', progress: 0 })
  scanDrawer.value = false
  await runScan(3200, (p) => auditStore.updateTask(tid, { progress: p }))

  const scopeName = task.scopeCity ?? '全省'
  const extra: AuditViolation[] = [
    {
      id: `V-${Date.now()}-1`,
      productId: 'PROD_015',
      productName: '0元流量体验包',
      ruleCode: 'R-ZERO-001',
      ruleName: '零资费未备案',
      city: scopeName === '全省' ? '威海' : scopeName,
      severity: 'high',
      hitAt: new Date().toISOString(),
      status: 'pending',
      taskId: tid,
    },
    {
      id: `V-${Date.now()}-2`,
      productId: 'PROD_015',
      productName: '0元流量体验包',
      ruleCode: 'R-ZERO-001',
      ruleName: '零资费未备案',
      city: '烟台',
      severity: 'high',
      hitAt: new Date().toISOString(),
      status: 'pending',
      taskId: tid,
    },
  ]
  auditStore.appendScanHits(tid, extra)
  const pending = auditStore.pendingViolationCount(tid)
  auditStore.updateTask(tid, {
    status: 'completed',
    progress: 100,
    completedAt: new Date().toISOString(),
    resultSummary: {
      passRate: 76.8,
      violationCount: pending + 2,
      scannedProducts: 52,
      pendingDispose: pending,
    },
  })
  ElMessage.success('扫描完成，违规清单已更新')
  workTab.value = 'violations'
  statusFilter.value = 'pending'
}

function createAndScan() {
  const city = newTaskCity.value
  const id = auditStore.createSpecialTask(newTaskType.value, city)
  auditStore.setActiveTask(id)
  void startScan()
}

function submitDispose() {
  const tid = auditStore.activeTaskId
  if (!tid || !selectedProductId.value) {
    ElMessage.warning('请选择任务与待处置产品')
    return
  }
  if (!disposeComment.value.trim()) {
    ElMessage.warning('请填写处置意见（迎检留痕必填）')
    return
  }
  auditStore.submitDispose({
    taskId: tid,
    productId: selectedProductId.value,
    productName: selectedProductName.value,
    disposeType: disposeType.value,
    comment: disposeComment.value.trim(),
    operator: userStore.displayName,
    ruleCode: selectedViolation.value?.ruleCode,
    violationIds: selectedViolation.value ? [selectedViolation.value.id] : undefined,
  })
  disposeComment.value = ''
  ElMessage.success('处置已提交并留痕')
  ontologyStore.appendLog({
    module: '合规稽核',
    action: `提交处置 ${disposeType.value} · ${selectedProductName.value}`,
    entityId: selectedProductId.value,
  })
}

function addTodoFromSelection() {
  if (!selectedProductId.value) {
    ElMessage.warning('请先选择违规或低效产品')
    return
  }
  const tid = auditStore.activeTaskId ?? 'T001'
  todoStore.add({
    title: `【合规】${selectedProductName.value} 处置跟进`,
    type: 'audit',
    priority: selectedViolation.value?.severity === 'high' ? 'high' : 'medium',
    targetRoute: '/risk-audit',
    targetQuery: { taskId: tid, productId: selectedProductId.value },
  })
  ElMessage.success('已加入待办')
}

async function scrollToProduct(productId: string) {
  for (const v of auditStore.violations) {
    if (v.productId === productId) {
      selectViolation(v)
      workTab.value = 'violations'
      break
    }
  }
  await nextTick()
}

watch([cityFilter, statusFilter, ruleFilter, workTab], persistFilters)

onMounted(() => {
  loadFilters()
  const taskId = route.query.taskId as string | undefined
  if (taskId) auditStore.setActiveTask(taskId)
  else if (!auditStore.activeTaskId && auditStore.tasks[0]) {
    auditStore.setActiveTask(auditStore.tasks[0].id)
  }
  const productId = route.query.productId as string | undefined
  if (productId) void scrollToProduct(productId)
})
</script>

<template>
  <div class="audit-page">
    <PageHeader subtitle="专项扫描 · 违规清单 · AI 处置建议 · 全流程留痕（迎检可溯）">
      <el-button @click="router.push('/operation-monitor')">运营盯盘</el-button>
      <el-button type="primary" plain @click="router.push('/ontology?keyword=R-ZERO')">
        规则知识库
      </el-button>
      <el-button type="primary" @click="scanDrawer = true">发起专项稽核</el-button>
    </PageHeader>

    <div class="step-strip card-panel">
      <span class="step"><i>1</i>选任务 / 发起专项</span>
      <span class="arrow">→</span>
      <span class="step"><i>2</i>扫描命中清单</span>
      <span class="arrow">→</span>
      <span class="step"><i>3</i>AI 诊断与处置</span>
      <span class="arrow">→</span>
      <span class="step"><i>4</i>留痕闭环</span>
      <el-button link type="primary" class="rule-link" @click="router.push('/system-config?tab=riskRule')">
        风控规则配置
      </el-button>
    </div>

    <div class="layout">
      <aside class="task-aside card-panel">
        <div class="aside-head">
          <span class="sub-title">稽核任务</span>
          <el-tag v-if="activeTask" size="small" effect="plain">
            {{ TASK_STATUS[activeTask.status] ?? activeTask.status }}
          </el-tag>
        </div>
        <el-table
          :data="auditStore.tasks"
          size="small"
          highlight-current-row
          :row-class-name="({ row }) => (row.id === auditStore.activeTaskId ? 'is-active-task' : '')"
          @row-click="selectTask"
        >
          <el-table-column prop="name" label="任务" show-overflow-tooltip min-width="140" />
          <el-table-column label="通过率" width="72" align="right">
            <template #default="{ row }">
              {{ row.resultSummary ? `${row.resultSummary.passRate}%` : '—' }}
            </template>
          </el-table-column>
          <el-table-column label="待处置" width="64" align="right">
            <template #default="{ row }">
              <span :class="{ warn: auditStore.pendingViolationCount(row.id) > 0 }">
                {{ auditStore.pendingViolationCount(row.id) }}
              </span>
            </template>
          </el-table-column>
        </el-table>
        <el-progress
          v-if="activeTask?.status === 'scanning'"
          :percentage="progress"
          :stroke-width="8"
          class="mt"
        />
        <el-button
          v-if="activeTask && (activeTask.status === 'draft' || activeTask.status === 'completed')"
          type="primary"
          size="small"
          class="mt full"
          :loading="scanning"
          @click="startScan"
        >
          {{ activeTask.status === 'draft' ? '执行扫描' : '重新扫描' }}
        </el-button>
        <div class="rules-compact">
          <div class="sub-title sm">生效规则摘要</div>
          <ul>
            <li v-for="r in configStore.riskRules.filter((x) => x.enabled).slice(0, 4)" :key="r.id">
              <el-tag :type="r.level === 'high' ? 'danger' : r.level === 'medium' ? 'warning' : 'info'" size="small">
                {{ r.code }}
              </el-tag>
              {{ r.name }}
            </li>
          </ul>
        </div>
      </aside>

      <main class="work-main">
        <div class="kpi-row card-panel">
          <div class="kpi">
            <span class="label">合规通过率</span>
            <span class="val ok">{{ kpi.passRate }}%</span>
          </div>
          <div class="kpi">
            <span class="label">命中违规</span>
            <span class="val">{{ kpi.violationCount }}</span>
          </div>
          <div class="kpi">
            <span class="label">扫描产品数</span>
            <span class="val">{{ kpi.scannedProducts }}</span>
          </div>
          <div class="kpi">
            <span class="label">待处置</span>
            <span class="val warn">{{ kpi.pendingDispose }}</span>
          </div>
        </div>

        <div class="card-panel toolbar">
          <el-select v-model="cityFilter" placeholder="地市" style="width: 120px">
            <el-option label="全部地市" value="all" />
            <el-option v-for="c in cities" :key="c.code" :label="c.name" :value="c.code" />
          </el-select>
          <el-select v-model="statusFilter" style="width: 110px">
            <el-option label="全部状态" value="all" />
            <el-option label="待处置" value="pending" />
            <el-option label="已优化" value="optimized" />
            <el-option label="已限投" value="limited" />
            <el-option label="已下线" value="offline" />
          </el-select>
          <el-select v-model="ruleFilter" style="width: 130px">
            <el-option label="全部规则" value="all" />
            <el-option v-for="code in ruleOptions" :key="code" :label="code" :value="code" />
          </el-select>
          <el-radio-group v-model="workTab" size="small">
            <el-radio-button value="violations">违规清单</el-radio-button>
            <el-radio-button value="inefficient">低效 TOP</el-radio-button>
            <el-radio-button value="trace">处置留痕</el-radio-button>
          </el-radio-group>
        </div>

        <div class="mid-grid">
          <div class="card-panel chart-panel">
            <div class="sub-title">任务合规结构</div>
            <VChart :option="ringOption" autoresize style="height: 200px" />
            <div class="sub-title sm mt">规则命中分布</div>
            <VChart :option="ruleBarOption" autoresize style="height: 160px" />
          </div>

          <div class="card-panel list-panel">
            <template v-if="workTab === 'violations'">
              <div class="sub-title">违规命中明细</div>
              <el-table
                :data="filteredViolations"
                size="small"
                highlight-current-row
                max-height="360"
                @row-click="selectViolation"
              >
                <el-table-column label="等级" width="56">
                  <template #default="{ row }">
                    <el-tag
                      :type="row.severity === 'high' ? 'danger' : row.severity === 'medium' ? 'warning' : 'info'"
                      size="small"
                    >
                      {{ SEVERITY_LABEL[row.severity] }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="productName" label="产品" min-width="120" show-overflow-tooltip />
                <el-table-column prop="ruleCode" label="规则" width="108" />
                <el-table-column prop="city" label="地市" width="72" />
                <el-table-column label="状态" width="80">
                  <template #default="{ row }">{{ STATUS_LABEL[row.status] }}</template>
                </el-table-column>
                <el-table-column label="命中时间" width="132">
                  <template #default="{ row }">
                    {{ row.hitAt ? formatDateTime(row.hitAt) : '—' }}
                  </template>
                </el-table-column>
              </el-table>
            </template>

            <template v-else-if="workTab === 'inefficient'">
              <div class="sub-title">低效产品 TOP（营收与 ROI）</div>
              <el-table
                :data="inefficientTop"
                size="small"
                highlight-current-row
                max-height="360"
                @row-click="selectInefficient"
              >
                <el-table-column prop="name" label="产品" />
                <el-table-column label="ROI" width="72" align="right">
                  <template #default="{ row }">
                    <span :class="{ bad: row.roi < 0.5 }">{{ row.roi }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="revenue" label="营收(万)" width="88" align="right" />
              </el-table>
            </template>

            <template v-else>
              <div class="sub-title">处置留痕（审计追溯）</div>
              <el-table :data="traceForTask" size="small" max-height="360">
                <el-table-column prop="productName" label="产品" min-width="110" />
                <el-table-column label="处置" width="72">
                  <template #default="{ row }">
                    {{
                      row.disposeType === 'optimize'
                        ? '优化'
                        : row.disposeType === 'limit'
                          ? '限投'
                          : row.disposeType === 'offline'
                            ? '下线'
                            : '豁免'
                    }}
                  </template>
                </el-table-column>
                <el-table-column prop="operator" label="经办" width="72" />
                <el-table-column label="时间" width="132">
                  <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
                </el-table-column>
                <el-table-column prop="comment" label="意见" show-overflow-tooltip />
              </el-table>
            </template>
          </div>
        </div>
      </main>

      <aside class="dispose-aside card-panel">
        <div class="sub-title">诊断与处置</div>
        <p v-if="selectedProductName" class="sel-hint">
          当前：<strong>{{ selectedProductName }}</strong>
          <span v-if="selectedViolation"> · {{ selectedViolation.ruleCode }}</span>
        </p>
        <p v-else class="sel-hint muted">在左侧清单选择违规或低效产品</p>

        <el-button type="primary" size="small" :loading="aiLoading" @click="runAiDiagnosis">
          AI 处置建议
        </el-button>
        <el-button size="small" @click="addTodoFromSelection">加入待办</el-button>

        <div class="ai-box">{{ aiText || '选择记录后点击「AI 处置建议」' }}</div>

        <el-form label-position="top" class="dispose-form">
          <el-form-item label="处置类型">
            <el-radio-group v-model="disposeType" size="small">
              <el-radio value="optimize">优化</el-radio>
              <el-radio value="limit">限投</el-radio>
              <el-radio value="offline">下线</el-radio>
              <el-radio value="exempt">豁免</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="处置意见（留痕）">
            <el-input v-model="disposeComment" type="textarea" :rows="4" placeholder="说明依据、范围与计划完成时间" />
          </el-form-item>
          <el-button type="primary" class="full" @click="submitDispose">提交处置并留痕</el-button>
        </el-form>
      </aside>
    </div>

    <el-drawer v-model="scanDrawer" title="发起专项稽核" size="400px">
      <el-form label-width="88px">
        <el-form-item label="专项类型">
          <el-select v-model="newTaskType" style="width: 100%">
            <el-option label="0元资费专项" value="zero_fee" />
            <el-option label="低价资费专项" value="low_price" />
            <el-option label="渠道合规专项" value="channel" />
          </el-select>
        </el-form-item>
        <el-form-item label="扫描范围">
          <el-select v-model="newTaskCity" style="width: 100%">
            <el-option label="全省" value="全省" />
            <el-option v-for="c in cities" :key="c.code" :label="c.name" :value="c.name" />
          </el-select>
        </el-form-item>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="扫描将按「规则与权限」中已启用的风控规则执行，结果写入当前任务违规清单。"
        />
      </el-form>
      <template #footer>
        <el-button @click="scanDrawer = false">取消</el-button>
        <el-button type="primary" :loading="scanning" @click="createAndScan">创建并扫描</el-button>
      </template>
    </el-drawer>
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
    background: #e6f4ff;
    color: #0066cc;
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
  grid-template-columns: 280px 1fr 320px;
  gap: 16px;
  align-items: start;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;

  &.sm {
    font-size: 13px;
    margin-top: 8px;
  }
}

.aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.mt {
  margin-top: 12px;
}

.full {
  width: 100%;
}

.rules-compact ul {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 12px;
  line-height: 1.8;
  color: #595959;
}

.kpi-row {
  display: flex;
  flex-wrap: wrap;
  gap: 32px 48px;
  margin-bottom: 16px;
}

.kpi .label {
  display: block;
  font-size: 12px;
  color: #8c8c8c;
}

.kpi .val {
  font-size: 22px;
  font-weight: 600;

  &.ok {
    color: #52c41a;
  }

  &.warn,
  .warn {
    color: #fa8c16;
  }
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-bottom: 16px;
}

.mid-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 16px;
}

.bad {
  color: #f5222d;
  font-weight: 600;
}

.sel-hint {
  margin: 0 0 10px;
  font-size: 13px;

  &.muted {
    color: #8c8c8c;
  }
}

.ai-box {
  margin: 10px 0 14px;
  padding: 12px;
  min-height: 140px;
  font-size: 12px;
  line-height: 1.65;
  white-space: pre-wrap;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.dispose-form {
  margin-top: 4px;
}

:deep(.is-active-task) {
  background: #e6f4ff !important;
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