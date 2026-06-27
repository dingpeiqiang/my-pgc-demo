<script setup lang="ts">
const props = defineProps<{
  steps: string[]
  /** 当前步骤，从 1 开始 */
  active: number
}>()

const emit = defineEmits<{
  select: [step: number]
}>()

function onSelect(i: number) {
  const step = i + 1
  if (step <= props.active) emit('select', step)
}
</script>

<template>
  <nav class="business-flow-nav" aria-label="办理步骤">
    <button
      v-for="(title, i) in steps"
      :key="i"
      type="button"
      class="flow-item"
      :class="{
        'is-active': active === i + 1,
        'is-done': active > i + 1,
        'is-disabled': active < i + 1,
      }"
      :disabled="active < i + 1"
      @click="onSelect(i)"
    >
      <span class="idx">{{ i + 1 }}</span>
      <span class="label">{{ title }}</span>
    </button>
  </nav>
</template>

<style scoped lang="scss">
.business-flow-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 0;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.flow-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 4px 12px 4px 0;
  border: none;
  background: none;
  font-size: 13px;
  color: #8c8c8c;
  cursor: pointer;
  font-family: inherit;

  &:not(:last-child)::after {
    content: '›';
    margin-left: 4px;
    color: #d9d9d9;
    font-size: 14px;
    pointer-events: none;
  }

  .idx {
    display: inline-flex;
    width: 18px;
    height: 18px;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    font-size: 11px;
    background: #f5f5f5;
    color: #8c8c8c;
  }

  &.is-done {
    color: #595959;

    .idx {
      background: #e6f7ff;
      color: #0066cc;
    }
  }

  &.is-active {
    color: #0066cc;
    font-weight: 600;

    .idx {
      background: #0066cc;
      color: #fff;
    }
  }

  &.is-disabled {
    cursor: default;
    color: #bfbfbf;

    .idx {
      background: #fafafa;
    }
  }

  &:disabled {
    cursor: not-allowed;
  }
}
</style>