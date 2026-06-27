<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getModuleByPath } from '@/config/moduleValue'

const props = defineProps<{
  title?: string
  subtitle?: string
  /** 解决什么问题 */
  pain?: string
  /** 价值点 */
  value?: string
  steps?: string[]
  primaryAction?: { label: string; path: string; query?: Record<string, string> }
  /** 为 false 时不展示价值说明区（仅标题条） */
  showValue?: boolean
  /** 与 PageHeader 同页使用时为 true：不重复展示模块标题与用法副标题 */
  compact?: boolean
  /** 为 false 时不展示「怎么用」步骤（由 el-steps / BusinessStepStrip 承担时设为 false） */
  showSteps?: boolean
}>()

const route = useRoute()
const router = useRouter()

const moduleDef = computed(() => getModuleByPath(route.path))

const displayTitle = computed(() => props.title ?? moduleDef.value?.title ?? '')
const displaySubtitle = computed(() => props.subtitle ?? moduleDef.value?.howToUse ?? '')
const displayPain = computed(() => props.pain ?? moduleDef.value?.pain ?? '')
const displayValue = computed(() => props.value ?? moduleDef.value?.value ?? '')
const displaySteps = computed(() => props.steps ?? moduleDef.value?.steps ?? [])
const showValueBlock = computed(() => props.showValue !== false && (displayPain.value || displayValue.value))
const showStepsBlock = computed(
  () => props.showSteps !== false && displaySteps.value.length > 0,
)

function go(path: string, query?: Record<string, string>) {
  router.push({ path, query })
}
</script>

<template>
  <div class="ctx-bar card-panel" :class="{ 'ctx-bar--compact': compact }">
    <div class="left">
      <h2 v-if="!compact" class="ctx-title">{{ displayTitle }}</h2>
      <p v-if="!compact && displaySubtitle" class="ctx-sub">{{ displaySubtitle }}</p>
      <div v-if="showValueBlock" class="value-block">
        <p v-if="displayPain" class="pain">
          <span class="lbl">解决</span>{{ displayPain }}
        </p>
        <p v-if="displayValue" class="value">
          <span class="lbl">价值</span>{{ displayValue }}
        </p>
      </div>
    </div>
    <div v-if="showStepsBlock" class="steps">
      <span class="steps-hd">怎么用</span>
      <span v-for="(s, i) in displaySteps" :key="i" class="step">
        <i class="num">{{ i + 1 }}</i>{{ s }}
        <span v-if="i < displaySteps.length - 1" class="arrow">→</span>
      </span>
    </div>
    <div class="actions">
      <el-button link type="primary" @click="go('/hub')">场景向导</el-button>
      <el-button
        v-if="primaryAction"
        type="primary"
        size="small"
        @click="go(primaryAction.path, primaryAction.query)"
      >
        {{ primaryAction.label }}
      </el-button>
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ctx-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px 24px;
  margin-bottom: 16px;
  padding: 16px 20px !important;
  background: linear-gradient(90deg, #fff 0%, #f0f7ff 100%);
  border-left: 4px solid #0066cc;
}

.ctx-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.ctx-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #595959;
}

.value-block {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.55;

  p {
    margin: 4px 0 0;
    color: #434343;
  }

  .lbl {
    display: inline-block;
    min-width: 36px;
    margin-right: 6px;
    font-size: 12px;
    font-weight: 600;
    color: #8c8c8c;
  }

  .pain .lbl {
    color: #d46b08;
  }

  .value .lbl {
    color: #0066cc;
  }
}

.steps {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #434343;
  min-width: 200px;
}

.steps-hd {
  width: 100%;
  font-size: 11px;
  font-weight: 600;
  color: #8c8c8c;
  margin-bottom: 2px;
}

.step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.num {
  display: inline-flex;
  width: 18px;
  height: 18px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #0066cc;
  color: #fff;
  font-size: 11px;
  font-style: normal;
}

.arrow {
  margin: 0 4px;
  color: #bfbfbf;
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.ctx-bar--compact {
  padding: 12px 20px !important;

  .value-block {
    margin-top: 0;
  }

  .steps {
    flex: 1;
    min-width: 240px;
  }
}
</style>