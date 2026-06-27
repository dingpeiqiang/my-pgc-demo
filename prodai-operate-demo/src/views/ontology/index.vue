<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import OntologyGraph from '@/components/OntologyGraph.vue'
import KnowledgeRelationBoard from '@/components/KnowledgeRelationBoard.vue'
import DomainKnowledgeDetailPanel from '@/components/DomainKnowledgeDetailPanel.vue'
import type { GraphEdgePayload, OntologyViewMode } from '@/types/ontology'
import {
  getClasses,
  getPropertyById,
  resolveGraph,
  searchIndividuals,
} from '@/services/ontologyGraphService'
import {
  getBizCategoryOptions,
  getFeaturedKnowledge,
  getKnowledgeTips,
  getProductionCoverage,
  searchKnowledge,
  type KnowledgeBizCategory,
  type KnowledgeSearchHit,
} from '@/services/domainKnowledgeService'
import { useOntologyStore } from '@/stores/ontology'
import { formatDateTime } from '@/utils/format'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'
import PageHeader from '@/components/PageHeader.vue'

const route = useRoute()
const ontologyStore = useOntologyStore()

const viewMode = ref<OntologyViewMode>('instance')
const keyword = ref('')
const classFilter = ref('all')
const bizCategory = ref<KnowledgeBizCategory>('all')
const focusId = ref<string | undefined>()
const selectedHit = ref<KnowledgeSearchHit | null>(null)
const selectedLayer = ref<'class' | 'individual' | null>(null)
const graphRef = ref<InstanceType<typeof OntologyGraph> | null>(null)
const relationDrawer = ref(false)
const relationDetail = ref<{ title: string; body: string } | null>(null)
const showExpertMode = ref(false)
/** 默认关系列表，避免网络图难读 */
const vizMode = ref<'board' | 'graph'>('board')

const coverage = getProductionCoverage()
const categoryOptions = getBizCategoryOptions()
const featured = getFeaturedKnowledge()
const tips = getKnowledgeTips()

const classOptions = computed(() => [
  { id: 'all', label: '全部类型' },
  ...getClasses().map((c) => ({ id: c.id, label: c.label })),
])

const searchResults = computed(() => searchKnowledge(keyword.value, bizCategory.value))

const graphData = computed(() =>
  resolveGraph(viewMode.value, {
    classFilter: classFilter.value,
    keyword: keyword.value,
    focusId: focusId.value,
  }),
)

const boardCenterId = computed(() => {
  if (selectedLayer.value === 'individual' && focusId.value) return focusId.value
  if (selectedHit.value?.id) return selectedHit.value.id
  return null
})

function persistUi() {
  setStorage(STORAGE_KEYS.filters('ontology'), {
    viewMode: viewMode.value,
    classFilter: classFilter.value,
    keyword: keyword.value,
    bizCategory: bizCategory.value,
    vizMode: vizMode.value,
  })
}

function loadUi() {
  const f = getStorage<Record<string, string> | null>(STORAGE_KEYS.filters('ontology'), null)
  if (!f) return
  if (f.viewMode === 'schema' || f.viewMode === 'instance') viewMode.value = f.viewMode
  if (f.classFilter) classFilter.value = f.classFilter
  if (f.keyword) keyword.value = f.keyword
  if (f.bizCategory) bizCategory.value = f.bizCategory as KnowledgeBizCategory
  if (f.vizMode === 'graph' || f.vizMode === 'board') vizMode.value = f.vizMode
  showExpertMode.value = viewMode.value === 'schema'
}

function selectHit(hit: KnowledgeSearchHit) {
  selectedHit.value = hit
  focusId.value = hit.id
  selectedLayer.value = 'individual'
  ontologyStore.selectNode(hit.id)
  viewMode.value = 'instance'
  showExpertMode.value = false
  graphRef.value?.focusNode(hit.id)
  ontologyStore.appendLog({
    module: '领域知识库',
    action: `查看知识 ${hit.label}`,
    entityId: hit.id,
  })
}

function onNodeClick(id: string, layer: 'class' | 'individual') {
  ontologyStore.selectNode(id)
  selectedLayer.value = layer
  focusId.value = id
  if (layer === 'individual') {
    const hits = searchKnowledge(id, 'all')
    selectedHit.value = hits.find((h) => h.id === id) ?? {
      id,
      label: getIndividualLabel(id),
      classId: '',
      classLabel: '',
      bizCategory: 'product',
      status: 'active',
      updatedAt: '',
    }
  } else {
    selectedHit.value = null
  }
  ontologyStore.appendLog({
    module: '领域知识库',
    action: layer === 'class' ? `查看概念类 ${id}` : `查看实例 ${id}`,
    entityId: id,
  })
}

function getIndividualLabel(id: string) {
  const ind = searchIndividuals(id)
  return ind?.label ?? id
}

function onEdgeClick(edge: GraphEdgePayload) {
  const prop = edge.propertyId ? getPropertyById(edge.propertyId) : null
  relationDetail.value = {
    title: edge.layer === 'schema' ? '概念关系（治理）' : '业务关联',
    body: prop
      ? `关系：${prop.label}\n说明：${prop.ruleHint ?? '支撑跨模块推理与办单推荐'}\n定义域→值域：${prop.domainClassId} → ${prop.rangeClassId}`
      : `关系：${edge.label}`,
  }
  relationDrawer.value = true
}

function onCanvasClick() {
  selectedLayer.value = null
  selectedHit.value = null
  ontologyStore.selectNode(null)
}

function locate() {
  const q = keyword.value.trim()
  if (!q) {
    ElMessage.warning('请输入产品/指标/规则/告警 ID 或名称')
    return
  }
  if (viewMode.value === 'schema') {
    const cls = getClasses().find(
      (c) => c.id.toLowerCase().includes(q.toLowerCase()) || c.label.includes(q),
    )
    if (!cls) {
      ElMessage.warning('未匹配到概念类型')
      return
    }
    focusId.value = cls.id
    selectedLayer.value = 'class'
    selectedHit.value = null
    ontologyStore.selectNode(cls.id)
  } else {
    const results = searchKnowledge(q, bizCategory.value)
    if (!results.length) {
      ElMessage.warning('未匹配到生产知识条目')
      return
    }
    selectHit(results[0])
  }
  graphRef.value?.focusNode(focusId.value!)
}

function switchMode(mode: OntologyViewMode, clearSelection = true) {
  viewMode.value = mode
  if (clearSelection) {
    focusId.value = undefined
    selectedLayer.value = null
    selectedHit.value = null
    ontologyStore.selectNode(null)
  }
  persistUi()
}

function onFocusPeer(peerId: string) {
  const hits = searchKnowledge(peerId, 'all')
  const hit = hits.find((h) => h.id === peerId)
  if (hit) selectHit(hit)
  else {
    focusId.value = peerId
    selectedLayer.value = 'individual'
    ontologyStore.selectNode(peerId)
    graphRef.value?.focusNode(peerId)
  }
}

watch([classFilter, keyword, bizCategory], persistUi)

onMounted(() => {
  loadUi()
  if (route.query.keyword) keyword.value = String(route.query.keyword)
  if (route.query.entityId) {
    viewMode.value = 'instance'
    const id = String(route.query.entityId)
    const hits = searchKnowledge(id, 'all')
    const hit = hits.find((h) => h.id === id)
    if (hit) selectHit(hit)
    else {
      focusId.value = id
      selectedLayer.value = 'individual'
      ontologyStore.selectNode(id)
    }
  } else if (route.query.keyword) {
    locate()
  }
})
</script>

<template>
  <div class="ontology-page">
    <PageHeader subtitle="统一检索产品·指标·规则·风险关联，支撑盯盘归因、稽核与 AI 问答上下文" />

    <div class="card-panel coverage-bar">
      <div class="coverage-item">
        <span class="num">{{ coverage.activeCount }}</span>
        <span class="lbl">生产在用条目</span>
      </div>
      <div class="coverage-item">
        <span class="num">{{ coverage.sourceSystemCount }}</span>
        <span class="lbl">对接来源系统</span>
      </div>
      <div class="coverage-item">
        <span class="num">{{ coverage.assertionCount }}</span>
        <span class="lbl">已沉淀业务关联</span>
      </div>
      <div class="coverage-item">
        <span class="num">{{ coverage.categoryCount }}</span>
        <span class="lbl">知识分类</span>
      </div>
      <div class="tips">
        <span class="tips-label">今日知识提示</span>
        <el-carousel height="32px" direction="vertical" :autoplay="true" indicator-position="none">
          <el-carousel-item v-for="(t, i) in tips" :key="i">
            <span class="tip-text">{{ t }}</span>
          </el-carousel-item>
        </el-carousel>
      </div>
    </div>

    <div class="card-panel search-panel">
      <div class="search-row">
        <el-select v-model="bizCategory" style="width: 128px" placeholder="业务分类">
          <el-option v-for="c in categoryOptions" :key="c.id" :label="c.label" :value="c.id" />
        </el-select>
        <el-input
          v-model="keyword"
          placeholder="产品编码 / 指标名 / 规则编码 / 告警 ID"
          clearable
          class="search-input"
          @keyup.enter="locate"
        />
        <el-button type="primary" @click="locate">检索</el-button>
        <el-button @click="keyword = ''; bizCategory = 'all'">清空</el-button>
      </div>
      <div v-if="keyword.trim()" class="result-strip">
        <span class="strip-label">匹配 {{ searchResults.length }} 条</span>
        <el-scrollbar>
          <div class="result-chips">
            <el-tag
              v-for="h in searchResults"
              :key="h.id"
              class="chip"
              :effect="selectedHit?.id === h.id ? 'dark' : 'plain'"
              @click="selectHit(h)"
            >
              {{ h.label }} · {{ h.id }}
            </el-tag>
          </div>
        </el-scrollbar>
      </div>
      <div v-else class="featured">
        <span class="strip-label">常用生产条目</span>
        <div class="result-chips">
          <el-tag
            v-for="h in featured"
            :key="h.id"
            class="chip"
            type="info"
            effect="plain"
            @click="selectHit(h)"
          >
            {{ h.label }}
          </el-tag>
        </div>
      </div>
    </div>

    <div class="main-layout">
      <section class="viz-panel card-panel">
        <div class="viz-toolbar">
          <el-segmented
            v-model="vizMode"
            :options="[
              { label: '关系视图（推荐）', value: 'board' },
              { label: '网络图', value: 'graph' },
            ]"
            @change="(v: 'board' | 'graph') => {
              if (v === 'graph') { showExpertMode = false; viewMode = 'instance' }
              persistUi()
            }"
          />
          <el-select v-model="classFilter" style="width: 148px" placeholder="知识类型">
            <el-option v-for="c in classOptions" :key="c.id" :label="c.label" :value="c.id" />
          </el-select>
          <template v-if="vizMode === 'graph'">
            <el-switch
              v-model="showExpertMode"
              inline-prompt
              active-text="概念模型"
              inactive-text="生产实例"
              @change="(v: boolean) => { viewMode = v ? 'schema' : 'instance'; persistUi() }"
            />
            <el-button size="small" @click="graphRef?.fitView()">居中</el-button>
          </template>
        </div>

        <KnowledgeRelationBoard
          v-if="vizMode === 'board'"
          :center-id="boardCenterId"
          @select-peer="onFocusPeer"
        />
        <OntologyGraph
          v-else
          ref="graphRef"
          :nodes="graphData.nodes"
          :edges="graphData.edges"
          :focus-id="focusId"
          :view-mode="viewMode"
          @node-click="onNodeClick"
          @edge-click="onEdgeClick"
          @canvas-click="onCanvasClick"
        />
      </section>

      <aside class="detail card-panel">
        <div class="sub-title">详情与办单</div>
        <DomainKnowledgeDetailPanel
          :selected-hit="selectedHit"
          :view-mode="viewMode"
          :selected-layer="selectedLayer"
          :ontology-node-id="ontologyStore.selectedNodeId"
          @focus-peer="onFocusPeer"
        />
      </aside>
    </div>

    <div class="card-panel logs-bar">
      <div class="sub-title">知识服务轨迹（各业务模块可回写）</div>
      <el-timeline>
        <el-timeline-item
          v-for="log in ontologyStore.logs.slice(0, 6)"
          :key="log.id"
          :timestamp="formatDateTime(log.time)"
          placement="top"
        >
          <strong>{{ log.module }}</strong> — {{ log.action }}
          <span v-if="log.entityId" class="eid">{{ log.entityId }}</span>
        </el-timeline-item>
      </el-timeline>
    </div>

    <el-drawer v-model="relationDrawer" :title="relationDetail?.title" size="400px" append-to-body>
      <pre class="relation-pre">{{ relationDetail?.body }}</pre>
    </el-drawer>
  </div>
</template>

<style scoped lang="scss">
.coverage-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
  margin-bottom: 16px;
  padding: 14px 20px;
}

.coverage-item {
  text-align: center;
  min-width: 88px;

  .num {
    display: block;
    font-size: 20px;
    font-weight: 700;
    color: #0066cc;
  }

  .lbl {
    font-size: 11px;
    color: #8c8c8c;
  }
}

.tips {
  flex: 1;
  min-width: 200px;
  margin-left: auto;

  .tips-label {
    font-size: 11px;
    color: #8c8c8c;
    display: block;
    margin-bottom: 4px;
  }

  .tip-text {
    font-size: 12px;
    color: #595959;
    line-height: 32px;
  }
}

.search-panel {
  margin-bottom: 16px;
}

.search-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.search-input {
  flex: 1;
  min-width: 240px;
  max-width: 480px;
}

.result-strip,
.featured {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.strip-label {
  font-size: 12px;
  color: #8c8c8c;
  display: block;
  margin-bottom: 8px;
}

.result-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  cursor: pointer;
}

.main-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 16px;
  margin-bottom: 16px;
  align-items: stretch;
}

.viz-panel {
  padding: 0 !important;
  overflow: hidden;
  min-height: 560px;
  display: flex;
  flex-direction: column;
}

.viz-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  background: #fff;
}

.detail {
  min-height: 560px;
  max-height: 640px;
  overflow: auto;
  padding: 16px !important;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 12px;
  font-size: 14px;
}

:deep(.graph-shell) {
  border: none;
  border-radius: 0;
  min-height: 500px;
}

.logs-bar {
  max-height: 180px;
  overflow: auto;
}

.eid {
  margin-left: 8px;
  color: #0066cc;
  font-size: 12px;
}

.relation-pre {
  white-space: pre-wrap;
  font-size: 13px;
  line-height: 1.6;
  margin: 0;
}

@media (max-width: 1280px) {
  .main-layout {
    grid-template-columns: 1fr;
  }
}
</style>