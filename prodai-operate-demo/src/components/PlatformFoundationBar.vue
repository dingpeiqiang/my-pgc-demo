<script setup lang="ts">
import { useRouter } from 'vue-router'
import { PLATFORM_FOUNDATION, GRAPH_DB_DEMO_STATUS } from '@/config/platformFoundation'
import { formatDateTime } from '@/utils/format'

defineProps<{
  compact?: boolean
  showGraphStatus?: boolean
}>()

const router = useRouter()
</script>

<template>
  <div class="foundation" :class="{ compact }">
    <div class="headline">
      <span class="label">技术底座</span>
      <strong>{{ PLATFORM_FOUNDATION.headline }}</strong>
      <span v-if="!compact" class="tagline">{{ PLATFORM_FOUNDATION.tagline }}</span>
    </div>
    <div class="pillars">
      <div
        v-for="p in PLATFORM_FOUNDATION.pillars"
        :key="p.id"
        class="pillar"
        @click="p.id === 'ontology' || p.id === 'graph' ? router.push('/ontology') : undefined"
      >
        <el-icon class="ico"><component :is="p.icon" /></el-icon>
        <div>
          <div class="p-title">{{ p.title }}</div>
          <div v-if="!compact" class="p-desc">{{ p.desc }}</div>
        </div>
      </div>
    </div>
    <div v-if="showGraphStatus && !compact" class="graph-status">
      <el-tag size="small" type="info">{{ GRAPH_DB_DEMO_STATUS.engine }}</el-tag>
      <span class="meta">
        图节点 {{ GRAPH_DB_DEMO_STATUS.nodeCount.toLocaleString() }} · 关系
        {{ GRAPH_DB_DEMO_STATUS.edgeCount.toLocaleString() }} · 同步
        {{ formatDateTime(GRAPH_DB_DEMO_STATUS.lastSync) }}
      </span>
      <el-button link type="primary" size="small" @click="router.push('/ontology')">打开知识图</el-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.foundation {
  background: linear-gradient(135deg, #f0f5ff 0%, #fff 50%, #f6ffed 100%);
  border: 1px solid #d6e4ff;
  border-radius: 10px;
  padding: 16px 20px;
  margin-bottom: 16px;
}

.foundation.compact {
  padding: 10px 14px;

  .pillars {
    margin-top: 8px;
  }

  .pillar {
    padding: 8px 10px;
  }

  .p-desc {
    display: none;
  }
}

.headline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;

  .label {
    font-size: 11px;
    color: #8c8c8c;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  strong {
    font-size: 15px;
    color: #0066cc;
  }

  .tagline {
    flex: 1 1 100%;
    font-size: 13px;
    color: #595959;
    font-weight: normal;
  }
}

.pillars {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 14px;
}

.pillar {
  display: flex;
  gap: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 8px;
  border: 1px solid #f0f0f0;
  cursor: default;

  &:first-child,
  &:nth-child(2) {
    cursor: pointer;

    &:hover {
      border-color: #91caff;
      box-shadow: 0 2px 8px rgba(0, 102, 204, 0.08);
    }
  }
}

.ico {
  font-size: 22px;
  color: #0066cc;
  flex-shrink: 0;
  margin-top: 2px;
}

.p-title {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 4px;
}

.p-desc {
  font-size: 12px;
  line-height: 1.5;
  color: #595959;
}

.graph-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e8e8e8;
}

.meta {
  font-size: 12px;
  color: #8c8c8c;
}

@media (max-width: 1100px) {
  .pillars {
    grid-template-columns: 1fr;
  }
}
</style>