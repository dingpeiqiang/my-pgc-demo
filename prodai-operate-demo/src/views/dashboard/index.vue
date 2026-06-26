<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import SceneCard from '@/components/SceneCard.vue'
import KpiCard from '@/components/KpiCard.vue'
import TrendLineChart from '@/components/TrendLineChart.vue'
import TodoListWidget from '@/components/TodoListWidget.vue'
import AlertLevelTag from '@/components/AlertLevelTag.vue'
import kpiBase from '@/mock/dashboard/kpi.json'
import trendData from '@/mock/dashboard/trend30d.json'
import type { AlertItem } from '@/types'
import { useAlertStore } from '@/stores/alert'
import { useTodoStore } from '@/stores/todo'
import { formatDateTime, formatPercent } from '@/utils/format'
import { MODULE_VALUES } from '@/config/moduleValue'

const router = useRouter()
const alertStore = useAlertStore()
const todoStore = useTodoStore()

const kpi = ref({ ...kpiBase })
let tickTimer: ReturnType<typeof setInterval> | null = null

const sceneKeys = ['market', 'initiation', 'monitor', 'audit'] as const
const sceneColors: Record<string, string> = {
  market: '#e6f4ff',
  initiation: '#f6ffed',
  monitor: '#fff7e6',
  audit: '#fff1f0',
}
const scenes = sceneKeys.map((key) => {
  const m = MODULE_VALUES[key]
  return {
    title: m.title,
    desc: m.cardDesc,
    icon: m.icon,
    path: m.path,
    color: sceneColors[key],
  }
})

const diagVisible = ref(false)
const currentAlert = ref<AlertItem | null>(null)
const ontologyKeyword = ref('')

function openAlert(a: AlertItem) {
  currentAlert.value = a
  diagVisible.value = true
}

function drillMonitor() {
  if (!currentAlert.value) return
  router.push({
    path: '/operation-monitor',
    query: { alertId: currentAlert.value.id },
  })
  diagVisible.value = false
}

function searchOntology() {
  router.push({
    path: '/ontology',
    query: { keyword: ontologyKeyword.value || 'PROD_001' },
  })
}

onMounted(() => {
  tickTimer = setInterval(() => {
    const jitter = () => (Math.random() - 0.5) * 0.2
    kpi.value.revenueConvRate = Number((kpiBase.revenueConvRate + jitter()).toFixed(1))
    kpi.value.churnRate = Number((kpiBase.churnRate + jitter()).toFixed(1))
  }, 4000)
})

onUnmounted(() => {
  if (tickTimer) clearInterval(tickTimer)
})
</script>

<template>
  <div class="dashboard">
    <div class="dash-head">
      <div>
        <h2 class="page-title">运营总览</h2>
        <p class="dash-sub">四川省产商品运营 · 指标、告警与待办一屏掌握</p>
      </div>
      <el-button @click="router.push('/hub')">办事指引</el-button>
    </div>

    <div class="alert-strip">
      <div
        v-for="a in alertStore.dashboardHighAlerts"
        :key="a.id"
        class="alert-item"
        @click="openAlert(a)"
      >
        <AlertLevelTag :level="a.level" />
        <span>{{ a.cityName }} · {{ a.metricName }} {{ formatPercent(a.changeRate) }}</span>
        <span class="time">{{ formatDateTime(a.occurredAt) }}</span>
      </div>
    </div>

    <div class="scenes">
      <SceneCard
        v-for="s in scenes"
        :key="s.path"
        :title="s.title"
        :desc="s.desc"
        :icon="s.icon"
        :color="s.color"
        @click="router.push(s.path)"
      />
    </div>

    <div class="main-grid">
      <div class="left-col">
        <div class="kpi-row">
          <KpiCard title="在营产品总数" :value="kpi.productTotal" :delta="kpi.deltas.productTotal" />
          <KpiCard
            title="营收转化率"
            :value="kpi.revenueConvRate"
            unit="%"
            :delta="kpi.deltas.revenueConvRate"
          />
          <KpiCard title="业务流失率" :value="kpi.churnRate" unit="%" :delta="kpi.deltas.churnRate" />
          <KpiCard
            title="高危告警数"
            :value="kpi.highAlertCount"
            :delta="kpi.deltas.highAlertCount"
            delta-suffix="条"
          />
          <KpiCard
            title="低效产品数"
            :value="kpi.inefficientProductCount"
            :delta="kpi.deltas.inefficientProductCount"
            delta-suffix="个"
          />
        </div>
        <div class="card-panel chart-wrap">
          <div class="chart-title">近 30 天运营效率趋势</div>
          <TrendLineChart
            :dates="trendData.dates"
            :series="[
              { name: '运营效率指数', data: trendData.efficiencyIndex },
              { name: '告警数', data: trendData.alertCount, yAxisIndex: 1 },
            ]"
          />
        </div>
      </div>
      <div class="right-col">
        <TodoListWidget :items="todoStore.pendingTop" />
        <div class="card-panel ontology-search">
          <div class="chart-title">本体知识快捷检索</div>
          <el-input v-model="ontologyKeyword" placeholder="产品/指标/规则关键词" clearable />
          <el-button type="primary" class="mt" @click="searchOntology">跳转图谱检索</el-button>
        </div>
      </div>
    </div>

    <el-dialog
      v-model="diagVisible"
      title="AI 异动诊断"
      width="560px"
      append-to-body
      :close-on-click-modal="true"
      :close-on-press-escape="true"
    >
      <template v-if="currentAlert">
        <p><strong>指标：</strong>{{ currentAlert.metricName }}（{{ currentAlert.productName }}）</p>
        <p><strong>根因：</strong>{{ currentAlert.aiDiagnosis.rootCause }}</p>
        <p><strong>风险：</strong>{{ currentAlert.aiDiagnosis.risk }}</p>
        <p><strong>建议：</strong>{{ currentAlert.aiDiagnosis.suggestion }}</p>
      </template>
      <template #footer>
        <el-button @click="diagVisible = false">关闭</el-button>
        <el-button type="primary" @click="drillMonitor">一键下钻监控</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.dash-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.dash-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #8c8c8c;
}

.alert-strip {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: #fff1f0;
  border: 1px solid #ffccc7;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;

  .time {
    margin-left: auto;
    color: #999;
    font-size: 12px;
  }
}

.scenes {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.main-grid {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 16px;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}

.ontology-search .mt {
  margin-top: 12px;
  width: 100%;
}

@media (max-width: 1400px) {
  .scenes {
    grid-template-columns: repeat(2, 1fr);
  }
  .kpi-row {
    grid-template-columns: repeat(3, 1fr);
  }
  .main-grid {
    grid-template-columns: 1fr;
  }
}
</style>