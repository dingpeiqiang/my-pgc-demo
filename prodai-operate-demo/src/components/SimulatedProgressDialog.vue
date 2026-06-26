<script setup lang="ts">
import { watch } from 'vue'
import { useSimulatedLoading } from '@/composables/useSimulatedLoading'

const visible = defineModel<boolean>('visible', { default: false })
const props = defineProps<{ title: string; durationMs?: number }>()
const emit = defineEmits<{ done: [] }>()

const { progress, run } = useSimulatedLoading()

watch(visible, async (v) => {
  if (v) {
    await run(props.durationMs ?? 2500)
    visible.value = false
    emit('done')
  }
})
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    width="420px"
    append-to-body
    :close-on-click-modal="false"
    :show-close="false"
  >
    <el-progress :percentage="progress" :stroke-width="12" />
    <p class="hint">正在执行离线模拟处理…</p>
  </el-dialog>
</template>

<style scoped>
.hint {
  margin-top: 12px;
  color: #8c8c8c;
  font-size: 13px;
  text-align: center;
}
</style>