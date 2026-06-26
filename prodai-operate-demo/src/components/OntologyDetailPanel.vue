<script setup lang="ts">
import { computed } from 'vue'
import type { OntologyViewMode } from '@/types/ontology'
import {
  getClassById,
  getDataPropertiesForClass,
  getIndividualById,
  getObjectPropertiesForClass,
} from '@/services/ontologyGraphService'
import { formatDateTime } from '@/utils/format'

const props = defineProps<{
  viewMode: OntologyViewMode
  selectedId: string | null
  selectedLayer: 'class' | 'individual' | null
}>()

const classDetail = computed(() => {
  if (props.selectedLayer !== 'class' || !props.selectedId) return null
  return getClassById(props.selectedId)
})

const individualDetail = computed(() => {
  if (props.selectedLayer !== 'individual' || !props.selectedId) return null
  return getIndividualById(props.selectedId)
})

const classOfIndividual = computed(() => {
  const ind = individualDetail.value
  if (!ind) return null
  return getClassById(ind.classId)
})

const dataProps = computed(() => {
  const id = classDetail.value?.id ?? individualDetail.value?.classId
  if (!id) return []
  return getDataPropertiesForClass(id)
})

const objectProps = computed(() => {
  const id = classDetail.value?.id ?? individualDetail.value?.classId
  if (!id) return []
  return getObjectPropertiesForClass(id)
})

const statusTag = (s: string) => {
  const map: Record<string, 'success' | 'warning' | 'info'> = {
    active: 'success',
    deprecated: 'info',
    draft: 'warning',
  }
  return map[s] ?? 'info'
}
</script>

<template>
  <div class="detail-panel">
    <template v-if="viewMode === 'schema' && classDetail">
      <div class="badge">本体类 · TBox</div>
      <h3 class="title">{{ classDetail.label }}</h3>
      <p class="en">{{ classDetail.labelEn }}</p>
      <p class="desc">{{ classDetail.description }}</p>
      <el-descriptions :column="1" size="small" border class="mt">
        <el-descriptions-item label="类标识">{{ classDetail.id }}</el-descriptions-item>
        <el-descriptions-item label="实例规模">
          {{ classDetail.instanceCount.toLocaleString() }} 条
        </el-descriptions-item>
        <el-descriptions-item v-if="classDetail.parentId" label="父类">
          {{ getClassById(classDetail.parentId)?.label }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="section">
        <div class="section-title">对象属性（关系）</div>
        <el-table :data="objectProps" size="small" max-height="160">
          <el-table-column prop="label" label="关系" width="100" />
          <el-table-column label="定义域→值域" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getClassById(row.domainClassId)?.label }} →
              {{ getClassById(row.rangeClassId)?.label }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="section">
        <div class="section-title">数据属性</div>
        <el-table :data="dataProps" size="small" max-height="120">
          <el-table-column prop="label" label="属性" />
          <el-table-column prop="dataType" label="类型" width="72" />
        </el-table>
      </div>
    </template>

    <template v-else-if="viewMode === 'instance' && individualDetail">
      <div class="badge instance">知识实例 · ABox</div>
      <h3 class="title">{{ individualDetail.label }}</h3>
      <p class="meta">
        <el-tag size="small" :type="statusTag(individualDetail.status)">
          {{ individualDetail.status === 'active' ? '在用' : individualDetail.status === 'draft' ? '草稿' : '停用' }}
        </el-tag>
        <span>类型：{{ classOfIndividual?.label }}</span>
      </p>
      <el-descriptions :column="1" size="small" border class="mt">
        <el-descriptions-item label="实例 ID">{{ individualDetail.id }}</el-descriptions-item>
        <el-descriptions-item label="所属类">{{ classOfIndividual?.label }}（{{ individualDetail.classId }}）</el-descriptions-item>
        <el-descriptions-item label="来源系统">{{ individualDetail.sourceSystem }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">
          {{ formatDateTime(individualDetail.updatedAt) }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="section">
        <div class="section-title">实例属性（断言）</div>
        <el-descriptions :column="1" size="small">
          <el-descriptions-item
            v-for="(v, k) in individualDetail.attributes"
            :key="k"
            :label="String(k)"
          >
            {{ v }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <div class="section">
        <div class="section-title">类级数据属性定义</div>
        <ul class="prop-list">
          <li v-for="dp in dataProps" :key="dp.id">
            {{ dp.label }}（{{ dp.dataType }}）
          </li>
        </ul>
      </div>
    </template>

    <div v-else class="empty">
      <el-empty description="选择类或实例查看详情" :image-size="72" />
      <p class="hint">
        {{ viewMode === 'schema' ? '当前为「本体模式」视图，展示类与关系类型' : '当前为「实例图谱」视图，展示个体与断言' }}
      </p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.detail-panel {
  height: 100%;
  overflow: auto;
}

.badge {
  display: inline-block;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  background: #e6f4ff;
  color: #0066cc;
  margin-bottom: 8px;

  &.instance {
    background: #f6ffed;
    color: #389e0d;
  }
}

.title {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
}

.en {
  margin: 0 0 8px;
  color: #8c8c8c;
  font-size: 12px;
}

.desc {
  font-size: 13px;
  line-height: 1.6;
  color: #595959;
  margin-bottom: 12px;
}

.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #595959;
}

.mt {
  margin-top: 12px;
}

.section {
  margin-top: 16px;
}

.section-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #262626;
}

.prop-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  color: #595959;
}

.empty .hint {
  text-align: center;
  font-size: 12px;
  color: #8c8c8c;
  margin-top: -8px;
}
</style>