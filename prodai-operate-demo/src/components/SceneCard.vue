<script setup lang="ts">
defineProps<{
  title: string
  desc: string
  /** 价值点，悬停可看完整说明 */
  value?: string
  icon: string
  color?: string
}>()
defineEmits<{ click: [] }>()
</script>

<template>
  <div class="scene-card card-panel" @click="$emit('click')">
    <div class="icon-wrap" :style="{ background: color ?? '#e6f4ff' }">
      <el-icon :size="28" color="#0066cc"><component :is="icon" /></el-icon>
    </div>
    <div class="text">
      <h3>{{ title }}</h3>
      <p>{{ desc }}</p>
      <p v-if="value" class="value-hint" :title="value">价值：{{ value }}</p>
    </div>
    <el-icon class="arrow"><ArrowRight /></el-icon>
  </div>
</template>

<style scoped lang="scss">
.scene-card {
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;

  &:hover {
    box-shadow: 0 4px 16px rgba(0, 102, 204, 0.15);
    transform: translateY(-2px);
  }
}

.icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.text {
  flex: 1;
  min-width: 0;

  h3 {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 600;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: #595959;
    line-height: 1.4;
  }

  .value-hint {
    margin-top: 6px !important;
    font-size: 12px !important;
    color: #8c8c8c !important;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.arrow {
  color: #bfbfbf;
}
</style>