<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import { MODULE_VALUES } from '@/config/moduleValue'

const router = useRouter()
const activeSection = ref('overview')

const moduleList = computed(() =>
  ['dashboard', 'hub', 'market', 'initiation', 'monitor', 'audit', 'ontology', 'config'].map(
    (key) => MODULE_VALUES[key],
  ),
)

const demoSteps = [
  {
    order: 1,
    title: '运营总览',
    path: '/dashboard',
    duration: '3～5 分钟',
    points: ['查看 KPI 与 30 日趋势', '点击高危告警或待办直达业务页', '通过场景卡片进入四大业务'],
  },
  {
    order: 2,
    title: '市场研判',
    path: '/market-analysis',
    query: { period: '30d', city: 'all' },
    duration: '3～5 分钟',
    points: ['选择统计周期与地市', '确认统一数据口径', '生成市场分析报告', '可作为新品立项依据'],
  },
  {
    order: 3,
    title: '新品立项',
    path: '/product-initiation',
    query: { step: '1' },
    duration: '3～5 分钟',
    points: ['填写产品与资费要素', '查看数据可行性与风险红黄灯', '一键生成可研', '模拟提交审批'],
  },
  {
    order: 4,
    title: '运营盯盘',
    path: '/operation-monitor',
    query: { alertId: 'A001' },
    duration: '3～5 分钟',
    points: ['查看告警与核心指标', '选中异动执行 AI 归因', '下钻至地市/渠道/细分', '加入待办形成闭环'],
  },
  {
    order: 5,
    title: '合规稽核',
    path: '/risk-audit',
    query: { taskId: 'T002' },
    duration: '3～5 分钟',
    points: ['发起或打开专项稽核任务', '查看违规与低效产品清单', '采纳 AI 处置建议', '提交处置并留痕'],
  },
  {
    order: 6,
    title: '领域知识库',
    path: '/ontology',
    duration: '2～3 分钟',
    points: ['按业务分类检索产品/指标/规则', '查看关联图谱与推荐办单', '跳转运营盯盘或合规稽核'],
  },
  {
    order: 7,
    title: '回到总览收尾',
    path: '/dashboard',
    duration: '1～2 分钟',
    points: ['确认待办状态已更新', '强调：统一口径、AI 辅助、跨页闭环'],
  },
]

const faqItems = [
  {
    q: '是否需要登录？',
    a: '本演示环境打开即用，顶栏展示演示账号信息；正式系统对接企业统一认证。',
  },
  {
    q: '数据是否实时？',
    a: '当前为离线演示包，指标、告警、产品数据来自内置样例，口径与对象 ID 全站一致，用于体验流程与交互。',
  },
  {
    q: '刷新页面会丢失吗？',
    a: '筛选条件、立项草稿、待办、系统配置等会保存在浏览器本地，刷新后自动恢复（同一浏览器）。',
  },
  {
    q: 'AI 能力如何工作？',
    a: '演示环境通过本地规则与模板模拟报告、归因、可研与处置建议；正式环境对接大模型与生产数据。',
  },
  {
    q: '从哪里开始最合适？',
    a: '不熟悉菜单时进入「办事指引」按事项选入口；日常开工先看「运营总览」。',
  },
]

const aiKeywords = [
  { keys: '口径', desc: '当前启用口径名称、版本与适用指标' },
  { keys: '0元 / 零元', desc: '风控规则与处置建议' },
  { keys: '异动 / 告警', desc: '运营盯盘操作指引' },
  { keys: '立项', desc: '新品立项步骤说明' },
  { keys: '低效产品', desc: '稽核规则与入口' },
  { keys: '图谱 / 本体', desc: '领域知识库实体关系说明' },
]

const sections = [
  { id: 'overview', label: '平台概览' },
  { id: 'nav', label: '功能导航' },
  { id: 'flow', label: '业务闭环' },
  { id: 'modules', label: '模块说明' },
  { id: 'demo', label: '演示脚本' },
  { id: 'ai', label: 'AI 助手' },
  { id: 'faq', label: '常见问题' },
]

type DemoStep = (typeof demoSteps)[number]

function go(path: string, query?: Record<string, string>) {
  router.push(query ? { path, query } : { path })
}

function goDemoStep(step: DemoStep) {
  go(step.path, 'query' in step && step.query ? step.query : undefined)
}

function scrollTo(id: string) {
  activeSection.value = id
  const el = document.getElementById(`manual-${id}`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="manual-page">
    <PageHeader
      title="用户使用手册"
      subtitle="产商品运营智能工作台操作说明与演示指引"
      :show-hint="false"
    />

    <div class="manual-layout">
      <nav class="manual-nav card-panel">
        <p class="nav-title">目录</p>
        <button
          v-for="s in sections"
          :key="s.id"
          type="button"
          class="nav-item"
          :class="{ active: activeSection === s.id }"
          @click="scrollTo(s.id)"
        >
          {{ s.label }}
        </button>
        <el-divider />
        <el-button type="primary" plain class="nav-go" @click="go('/hub')">前往办事指引</el-button>
      </nav>

      <div class="manual-body">
        <section id="manual-overview" class="card-panel block">
          <h3>平台概览</h3>
          <p class="lead">
            工作台面向省市场部及地市产商品运营人员，覆盖
            <strong>市场研判 → 新品立项 → 运营盯盘 → 合规稽核</strong>
            全链路，并辅以领域知识库与规则配置能力。
          </p>
          <el-row :gutter="16" class="highlights">
            <el-col :span="8">
              <div class="highlight-item">
                <el-icon :size="22" color="#0066CC"><Odometer /></el-icon>
                <div>
                  <strong>一屏总览</strong>
                  <p>指标、告警、待办集中展示</p>
                </div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="highlight-item">
                <el-icon :size="22" color="#52C41A"><Guide /></el-icon>
                <div>
                  <strong>按事办事</strong>
                  <p>场景向导降低菜单学习成本</p>
                </div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="highlight-item">
                <el-icon :size="22" color="#FA8C16"><Connection /></el-icon>
                <div>
                  <strong>跨页闭环</strong>
                  <p>告警、待办、稽核处置可串联</p>
                </div>
              </div>
            </el-col>
          </el-row>
          <p class="tip">
            推荐分辨率 1920×1080；支持浏览器前进/后退。侧栏可折叠，顶栏可进入本手册。
          </p>
        </section>

        <section id="manual-nav" class="card-panel block">
          <h3>功能导航</h3>
          <el-table :data="moduleList" stripe size="small" class="module-table">
            <el-table-column prop="title" label="功能" width="140" />
            <el-table-column prop="pain" label="解决痛点" min-width="160" show-overflow-tooltip />
            <el-table-column prop="howToUse" label="何时使用" min-width="200" show-overflow-tooltip />
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="go(row.path)">进入</el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>

        <section id="manual-flow" class="card-panel block">
          <h3>业务闭环</h3>
          <div class="flow-chain">
            <span class="flow-node">市场研判<br /><small>统一口径</small></span>
            <el-icon class="flow-arrow"><ArrowRight /></el-icon>
            <span class="flow-node">新品立项<br /><small>风险前置</small></span>
            <el-icon class="flow-arrow"><ArrowRight /></el-icon>
            <span class="flow-node">运营盯盘<br /><small>异动归因</small></span>
            <el-icon class="flow-arrow"><ArrowRight /></el-icon>
            <span class="flow-node">合规稽核<br /><small>处置留痕</small></span>
            <el-icon class="flow-arrow"><ArrowRight /></el-icon>
            <span class="flow-node muted">优化 / 上市监控</span>
          </div>
          <p class="muted">
            领域知识库贯穿各环节：查产品、指标、规则关联后可一键跳转盯盘、稽核或立项。管理员在「规则与权限」维护口径、阈值与风控规则，全站生效。
          </p>
        </section>

        <section id="manual-modules" class="card-panel block">
          <h3>模块操作步骤</h3>
          <el-collapse accordion>
            <el-collapse-item
              v-for="m in moduleList"
              :key="m.key"
              :title="m.title"
              :name="m.key"
            >
              <p class="module-value">{{ m.value }}</p>
              <ol class="steps">
                <li v-for="(step, i) in m.steps" :key="i">{{ step }}</li>
              </ol>
              <el-button type="primary" size="small" @click="go(m.path)">打开 {{ m.title }}</el-button>
            </el-collapse-item>
          </el-collapse>
        </section>

        <section id="manual-demo" class="card-panel block">
          <h3>客户演示脚本（约 20～30 分钟）</h3>
          <p class="muted">按下列顺序讲解，突出无网络依赖、口径统一、AI 辅助与待办闭环。</p>
          <el-timeline>
            <el-timeline-item
              v-for="step in demoSteps"
              :key="step.order"
              :timestamp="step.duration"
              placement="top"
            >
              <div class="demo-step">
                <strong>{{ step.order }}. {{ step.title }}</strong>
                <ul>
                  <li v-for="(p, i) in step.points" :key="i">{{ p }}</li>
                </ul>
                <el-button type="primary" link @click="goDemoStep(step)">
                  跳转演示
                </el-button>
              </div>
            </el-timeline-item>
          </el-timeline>
        </section>

        <section id="manual-ai" class="card-panel block">
          <h3>AI 助手</h3>
          <p>各业务页及全局抽屉支持智能问答（演示环境为关键词匹配 + 模板输出）。可尝试输入：</p>
          <el-table :data="aiKeywords" size="small" stripe>
            <el-table-column prop="keys" label="关键词示例" width="160" />
            <el-table-column prop="desc" label="说明" />
          </el-table>
          <p class="muted">生成类操作（市场报告、可研、告警归因、稽核处置建议）会展示进度条后输出结构化内容，数字引用内置样例数据。</p>
        </section>

        <section id="manual-faq" class="card-panel block">
          <h3>常见问题</h3>
          <el-collapse>
            <el-collapse-item v-for="(item, i) in faqItems" :key="i" :title="item.q" :name="i">
              {{ item.a }}
            </el-collapse-item>
          </el-collapse>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.manual-page {
  max-width: 1200px;
}

.manual-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.manual-nav {
  width: 168px;
  flex-shrink: 0;
  position: sticky;
  top: 12px;
  padding: 12px 10px;
}

.nav-title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #595959;
}

.nav-item {
  display: block;
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 8px 10px;
  font-size: 13px;
  color: #595959;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    background: #f0f5ff;
    color: #0066cc;
  }

  &.active {
    background: #e6f4ff;
    color: #0066cc;
    font-weight: 600;
  }
}

.nav-go {
  width: 100%;
}

.manual-body {
  flex: 1;
  min-width: 0;
}

.block {
  margin-bottom: 16px;
  padding: 20px;

  h3 {
    margin: 0 0 12px;
    font-size: 16px;
    font-weight: 600;
  }
}

.lead {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.6;
  color: #595959;
}

.highlights {
  margin-bottom: 12px;
}

.highlight-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 12px;
  background: #fafafa;
  border-radius: 8px;
  height: 100%;

  strong {
    display: block;
    font-size: 14px;
    margin-bottom: 4px;
  }

  p {
    margin: 0;
    font-size: 12px;
    color: #8c8c8c;
  }
}

.tip,
.muted {
  font-size: 13px;
  color: #8c8c8c;
  line-height: 1.5;
}

.flow-chain {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.flow-node {
  padding: 10px 14px;
  background: #e6f4ff;
  border: 1px solid #91caff;
  border-radius: 8px;
  font-size: 13px;
  text-align: center;
  line-height: 1.4;

  small {
    color: #595959;
  }

  &.muted {
    background: #f5f5f5;
    border-color: #d9d9d9;
  }
}

.flow-arrow {
  color: #0066cc;
}

.module-value {
  margin: 0 0 8px;
  font-size: 13px;
  color: #595959;
}

.steps {
  margin: 0 0 12px;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.7;
}

.demo-step ul {
  margin: 8px 0;
  padding-left: 18px;
  font-size: 13px;
  color: #595959;
}

@media (max-width: 900px) {
  .manual-layout {
    flex-direction: column;
  }

  .manual-nav {
    width: 100%;
    position: static;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .nav-item {
    width: auto;
  }

  .nav-go {
    width: auto;
  }
}
</style>