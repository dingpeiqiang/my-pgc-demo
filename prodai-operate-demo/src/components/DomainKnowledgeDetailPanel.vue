<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { OntologyViewMode } from '@/types/ontology'
import { getClassById, getIndividualById } from '@/services/ontologyGraphService'
import {
  getRelationsForIndividual,
  resolveBusinessActions,
  type KnowledgeSearchHit,
} from '@/services/domainKnowledgeService'
import { useOntologyStore } from '@/stores/ontology'
import { formatDateTime } from '@/utils/format'
import OntologyDetailPanel from '@/components/OntologyDetailPanel.vue'

const props = defineProps<{
  selectedHit: KnowledgeSearchHit | null
  viewMode: OntologyViewMode
  selectedLayer: 'class' | 'individual' | null
  ontologyNodeId: string | null
}>()

const emit = defineEmits<{
  focusPeer: [id: string]
}>()

const router = useRouter()
const ontologyStore = useOntologyStore()

const individual = computed(() => {
  const id = props.selectedHit?.id ?? props.ontologyNodeId
  if (!id) return null
  return getIndividualById(id)
})

const relations = computed(() => {
  if (!individual.value) return []
  return getRelationsForIndividual(individual.value.id)
})

const actions = computed(() => {
  if (!individual.value) return []
  return resolveBusinessActions(individual.value)
})

const statusTag = (s: string) => {
  const map: Record<string, 'success' | 'warning' | 'info'> = {
    active: 'success',
    deprecated: 'info',
    draft: 'warning',
  }
  return map[s] ?? 'info'
}

function runAction(route: string, query?: Record<string, string>) {
  const id = individual.value?.id
  ontologyStore.appendLog({
    module: '领域知识库',
    action: `业务跳转 ${route}`,
    entityId: id,
  })
  router.push({ path: route, query })
}

function onPeerClick(peerId: string) {
  emit('focusPeer', peerId)
  ontologyStore.appendLog({
    module: '领域知识库',
    action: `沿关联查看 ${peerId}`,
    entityId: peerId,
  })
}
</script>

<template>
  <div class="dk-detail">
    <template v-if="individual && selectedLayer === 'individual'">
      <div class="prod-badge">生产知识 · {{ selectedHit?.classLabel ?? getClassById(individual.classId)?.label }}</div>
      <h3 class="title">{{ individual.label }}</h3>
      <p class="meta">
        <el-tag size="small" :type="statusTag(individual.status)">
          {{ individual.status === 'active' ? '生产在用' : individual.status === 'draft' ? '待发布' : '已停用' }}
        </el-tag>
        <span v-if="individual.sourceSystem">来源：{{ individual.sourceSystem }}</span>
      </p>

      <div class="section">
        <div class="section-title">关键属性</div>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="知识 ID">{{ individual.id }}</el-descriptions-item>
          <el-descriptions-item
            v-for="(v, k) in individual.attributes"
            :key="k"
            :label="String(k)"
          >
            {{ v }}
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDateTime(individual.updatedAt) }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <div v-if="relations.length" class="section">
        <div class="section-title">业务关联（可点继续查）</div>
        <ul class="rel-list">
          <li v-for="(r, idx) in relations" :key="idx" @click="onPeerClick(r.peerId)">
            <span class="rel">{{ r.direction === 'out' ? '→' : '←' }} {{ r.relationLabel }}</span>
            <span class="peer">{{ r.peerLabel }}</span>
            <span class="cls">{{ r.peerClassLabel }}</span>
          </li>
        </ul>
      </div>

      <div v-if="actions.length" class="section">
        <div class="section-title">推荐办单入口</div>
        <p class="section-hint">按当前知识实体一键进入盯盘、稽核、立项等生产场景</p>
        <div class="action-btns">
          <el-button
            v-for="a in actions"
            :key="a.key"
            :type="a.type === 'primary' ? 'primary' : 'default'"
            size="small"
            @click="runAction(a.route, a.query)"
          >
            {{ a.label }}
          </el-button>
        </div>
        <ul class="action-reasons">
          <li v-for="a in actions" :key="`${a.key}-why`">{{ a.label }}：{{ a.reason }}</li>
        </ul>
      </div>
    </template>

    <template v-else-if="viewMode === 'schema' && ontologyNodeId">
      <OntologyDetailPanel
        :view-mode="viewMode"
        :selected-id="ontologyNodeId"
        :selected-layer="selectedLayer"
      />
    </template>

    <div v-else class="empty">
      <el-empty description="检索或点选图谱中的知识实体" :image-size="80" />
      <p class="hint">支持产品编码、指标名、规则编码、告警 ID；选中后可沿关联跳转并进入业务模块。</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dk-detail {
  height: 100%;
  overflow: auto;
}

.prod-badge {
  display: inline-block;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: #f0f5ff;
  color: #0066cc;
  margin-bottom: 8px;
}

.title {
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 600;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #595959;
  margin-bottom: 12px;
}

.section {
  margin-top: 16px;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.section-hint {
  font-size: 12px;
  color: #8c8c8c;
  margin: 0 0 10px;
}

.rel-list {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    padding: 8px 10px;
    border: 1px solid #f0f0f0;
    border-radius: 6px;
    margin-bottom: 6px;
    cursor: pointer;
    font-size: 12px;
    transition: background 0.15s;

    &:hover {
      background: #f0f5ff;
      border-color: #d6e4ff;
    }

    .rel {
      color: #0066cc;
      margin-right: 6px;
    }

    .peer {
      font-weight: 500;
      color: #262626;
    }

    .cls {
      margin-left: 8px;
      color: #8c8c8c;
    }
  }
}

.action-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.action-reasons {
  margin: 10px 0 0;
  padding-left: 18px;
  font-size: 11px;
  color: #8c8c8c;
  line-height: 1.5;
}

.empty .hint {
  text-align: center;
  font-size: 12px;
  color: #8c8c8c;
  margin-top: -8px;
  padding: 0 12px;
  line-height: 1.6;
}
</style>