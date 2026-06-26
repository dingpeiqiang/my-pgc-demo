<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent])

const props = defineProps<{
  dates: string[]
  series: { name: string; data: number[]; yAxisIndex?: number }[]
  height?: string
}>()

const option = computed(() => ({
  color: ['#0066CC', '#FA8C16'],
  tooltip: { trigger: 'axis' },
  legend: { bottom: 0 },
  grid: { left: 48, right: 24, top: 24, bottom: 48 },
  xAxis: { type: 'category', data: props.dates, boundaryGap: false },
  yAxis: [
    { type: 'value', name: '指数' },
    { type: 'value', name: '告警数', splitLine: { show: false } },
  ],
  series: props.series.map((s) => ({
    name: s.name,
    type: 'line',
    smooth: true,
    yAxisIndex: s.yAxisIndex ?? 0,
    data: s.data,
  })),
}))
</script>

<template>
  <VChart class="chart" :option="option" :style="{ height: height ?? '280px' }" autoresize />
</template>

<style scoped>
.chart {
  width: 100%;
}
</style>