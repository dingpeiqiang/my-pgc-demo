<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getModuleByPath } from '@/config/moduleValue'

const props = defineProps<{
  title?: string
  subtitle?: string
}>()

const route = useRoute()
const moduleDef = computed(() => getModuleByPath(route.path))
const displayTitle = computed(() => props.title ?? moduleDef.value?.title ?? '')
const displaySubtitle = computed(() => props.subtitle ?? moduleDef.value?.cardDesc ?? '')
</script>

<template>
  <div class="page-header">
    <div>
      <h2 class="page-title">{{ displayTitle }}</h2>
      <p v-if="displaySubtitle" class="sub">{{ displaySubtitle }}</p>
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
  margin-bottom: 16px;
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sub {
  margin: 6px 0 0;
  font-size: 13px;
  color: #595959;
}

.actions {
  flex-shrink: 0;
}
</style>