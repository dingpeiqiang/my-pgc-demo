<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useTodoStore } from '@/stores/todo'
import { useAlertStore } from '@/stores/alert'
import { MODULE_VALUES } from '@/config/moduleValue'

const router = useRouter()
const todoStore = useTodoStore()
const alertStore = useAlertStore()

const scenarioKeys = ['market', 'initiation', 'monitor', 'audit'] as const
const scenarioColors: Record<string, string> = {
  market: '#0066CC',
  initiation: '#52C41A',
  monitor: '#FA8C16',
  audit: '#F5222D',
}

const scenarios = scenarioKeys.map((key, i) => {
  const m = MODULE_VALUES[key]
  return {
    id: `S${i + 1}`,
    title: scenarioTitle(key),
    desc: m.cardDesc,
    path: m.path,
    query: scenarioQuery(key),
    icon: m.icon,
    color: scenarioColors[key],
  }
})

function scenarioTitle(key: (typeof scenarioKeys)[number]) {
  const map: Record<string, string> = {
    market: '看清市场再定策略',
    initiation: '上新套餐或活动',
    monitor: '指标异常马上查',
    audit: '合规与低效整治',
  }
  return map[key]
}

function scenarioQuery(key: (typeof scenarioKeys)[number]) {
  const map: Record<string, Record<string, string>> = {
    market: { period: '30d', city: 'all' },
    initiation: { step: '1' },
    monitor: { alertId: 'A001' },
    audit: { taskId: 'T002' },
  }
  return map[key]
}

function start(s: (typeof scenarios)[0]) {
  router.push({ path: s.path, query: s.query })
}
</script>

<template>
  <div class="hub-page">
    <div class="hero card-panel">
      <h2 class="page-title">办事指引</h2>
      <p class="lead">按当前要办的事项选择入口，直接进入对应功能。</p>
      <div class="quick-stats">
        <span>待办 <strong>{{ todoStore.pendingTop.length }}</strong> 条</span>
        <span>高危告警 <strong>{{ alertStore.dashboardHighAlerts.length }}</strong> 条</span>
        <el-button type="primary" link @click="router.push('/dashboard')">运营总览</el-button>
      </div>
    </div>

    <div class="scenario-grid">
      <div v-for="s in scenarios" :key="s.id" class="scenario card-panel" @click="start(s)">
        <div class="head" :style="{ borderColor: s.color }">
          <el-icon :size="28" :color="s.color"><component :is="s.icon" /></el-icon>
          <div>
            <h3>{{ s.title }}</h3>
            <p class="desc">{{ s.desc }}</p>
          </div>
        </div>
        <el-button type="primary" class="go">进入</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hero {
  margin-bottom: 20px;
}

.lead {
  margin: 8px 0 16px;
  color: #595959;
  font-size: 14px;
}

.quick-stats {
  display: flex;
  gap: 24px;
  align-items: center;
  font-size: 14px;
  color: #595959;

  strong {
    color: #0066cc;
    font-size: 18px;
  }
}

.scenario-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.scenario {
  cursor: pointer;
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 4px 16px rgba(0, 102, 204, 0.12);
  }
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border-left: 4px solid;
  padding-left: 12px;
  margin-bottom: 16px;

  h3 {
    margin: 0 0 4px;
    font-size: 17px;
  }

  .desc {
    margin: 0;
    font-size: 13px;
    color: #8c8c8c;
  }
}

.go {
  width: 100%;
}

@media (max-width: 1100px) {
  .scenario-grid {
    grid-template-columns: 1fr;
  }
}
</style>