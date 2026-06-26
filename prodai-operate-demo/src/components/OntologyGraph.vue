<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import G6 from '@antv/g6'
import type { GraphEdgePayload, GraphNodePayload } from '@/types/ontology'

const props = defineProps<{
  nodes: GraphNodePayload[]
  edges: GraphEdgePayload[]
  focusId?: string
  viewMode: 'schema' | 'instance'
}>()

const emit = defineEmits<{
  nodeClick: [id: string, layer: 'class' | 'individual']
  edgeClick: [edge: GraphEdgePayload]
  canvasClick: []
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const minimapRef = ref<HTMLDivElement | null>(null)
let graph: InstanceType<typeof G6.Graph> | null = null
let minimap: InstanceType<typeof G6.Minimap> | null = null
let registered = false

/** 画布内文字层级：主标题 / 副标题 / 边标签 ≈ 1 : 0.79 : 0.86 */
const TYPO = {
  classMain: 14,
  classSub: 11,
  indMain: 12,
  indSub: 10,
  edge: 12,
} as const

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

function registerShapes() {
  if (registered) return
  registered = true

  G6.registerNode(
    'ontology-class',
    {
      draw(cfg, group) {
        const color = (cfg?.color as string) || '#0066CC'
        const w = 148
        const h = 52
        const keyShape = group!.addShape('rect', {
          attrs: {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: h,
            radius: 8,
            fill: '#fff',
            stroke: color,
            lineWidth: 2,
            lineDash: [6, 4],
            shadowColor: 'rgba(0,102,204,0.15)',
            shadowBlur: 12,
          },
          name: 'class-box',
        })
        group!.addShape('rect', {
          attrs: {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: 7,
            radius: [8, 8, 0, 0],
            fill: color,
          },
        })
        const label = (cfg?.label as string) || ''
        group!.addShape('text', {
          attrs: {
            x: 0,
            y: -2,
            text: truncate(label, 10),
            fill: '#262626',
            fontSize: TYPO.classMain,
            fontWeight: 600,
            textAlign: 'center',
            textBaseline: 'middle',
          },
        })
        const sub = (cfg?.subtitle as string) || ''
        if (sub) {
          group!.addShape('text', {
            attrs: {
              x: 0,
              y: 16,
              text: truncate(sub, 20),
              fill: '#8c8c8c',
              fontSize: TYPO.classSub,
              textAlign: 'center',
              textBaseline: 'middle',
            },
          })
        }
        return keyShape
      },
      setState(name, value, item) {
        const group = item?.getContainer()
        const box = group?.find((e) => e.get('name') === 'class-box')
        if (name === 'active' && box) {
          box.attr('lineWidth', value ? 3 : 2)
          box.attr('shadowBlur', value ? 20 : 12)
        }
        if (name === 'dim' && box) {
          box.attr('opacity', value ? 0.35 : 1)
        }
      },
    },
    'single-node',
  )

  G6.registerNode(
    'ontology-individual',
    {
      draw(cfg, group) {
        const color = (cfg?.color as string) || '#597ef7'
        const r = 22
        const keyShape = group!.addShape('circle', {
          attrs: {
            x: 0,
            y: 0,
            r,
            fill: '#ffffff',
            stroke: color,
            lineWidth: 2,
            shadowColor: 'rgba(0,0,0,0.12)',
            shadowBlur: 10,
          },
          name: 'ind-circle',
        })
        group!.addShape('circle', {
          attrs: { x: 0, y: 0, r: r - 5, fill: '#fff', opacity: 0.9 },
        })
        const label = (cfg?.label as string) || ''
        group!.addShape('text', {
          attrs: {
            x: 0,
            y: r + 14,
            text: truncate(label, 12),
            fill: '#262626',
            fontSize: TYPO.indMain,
            fontWeight: 600,
            textAlign: 'center',
            textBaseline: 'middle',
          },
          name: 'ind-label',
        })
        const sub = (cfg?.subtitle as string) || ''
        if (sub) {
          group!.addShape('text', {
            attrs: {
              x: 0,
              y: r + 30,
              text: truncate(sub, 14),
              fill: '#8c8c8c',
              fontSize: TYPO.indSub,
              textAlign: 'center',
              textBaseline: 'middle',
            },
          })
        }
        return keyShape
      },
      setState(name, value, item) {
        const circle = item?.getContainer()?.find((e) => e.get('name') === 'ind-circle')
        if (name === 'active' && circle) {
          circle.attr('lineWidth', value ? 4 : 2)
        }
        if (name === 'dim' && circle) {
          circle.attr('opacity', value ? 0.3 : 1)
        }
      },
    },
    'single-node',
  )
}

function toG6Data() {
  const nodes = props.nodes.map((n) => ({
    id: n.id,
    label: n.label,
    subtitle: n.subtitle,
    color: n.color,
    layer: n.layer,
    type: n.layer === 'class' ? 'ontology-class' : 'ontology-individual',
  }))
  const edges = props.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    layer: e.layer,
    propertyId: e.propertyId,
    style: {
      stroke: e.layer === 'schema' ? '#91caff' : '#69b1ff',
      lineWidth: e.layer === 'schema' ? 2 : 1.5,
      endArrow: {
        path: G6.Arrow.triangle(8, 10, 0),
        fill: e.layer === 'schema' ? '#1677ff' : '#4096ff',
      },
      lineDash: e.animated ? [6, 4] : undefined,
    },
  }))
  return { nodes, edges }
}

function buildGraph() {
  if (!containerRef.value) return
  registerShapes()
  const width = containerRef.value.clientWidth || 900
  const height = Math.max(480, containerRef.value.clientHeight || 520)

  if (graph) {
    graph.destroy()
    graph = null
  }
  if (minimap) {
    minimap.destroy()
    minimap = null
  }

  const plugins: unknown[] = []
  if (minimapRef.value) {
    minimap = new G6.Minimap({
      container: minimapRef.value,
      size: [140, 88],
      type: 'delegate',
    })
    plugins.push(minimap)
  }

  graph = new G6.Graph({
    container: containerRef.value,
    width,
    height,
    plugins,
    fitView: true,
    fitViewPadding: 48,
    animate: true,
    modes: {
      default: ['drag-canvas', 'zoom-canvas', 'drag-node'],
    },
    layout:
      props.viewMode === 'schema'
        ? {
            type: 'force',
            preventOverlap: true,
            nodeSpacing: 56,
            linkDistance: 160,
            nodeStrength: -320,
            edgeStrength: 0.35,
            collideStrength: 1,
          }
        : {
            type: 'force',
            preventOverlap: true,
            nodeSpacing: 48,
            linkDistance: 140,
            nodeStrength: -280,
            edgeStrength: 0.2,
          },
    defaultEdge: {
      labelCfg: {
        autoRotate: true,
        style: {
          fontSize: TYPO.edge,
          fill: '#434343',
          background: { fill: '#f5f7fa', padding: [3, 6, 3, 6], radius: 2 },
        },
      },
    },
  })

  const data = toG6Data()
  graph.data(data)
  graph.render()

  graph.on('node:click', (ev) => {
    const item = ev.item
    if (!item) return
    const model = item.getModel() as { id: string; layer: 'class' | 'individual' }
    highlightNode(model.id)
    emit('nodeClick', model.id, model.layer)
  })

  graph.on('edge:click', (ev) => {
    const item = ev.item
    if (!item) return
    const model = item.getModel() as { id: string }
    const edge = props.edges.find((e) => e.id === model.id)
    if (edge) emit('edgeClick', edge)
  })

  graph.on('canvas:click', () => {
    clearHighlight()
    emit('canvasClick')
  })

  if (props.focusId) focusNode(props.focusId)
}

function highlightNode(id: string) {
  if (!graph) return
  const item = graph.findById(id)
  if (!item) return
  const neighbors = new Set<string>([id])
  item.getEdges().forEach((edge) => {
    const m = edge.getModel() as { source: string; target: string }
    neighbors.add(m.source)
    neighbors.add(m.target)
  })
  graph.getNodes().forEach((node) => {
    const nid = node.get('id') as string
    graph!.setItemState(node, 'dim', !neighbors.has(nid))
    graph!.setItemState(node, 'active', nid === id)
  })
}

function clearHighlight() {
  if (!graph) return
  graph.getNodes().forEach((node) => {
    graph!.setItemState(node, 'dim', false)
    graph!.setItemState(node, 'active', false)
  })
}

function focusNode(id: string) {
  if (!graph) return
  const item = graph.findById(id)
  if (!item) return
  graph.focusItem(item, true, { easing: 'easeCubic', duration: 400 })
  highlightNode(id)
}

function zoomIn() {
  graph?.zoom(1.15, { x: containerRef.value!.clientWidth / 2, y: containerRef.value!.clientHeight / 2 })
}
function zoomOut() {
  graph?.zoom(0.87, { x: containerRef.value!.clientWidth / 2, y: containerRef.value!.clientHeight / 2 })
}
function fitView() {
  graph?.fitView(48)
}

watch(
  () => [props.nodes, props.edges, props.viewMode],
  () => buildGraph(),
  { deep: true },
)

watch(
  () => props.focusId,
  (id) => {
    if (id) focusNode(id)
  },
)

onMounted(() => {
  buildGraph()
  window.addEventListener('resize', buildGraph)
})

onUnmounted(() => {
  window.removeEventListener('resize', buildGraph)
  graph?.destroy()
  minimap?.destroy()
})

defineExpose({ focusNode, fitView })
</script>

<template>
  <div class="graph-shell">
    <div class="graph-toolbar">
      <slot name="legend" />
      <div class="zoom-btns">
        <el-button size="small" circle @click="zoomIn">+</el-button>
        <el-button size="small" circle @click="zoomOut">−</el-button>
        <el-button size="small" @click="fitView">适应画布</el-button>
      </div>
    </div>
    <div ref="containerRef" class="ontology-graph" />
    <div ref="minimapRef" class="minimap" />
  </div>
</template>

<style scoped lang="scss">
.graph-shell {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(160deg, #f0f5ff 0%, #fafbfc 45%, #f5f7fa 100%);
  border: 1px solid #e6f0fa;
  min-height: 520px;
}

.graph-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;

  .zoom-btns {
    pointer-events: auto;
    display: flex;
    gap: 6px;
  }

  :deep(.legend) {
    pointer-events: auto;
  }
}

.ontology-graph {
  width: 100%;
  height: 520px;
}

.minimap {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 2;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  background: #fff;
}
</style>