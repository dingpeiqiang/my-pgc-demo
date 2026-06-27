<script setup lang="ts">
import { computed } from 'vue'
import { getClassById, getIndividualById } from '@/services/ontologyGraphService'
import { getRelationsForIndividual, type KnowledgeRelationRow } from '@/services/domainKnowledgeService'

const props = defineProps<{
  centerId: string | null
}>()

const emit = defineEmits<{
  selectPeer: [id: string]
}>()

const center = computed(() => (props.centerId ? getIndividualById(props.centerId) : null))

const centerClass = computed(() => {
  if (!center.value) return null
  return getClassById(center.value.classId)
})

const relations = computed(() => {
  if (!center.value) return []
  return getRelationsForIndividual(center.value.id)
})

const outGroups = computed(() => groupRelations(relations.value.filter((r) => r.direction === 'out')))
const inGroups = computed(() => groupRelations(relations.value.filter((r) => r.direction === 'in')))

function groupRelations(rows: KnowledgeRelationRow[]) {
  const map = new Map<string, KnowledgeRelationRow[]>()
  rows.forEach((r) => {
    const list = map.get(r.relationLabel) ?? []
    list.push(r)
    map.set(r.relationLabel, list)
  })
  return [...map.entries()].map(([label, items]) => ({ label, items }))
}

const typeColor = computed(() => centerClass.value?.color ?? '#0066cc')
</script>

<template>
  <div class="relation-board">
    <template v-if="center">
      <div class="center-card" :style="{ borderColor: typeColor }">
        <div class="center-strip" :style="{ background: typeColor }" />
        <div class="center-body">
          <span class="type-pill" :style="{ color: typeColor, background: `${typeColor}14` }">
            {{ centerClass?.label ?? '知识实体' }}
          </span>
          <h3 class="center-title">{{ center.label }}</h3>
          <p class="center-id">{{ center.id }}</p>
          <p class="center-hint">下方为与本条直接相关的生产知识，点击可切换中心继续查看</p>
        </div>
      </div>

      <div v-if="!relations.length" class="empty-rel">
        <el-empty description="暂无已沉淀的关联关系" :image-size="64" />
        <p class="empty-tip">可在右侧详情查看属性，或使用检索定位其他条目</p>
      </div>

      <div v-else class="relation-columns">
        <section v-if="outGroups.length" class="rel-section">
          <div class="section-head">
            <span class="section-tag out">由此指向</span>
            <span class="section-desc">当前条目作为起点</span>
          </div>
          <div v-for="g in outGroups" :key="'out-' + g.label" class="rel-group">
            <div class="rel-label">{{ g.label }}</div>
            <div class="rel-cards">
              <button
                v-for="item in g.items"
                :key="item.peerId"
                type="button"
                class="peer-card"
                @click="emit('selectPeer', item.peerId)"
              >
                <span class="peer-type">{{ item.peerClassLabel }}</span>
                <span class="peer-name">{{ item.peerLabel }}</span>
                <span class="peer-id">{{ item.peerId }}</span>
              </button>
            </div>
          </div>
        </section>

        <section v-if="inGroups.length" class="rel-section">
          <div class="section-head">
            <span class="section-tag in">指向当前</span>
            <span class="section-desc">其他条目关联到本条</span>
          </div>
          <div v-for="g in inGroups" :key="'in-' + g.label" class="rel-group">
            <div class="rel-label">{{ g.label }}</div>
            <div class="rel-cards">
              <button
                v-for="item in g.items"
                :key="item.peerId"
                type="button"
                class="peer-card"
                @click="emit('selectPeer', item.peerId)"
              >
                <span class="peer-type">{{ item.peerClassLabel }}</span>
                <span class="peer-name">{{ item.peerLabel }}</span>
                <span class="peer-id">{{ item.peerId }}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </template>

    <div v-else class="board-empty">
      <div class="board-empty-icon" />
      <p class="board-empty-title">从检索或左侧目录选择一条知识</p>
      <p class="board-empty-sub">将在此以「当前条目 + 关联列表」方式展示，无需阅读复杂网络图</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.relation-board {
  height: 100%;
  min-height: 480px;
  padding: 16px 20px 20px;
  overflow: auto;
  background: #fafbfc;
}

.center-card {
  position: relative;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 20px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.center-strip {
  height: 4px;
}

.center-body {
  padding: 16px 18px 14px;
}

.type-pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 4px;
  margin-bottom: 8px;
}

.center-title {
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 600;
  color: #262626;
}

.center-id {
  margin: 0 0 8px;
  font-size: 12px;
  color: #8c8c8c;
  font-family: ui-monospace, monospace;
}

.center-hint {
  margin: 0;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.5;
}

.relation-columns {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.section-tag {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 4px;

  &.out {
    background: #e6f4ff;
    color: #0066cc;
  }

  &.in {
    background: #f6ffed;
    color: #389e0d;
  }
}

.section-desc {
  font-size: 12px;
  color: #8c8c8c;
}

.rel-group {
  margin-bottom: 12px;
}

.rel-label {
  font-size: 13px;
  font-weight: 600;
  color: #434343;
  margin-bottom: 8px;
  padding-left: 8px;
  border-left: 3px solid #0066cc;
}

.rel-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.peer-card {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
  text-align: left;
  width: 100%;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: #91caff;
    box-shadow: 0 2px 8px rgba(0, 102, 204, 0.08);
  }
}

.peer-type {
  font-size: 11px;
  color: #8c8c8c;
  flex-shrink: 0;
}

.peer-name {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
  flex: 1;
  min-width: 120px;
}

.peer-id {
  font-size: 11px;
  color: #bfbfbf;
  font-family: ui-monospace, monospace;
}

.empty-rel {
  padding: 24px 0;
}

.empty-tip {
  text-align: center;
  font-size: 12px;
  color: #8c8c8c;
  margin-top: -8px;
}

.board-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  text-align: center;
  padding: 24px;
}

.board-empty-icon {
  width: 72px;
  height: 72px;
  margin-bottom: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #e6f4ff 0%, #f0f5ff 100%);
  border: 1px dashed #91caff;
}

.board-empty-title {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 600;
  color: #434343;
}

.board-empty-sub {
  margin: 0;
  max-width: 320px;
  font-size: 13px;
  color: #8c8c8c;
  line-height: 1.6;
}
</style>