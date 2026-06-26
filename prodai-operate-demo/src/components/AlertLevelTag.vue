<script setup lang="ts">
defineProps<{ level: 'high' | 'medium' | 'low' }>()

const map = {
  high: { label: '高危', type: 'danger' as const },
  medium: { label: '中危', type: 'warning' as const },
  low: { label: '低危', type: 'info' as const },
}
</script>

<template>
  <el-tag :type="map[level].type" size="small">{{ map[level].label }}</el-tag>
</template>