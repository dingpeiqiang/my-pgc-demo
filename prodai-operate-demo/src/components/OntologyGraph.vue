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
let graph: InstanceType<typeof G6.Graph> | null = null
let registered = false

const NODE_W = 168
const NODE_H = 56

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
        const w = NODE_W
        const h = NODE_H
        const keyShape = group!.addShape('rect', {
          attrs: {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: h,
            radius: 8,
            fill: '#fff',
            stroke: color,
            lineWidth: 1.5,
            lineDash: [5, 3],
          },
          name: 'class-box',
        })
        group!.addShape('rect', {
          attrs: {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: 6,
            radius: [8, 8, 0, 0],
            fill: color,
          },
        })
        group!.addShape('text', {
          attrs: {
            x: 0,
            y: -4,
            text: truncate((cfg?.label as string) || '', 11),
            fill: '#262626',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'center',
            textBaseline: 'middle',
          },
        })
        const sub = (cfg?.category as string) || (cfg?.subtitle as string) || ''
        if (sub) {
          group!.addShape('text', {
            attrs: {
              x: 0,
              y: 14,
              text: truncate(sub, 14),
              fill: '#8c8c8c',
              fontSize: 11,
              textAlign: 'center',
              textBaseline: 'middle',
            },
          })
        }
        return keyShape
      },
      setState(name, value, item) {
        const box = item?.getContainer()?.find((e) => e.get('name') === 'class-box')
        if (!box) return
        if (name === 'active') {
          box.attr('lineWidth', value ? 2.5 : 1.5)
          box.attr('stroke', value ? '#0066cc' : (item?.getModel().color as string))
        }
        if (name === 'dim') box.attr('opacity', value ? 0.25 : 1)
      },
    },
    'single-node',
  )

  G6.registerNode(
    'ontology-individual',
    {
      draw(cfg, group) {
        const color = (cfg?.color as string) || '#0066cc'
        const w = NODE_W
        const h = NODE_H
        const keyShape = group!.addShape('rect', {
          attrs: {
            x: -w / 2,
            y: -h / 2,
            width: w,
            height: h,
            radius: 8,
            fill: '#fff',
            stroke: color,
            lineWidth: 1.5,
            shadowColor: 'rgba(0,0,0,0.06)',
            shadowBlur: 8,
          },
          name: 'ind-box',
        })
        const typeLabel = (cfg?.category as string) || '知识'
        group!.addShape('text', {
          attrs: {
            x: -w / 2 + 10,
            y: -h / 2 + 14,
            text: truncate(typeLabel, 8),
            fill: color,
            fontSize: 10,
            fontWeight: 600,
            textAlign: 'left',
            textBaseline: 'middle',
          },
        })
        group!.addShape('text', {
          attrs: {
            x: 0,
            y: 2,
            text: truncate((cfg?.label as string) || '', 12),
            fill: '#262626',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'center',
            textBaseline: 'middle',
          },
          name: 'ind-label',
        })
        group!.addShape('text', {
          attrs: {
            x: 0,
            y: 20,
            text: truncate((cfg?.id as string) || '', 16),
            fill: '#bfbfbf',
            fontSize: 10,
            textAlign: 'center',
            textBaseline: 'middle',
          },
        })
        return keyShape
      },
      setState(name, value, item) {
        const box = item?.getContainer()?.find((e) => e.get('name') === 'ind-box')
        if (!box) return
        if (name === 'active') box.attr('lineWidth', value ? 3 : 1.5)
        if (name === 'dim') box.attr('opacity', value ? 0.25 : 1)
      },
    },
    'single-node',
  )
}

/** 星形/环形预设坐标，避免力导向「毛线球」 */
function applyPresetPositions(
  nodes: { id: string }[],
  edges: { source: string; target: string }[],
  centerId?: string,
) {
  const n = nodes.length
  if (!n) return nodes as { id: string; x?: number; y?: number }[]

  const cx = 0
  const cy = 0
  const center =
    (centerId && nodes.find((nd) => nd.id === centerId)?.id) ||
    nodes.reduce((best, nd) => {
      const deg = edges.filter((e) => e.source === nd.id || e.target === nd.id).length
      const bestDeg = edges.filter((e) => e.source === best || e.target === best).length
      return deg > bestDeg ? nd.id : best
    }, nodes[0].id)

  const others = nodes.filter((nd) => nd.id !== center)
  const radius = Math.min(280, 72 + others.length * 28)

  return nodes.map((nd) => {
    if (nd.id === center) return { ...nd, x: cx, y: cy }
    const i = others.findIndex((o) => o.id === nd.id)
    const angle = (2 * Math.PI * i) / Math.max(others.length, 1) - Math.PI / 2
    return {
      ...nd,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    }
  })
}

function toG6Data() {
  const rawNodes = props.nodes.map((n) => ({
    id: n.id,
    label: n.label,
    subtitle: n.subtitle,
    category: n.category,
    color: n.color,
    layer: n.layer,
    type: n.layer === 'class' ? 'ontology-class' : 'ontology-individual',
    size: [NODE_W, NODE_H],
  }))
  const edgeMeta = props.edges.map((e) => ({
    source: e.source,
    target: e.target,
  }))
  const nodes = applyPresetPositions(rawNodes, edgeMeta, props.focusId) as typeof rawNodes & {
    x?: number
    y?: number
  }[]
  const edges = props.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    layer: e.layer,
    propertyId: e.propertyId,
    style: {
      stroke: e.animated ? '#ff7875' : '#91caff',
      lineWidth: e.animated ? 2 : 1.5,
      endArrow: {
        path: G6.Arrow.triangle(6, 8, 0),
        fill: e.animated ? '#ff4d4f' : '#1677ff',
      },
      lineDash: e.animated ? [4, 4] : undefined,
    },
  }))
  return { nodes, edges }
}

function buildGraph() {
  if (!containerRef.value) return
  registerShapes()
  const width = containerRef.value.clientWidth || 900
  const height = Math.max(440, containerRef.value.clientHeight || 480)

  if (graph) {
    graph.destroy()
    graph = null
  }

  graph = new G6.Graph({
    container: containerRef.value,
    width,
    height,
    fitView: true,
    fitViewPadding: [56, 40, 40, 40],
    animate: false,
    modes: {
      default: ['drag-canvas', 'zoom-canvas', 'drag-node'],
    },
    defaultNode: {
      type: 'ontology-individual',
      anchorPoints: [
        [0.5, 0],
        [0.5, 1],
        [0, 0.5],
        [1, 0.5],
      ],
    },
    defaultEdge: {
      type: 'polyline',
      labelCfg: {
        autoRotate: false,
        refY: -6,
        style: {
          fontSize: 11,
          fill: '#595959',
          background: { fill: '#fff', padding: [2, 6, 2, 6], radius: 4, stroke: '#f0f0f0' },
        },
      },
    },
  })

  const data = toG6Data()
  if (!data.nodes.length) {
    graph.data({ nodes: [], edges: [] })
    graph.render()
    return
  }

  graph.data(data)
  graph.render()
  graph.fitView(56)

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
  graph.focusItem(item, true, { easing: 'easeCubic', duration: 350 })
  highlightNode(id)
}

function zoomIn() {
  if (!graph || !containerRef.value) return
  const w = containerRef.value.clientWidth / 2
  const h = containerRef.value.clientHeight / 2
  graph.zoom(1.12, { x: w, y: h })
}
function zoomOut() {
  if (!graph || !containerRef.value) return
  const w = containerRef.value.clientWidth / 2
  const h = containerRef.value.clientHeight / 2
  graph.zoom(0.9, { x: w, y: h })
}
function fitView() {
  graph?.fitView(56)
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

function onResize() {
  buildGraph()
}

onMounted(() => {
  buildGraph()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  graph?.destroy()
})

defineExpose({ focusNode, fitView })
</script>

<template>
  <div class="graph-shell card-panel">
    <div class="graph-head">
      <div class="graph-legend">
        <template v-if="viewMode === 'schema'">
          <span class="leg"><i class="ico dash" />概念类型</span>
          <span class="leg"><i class="ico arrow" />类型间关系</span>
        </template>
        <template v-else>
          <span class="leg"><i class="ico card" />知识条目（上：类型 / 中：名称 / 下：编码）</span>
          <span class="leg"><i class="ico line" />业务关联</span>
          <span class="leg warn"><i class="ico line red" />风险触发</span>
        </template>
      </div>
      <div class="zoom-btns">
        <el-button size="small" @click="zoomOut">缩小</el-button>
        <el-button size="small" @click="zoomIn">放大</el-button>
        <el-button size="small" type="primary" plain @click="fitView">居中</el-button>
      </div>
    </div>
    <div v-if="!nodes.length" class="graph-empty">
      <p>当前没有可展示的节点</p>
      <p class="sub">请先检索并选择一条知识，或缩小左侧分类范围</p>
    </div>
    <div ref="containerRef" class="ontology-graph" :class="{ hidden: !nodes.length }" />
    <p v-if="nodes.length" class="graph-foot">拖动空白处平移 · 滚轮缩放 · 点击节点查看右侧详情</p>
  </div>
</template>

<style scoped lang="scss">
.graph-shell {
  padding: 0 !important;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 520px;
  border: 1px solid #e8e8e8;
}

.graph-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.graph-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  font-size: 12px;
  color: #595959;
}

.leg {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &.warn {
    color: #cf1322;
  }
}

.ico {
  display: inline-block;
  flex-shrink: 0;

  &.dash {
    width: 22px;
    height: 12px;
    border: 1.5px dashed #0066cc;
    border-radius: 3px;
  }

  &.card {
    width: 22px;
    height: 14px;
    border: 1.5px solid #0066cc;
    border-radius: 3px;
    background: #fff;
  }

  &.line {
    width: 20px;
    height: 0;
    border-top: 2px solid #1677ff;

    &.red {
      border-color: #ff4d4f;
      border-style: dashed;
    }
  }

  &.arrow::before {
    content: '→';
    font-size: 14px;
    color: #1677ff;
  }
}

.zoom-btns {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.ontology-graph {
  flex: 1;
  width: 100%;
  min-height: 440px;
  background: #fafbfc;

  &.hidden {
    display: none;
  }
}

.graph-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 440px;
  color: #8c8c8c;
  font-size: 14px;

  .sub {
    margin-top: 8px;
    font-size: 12px;
  }
}

.graph-foot {
  margin: 0;
  padding: 8px 14px;
  font-size: 11px;
  color: #bfbfbf;
  text-align: center;
  background: #fff;
  border-top: 1px solid #f0f0f0;
}
</style>