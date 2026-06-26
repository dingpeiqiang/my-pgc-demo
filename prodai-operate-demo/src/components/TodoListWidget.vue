<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { TodoItem } from '@/types'
import { formatDateTime } from '@/utils/format'

defineProps<{ items: TodoItem[]; limit?: number }>()

const router = useRouter()

function onClick(t: TodoItem) {
  router.push({ path: t.targetRoute, query: t.targetQuery as Record<string, string> })
}

const priColor: Record<string, string> = {
  high: '#f5222d',
  medium: '#fa8c16',
  low: '#0066cc',
}
</script>

<template>
  <div class="todo-widget card-panel">
    <div class="head">
      <span class="title">待办任务</span>
      <el-tag size="small" type="info">{{ items.length }}</el-tag>
    </div>
    <ul class="list">
      <li
        v-for="t in items.slice(0, limit ?? 8)"
        :key="t.id"
        class="item"
        @click="onClick(t)"
      >
        <span class="dot" :style="{ background: priColor[t.priority] }" />
        <div class="body">
          <div class="item-title">{{ t.title }}</div>
          <div class="meta">{{ formatDateTime(t.createdAt) }}</div>
        </div>
      </li>
      <li v-if="!items.length" class="empty">暂无待办</li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;

  .title {
    font-size: 16px;
    font-weight: 600;
  }
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.item {
  display: flex;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;

  &:hover .item-title {
    color: #0066cc;
  }
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-top: 8px;
  flex-shrink: 0;
}

.item-title {
  font-size: 13px;
  line-height: 1.4;
}

.meta {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.empty {
  color: #999;
  text-align: center;
  padding: 24px 0;
}
</style>