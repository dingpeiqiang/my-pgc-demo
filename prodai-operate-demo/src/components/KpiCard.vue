<script setup lang="ts">
defineProps<{
  title: string
  value: string | number
  unit?: string
  delta?: number
  deltaSuffix?: string
}>()
</script>

<template>
  <div class="kpi-card card-panel">
    <div class="title">{{ title }}</div>
    <div class="value-row">
      <span class="value">{{ value }}</span>
      <span v-if="unit" class="unit">{{ unit }}</span>
    </div>
    <div v-if="delta !== undefined" class="delta" :class="{ up: delta > 0, down: delta < 0 }">
      较昨日 {{ delta > 0 ? '+' : '' }}{{ delta }}{{ deltaSuffix ?? '%' }}
    </div>
  </div>
</template>

<style scoped lang="scss">
.kpi-card {
  min-height: 100px;
}

.title {
  font-size: 13px;
  color: #595959;
  margin-bottom: 8px;
}

.value-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.value {
  font-size: 26px;
  font-weight: 600;
  color: #262626;
}

.unit {
  font-size: 13px;
  color: #8c8c8c;
}

.delta {
  margin-top: 8px;
  font-size: 12px;
  color: #8c8c8c;

  &.up {
    color: #52c41a;
  }

  &.down {
    color: #f5222d;
  }
}
</style>