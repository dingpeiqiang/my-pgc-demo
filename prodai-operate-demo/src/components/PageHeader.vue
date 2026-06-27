<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getModuleByPath } from '@/config/moduleValue'

const props = defineProps<{
  title?: string
  subtitle?: string
  /** 为 false 时不展示一行使用场景（howToUse） */
  showHint?: boolean
}>()

const route = useRoute()
const moduleDef = computed(() => getModuleByPath(route.path))
const displayTitle = computed(() => props.title ?? moduleDef.value?.title ?? '')
const displaySubtitle = computed(() => props.subtitle ?? moduleDef.value?.cardDesc ?? '')
const displayHint = computed(() => moduleDef.value?.howToUse ?? '')
const showHintLine = computed(() => props.showHint !== false && !!displayHint.value)
</script>

<template>
  <div class="page-header">
    <div class="head-main">
      <h2 class="page-title">{{ displayTitle }}</h2>
      <p v-if="displaySubtitle" class="sub">{{ displaySubtitle }}</p>
      <p v-if="showHintLine" class="hint">{{ displayHint }}</p>
    </div>
    <div v-if="$slots.default" class="actions">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #595959;
}

.hint {
  margin: 2px 0 0;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.45;
}

.actions {
  flex-shrink: 0;
}
</style>