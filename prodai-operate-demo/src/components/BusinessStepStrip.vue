<script setup lang="ts">
import { useRouter } from 'vue-router'

defineProps<{
  steps: string[]
  ruleLink?: { label: string; path: string }
}>()

const router = useRouter()
</script>

<template>
  <nav class="business-step-strip" aria-label="操作顺序">
    <template v-for="(s, i) in steps" :key="i">
      <span v-if="i > 0" class="sep">·</span>
      <span class="step">{{ i + 1 }}. {{ s }}</span>
    </template>
    <el-button
      v-if="ruleLink"
      link
      type="primary"
      size="small"
      class="rule-link"
      @click="router.push(ruleLink.path)"
    >
      {{ ruleLink.label }}
    </el-button>
  </nav>
</template>

<style scoped lang="scss">
.business-step-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin: -4px 0 12px;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.5;

  .sep {
    color: #d9d9d9;
  }

  .step {
    color: #595959;
  }

  .rule-link {
    margin-left: auto;
    font-size: 12px;
  }
}
</style>