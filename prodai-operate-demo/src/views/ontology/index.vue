<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import OntologyGraph from '@/components/OntologyGraph.vue'
import OntologyDetailPanel from '@/components/OntologyDetailPanel.vue'
import type { GraphEdgePayload, OntologyViewMode } from '@/types/ontology'
import {
  getClasses,
  getOntologyStats,
  getPropertyById,
  resolveGraph,
  searchIndividuals,
} from '@/services/ontologyGraphService'
import { useOntologyStore } from '@/stores/ontology'
import { formatDateTime } from '@/utils/format'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'
import PageHeader from '@/components/PageHeader.vue'

const route = useRoute()
const ontologyStore = useOntologyStore()

const viewMode = ref<OntologyViewMode>('instance')
const keyword = ref('')
const classFilter = ref('all')
const focusId = ref<string | undefined>()
const selectedLayer = ref<'class' | 'individual' | null>(null)
const graphRef = ref<InstanceType<typeof OntologyGraph> | null>(null)
const relationDrawer = ref(false)
const relationDetail = ref<{ title: string; body: string } | null>(null)

const stats = getOntologyStats()
const classOptions = computed(() => [{ id: 'all', label: '全部类' }, ...getClasses().map((c) => ({ id: c.id, label: c.label }))])

const graphData = computed(() =>
  resolveGraph(viewMode.value, {
    classFilter: classFilter.value,
    keyword: keyword.value,
    focusId: focusId.value,
  }),
)

function persistUi() {
  setStorage(STORAGE_KEYS.filters('ontology'), {
    viewMode: viewMode.value,
    classFilter: classFilter.value,
    keyword: keyword.value,
  })
}

function loadUi() {
  const f = getStorage<Record<string, string> | null>(STORAGE_KEYS.filters('ontology'), null)
  if (!f) return
  if (f.viewMode === 'schema' || f.viewMode === 'instance') viewMode.value = f.viewMode
  if (f.classFilter) classFilter.value = f.classFilter
  if (f.keyword) keyword.value = f.keyword
}

function onNodeClick(id: string, layer: 'class' | 'individual') {
  ontologyStore.selectNode(id)
  selectedLayer.value = layer
  focusId.value = id
  ontologyStore.appendLog({
    module: '知识图谱',
    action: layer === 'class' ? `查看本体类 ${id}` : `查看实例 ${id}`,
    entityId: id,
  })
}

function onEdgeClick(edge: GraphEdgePayload) {
  const prop = edge.propertyId ? getPropertyById(edge.propertyId) : null
  relationDetail.value = {
    title: edge.layer === 'schema' ? '对象属性（TBox）' : '实例关系（ABox）',
    body: prop
      ? `关系：${prop.label}\n定义域：${prop.domainClassId}\n值域：${prop.rangeClassId}\n基数：${prop.cardinality ?? '未限制'}\n${prop.ruleHint ? `规则提示：${prop.ruleHint}` : ''}`
      : `关系：${edge.label}`,
  }
  relationDrawer.value = true
}

function onCanvasClick() {
  selectedLayer.value = null
  ontologyStore.selectNode(null)
}

function locate() {
  const q = keyword.value.trim()
  if (!q) {
    ElMessage.warning('请输入实例 ID 或名称')
    return
  }
  if (viewMode.value === 'schema') {
    const cls = getClasses().find(
      (c) => c.id.toLowerCase().includes(q.toLowerCase()) || c.label.includes(q),
    )
    if (!cls) {
      ElMessage.warning('未匹配到本体类')
      return
    }
    focusId.value = cls.id
    selectedLayer.value = 'class'
    ontologyStore.selectNode(cls.id)
  } else {
    const hit = searchIndividuals(q)
    if (!hit) {
      ElMessage.warning('未匹配到知识实例')
      return
    }
    focusId.value = hit.id
    selectedLayer.value = 'individual'
    ontologyStore.selectNode(hit.id)
  }
  graphRef.value?.focusNode(focusId.value!)
  ontologyStore.appendLog({ module: '知识图谱', action: `检索定位 ${focusId.value}`, entityId: focusId.value })
}

function switchMode(mode: OntologyViewMode) {
  viewMode.value = mode
  focusId.value = undefined
  selectedLayer.value = null
  ontologyStore.selectNode(null)
  persistUi()
}

watch([classFilter, keyword], persistUi)

onMounted(() => {
  loadUi()
  if (route.query.keyword) keyword.value = String(route.query.keyword)
  if (route.query.entityId) {
    viewMode.value = 'instance'
    focusId.value = String(route.query.entityId)
    selectedLayer.value = 'individual'
    ontologyStore.selectNode(focusId.value)
  } else if (route.query.keyword) {
    locate()
  }
})
</script>

<template>
  <div class="ontology-page">
    <PageHeader />
    <div class="page-head card-panel">
      <div class="stat-cards">
        <div class="stat">
          <span class="num">{{ stats.classCount }}</span>
          <span class="lbl">本体类</span>
        </div>
        <div class="stat">
          <span class="num">{{ stats.propertyCount }}</span>
          <span class="lbl">属性/关系</span>
        </div>
        <div class="stat">
          <span class="num">{{ stats.individualCount }}</span>
          <span class="lbl">实例个体</span>
        </div>
        <div class="stat">
          <span class="num">{{ stats.assertionCount }}</span>
          <span class="lbl">实例断言</span>
        </div>
      </div>
    </div>

    <div class="card-panel toolbar">
      <el-segmented
        v-model="viewMode"
        :options="[
          { label: '概念模型（专家）', value: 'schema' },
          { label: '业务实例图谱', value: 'instance' },
        ]"
        @change="(v: OntologyViewMode) => switchMode(v)"
      />
      <el-select v-model="classFilter" style="width: 160px" placeholder="按类筛选">
        <el-option v-for="c in classOptions" :key="c.id" :label="c.label" :value="c.id" />
      </el-select>
      <el-input
        v-model="keyword"
        :placeholder="viewMode === 'schema' ? '搜索类名 / 类 ID' : '搜索实例 ID / 名称'"
        clearable
        style="width: 260px"
        @keyup.enter="locate"
      />
      <el-button type="primary" @click="locate">定位</el-button>
      <el-button @click="graphRef?.fitView()">重置视图</el-button>
    </div>

    <div class="layout">
      <aside class="card-panel side-tree">
        <div class="sub-title">领域类目录</div>
        <el-tree
          :data="getClasses().map((c) => ({ id: c.id, label: `${c.label}（${c.instanceCount}）` }))"
          :props="{ label: 'label' }"
          node-key="id"
          highlight-current
          default-expand-all
          @node-click="(data: { id: string }) => { classFilter = data.id; if (viewMode === 'schema') { focusId = data.id; selectedLayer = 'class' } }"
        />
      </aside>

      <section class="graph-section">
        <OntologyGraph
          ref="graphRef"
          :nodes="graphData.nodes"
          :edges="graphData.edges"
          :focus-id="focusId"
          :view-mode="viewMode"
          @node-click="onNodeClick"
          @edge-click="onEdgeClick"
          @canvas-click="onCanvasClick"
        >
          <template #legend>
            <div class="legend card-panel">
              <template v-if="viewMode === 'schema'">
                <span class="leg-item"><i class="box class" /> 本体类（虚线框）</span>
                <span class="leg-item"><i class="line schema" /> 对象属性</span>
                <span class="leg-item"><i class="line sub" /> 子类关系</span>
              </template>
              <template v-else>
                <span class="leg-item"><i class="dot" /> 知识实例</span>
                <span class="leg-item"><i class="line inst" /> 实例断言</span>
                <span class="leg-item dashed"><i class="line dash" /> 风险触发</span>
              </template>
            </div>
          </template>
        </OntologyGraph>
      </section>

      <aside class="card-panel detail">
        <OntologyDetailPanel
          :view-mode="viewMode"
          :selected-id="ontologyStore.selectedNodeId"
          :selected-layer="selectedLayer"
        />
      </aside>
    </div>

    <div class="card-panel logs-bar">
      <div class="sub-title">本体服务调用日志</div>
      <el-timeline>
        <el-timeline-item
          v-for="log in ontologyStore.logs.slice(0, 8)"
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
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #595959;

  strong {
    color: #0066cc;
  }
}

.stat-cards {
  display: flex;
  gap: 12px;
}

.stat {
  background: linear-gradient(135deg, #fff 0%, #f0f5ff 100%);
  border: 1px solid #d6e4ff;
  border-radius: 10px;
  padding: 10px 18px;
  text-align: center;
  min-width: 88px;

  .num {
    display: block;
    font-size: 22px;
    font-weight: 700;
    color: #0066cc;
  }

  .lbl {
    font-size: 11px;
    color: #8c8c8c;
  }
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.layout {
  display: grid;
  grid-template-columns: 200px 1fr 300px;
  gap: 16px;
  margin-bottom: 16px;
}

.side-tree,
.detail {
  min-height: 520px;
  max-height: 560px;
  overflow: auto;
}

.graph-section {
  min-width: 0;
}

.sub-title {
  font-weight: 600;
  margin-bottom: 12px;
  font-size: 14px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 12px !important;
  font-size: 12px;
  color: #595959;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.leg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  i.box.class {
    width: 28px;
    height: 14px;
    border: 2px dashed #0066cc;
    border-radius: 3px;
    background: #fff;
  }

  i.dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid #0066cc;
    background: #fff;
  }

  i.line {
    width: 24px;
    height: 0;
    border-top: 2px solid #1677ff;

    &.schema {
      border-color: #91caff;
    }

    &.sub {
      border-color: #b37feb;
      border-style: dashed;
    }

    &.dash {
      border-style: dashed;
    }
  }
}

.logs-bar {
  max-height: 200px;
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
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>