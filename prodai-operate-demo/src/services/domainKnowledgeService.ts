import type { OntologyIndividual, OntologyObjectProperty } from '@/types/ontology'
import {
  getClassById,
  getIndividualById,
  getPropertyById,
  getClasses,
  searchIndividuals,
} from '@/services/ontologyGraphService'
import abox from '@/mock/ontology/abox.json'
import summaries from '@/mock/ontology/summaries.json'

const individuals = abox.individuals as OntologyIndividual[]
const assertions = abox.assertions as { subjectId: string; propertyId: string; objectId: string }[]

/** 业务侧知识分类（与本体类映射） */
export type KnowledgeBizCategory =
  | 'all'
  | 'product'
  | 'metric'
  | 'rule'
  | 'risk'
  | 'channel'
  | 'caliber'

const CLASS_TO_BIZ: Record<string, KnowledgeBizCategory> = {
  CLS_Product: 'product',
  CLS_Metric: 'metric',
  CLS_BusinessRule: 'rule',
  CLS_RiskEvent: 'risk',
  CLS_Channel: 'channel',
  CLS_DataCaliber: 'caliber',
  CLS_UserSegment: 'product',
}

export interface KnowledgeSearchHit {
  id: string
  label: string
  classId: string
  classLabel: string
  bizCategory: KnowledgeBizCategory
  status: OntologyIndividual['status']
  sourceSystem?: string
  updatedAt: string
  highlight?: string
}

export interface KnowledgeRelationRow {
  direction: 'out' | 'in'
  relationLabel: string
  peerId: string
  peerLabel: string
  peerClassLabel: string
}

export interface KnowledgeBusinessAction {
  key: string
  label: string
  route: string
  query?: Record<string, string>
  type: 'primary' | 'default'
  reason: string
}

const BIZ_LABELS: Record<Exclude<KnowledgeBizCategory, 'all'>, string> = {
  product: '产品',
  metric: '指标',
  rule: '规则',
  risk: '风险/告警',
  channel: '渠道',
  caliber: '数据口径',
}

export function getBizCategoryLabel(cat: KnowledgeBizCategory) {
  if (cat === 'all') return '全部'
  return BIZ_LABELS[cat]
}

export function getBizCategoryOptions() {
  return (
    [
      'all',
      'product',
      'metric',
      'rule',
      'risk',
      'channel',
      'caliber',
    ] as KnowledgeBizCategory[]
  ).map((id) => ({ id, label: getBizCategoryLabel(id) }))
}

function individualToHit(ind: OntologyIndividual, keyword?: string): KnowledgeSearchHit {
  const cls = getClassById(ind.classId)
  const biz = CLASS_TO_BIZ[ind.classId] ?? 'product'
  let highlight: string | undefined
  if (keyword) {
    const attrs = Object.entries(ind.attributes)
      .slice(0, 2)
      .map(([k, v]) => `${k}：${v}`)
      .join('；')
    highlight = attrs || cls?.description
  }
  return {
    id: ind.id,
    label: ind.label,
    classId: ind.classId,
    classLabel: cls?.label ?? '知识实体',
    bizCategory: biz,
    status: ind.status,
    sourceSystem: ind.sourceSystem,
    updatedAt: ind.updatedAt,
    highlight,
  }
}

export function searchKnowledge(keyword: string, category: KnowledgeBizCategory = 'all'): KnowledgeSearchHit[] {
  const q = keyword.trim().toLowerCase()
  let pool = individuals
  if (category !== 'all') {
    pool = pool.filter((i) => CLASS_TO_BIZ[i.classId] === category)
  }
  if (!q) {
    return pool.slice(0, 12).map((i) => individualToHit(i))
  }
  const hits = pool.filter((i) => {
    const attrStr = JSON.stringify(i.attributes).toLowerCase()
    return (
      i.id.toLowerCase().includes(q) ||
      i.label.toLowerCase().includes(q) ||
      attrStr.includes(q)
    )
  })
  return hits.map((i) => individualToHit(i, keyword))
}

export function getFeaturedKnowledge(): KnowledgeSearchHit[] {
  const featuredIds = ['PROD_001', 'IND_METRIC_CONV', 'A001', 'IND_RULE_ZERO', 'PROD_015', 'IND_RULE_CAL']
  return featuredIds
    .map((id) => getIndividualById(id))
    .filter(Boolean)
    .map((i) => individualToHit(i!))
}

export function getRelationsForIndividual(id: string): KnowledgeRelationRow[] {
  const rows: KnowledgeRelationRow[] = []
  assertions.forEach((a) => {
    const prop = getPropertyById(a.propertyId) as OntologyObjectProperty | undefined
    const rel = prop?.label ?? '关联'
    if (a.subjectId === id) {
      const peer = getIndividualById(a.objectId)
      if (peer) {
        rows.push({
          direction: 'out',
          relationLabel: rel,
          peerId: peer.id,
          peerLabel: peer.label,
          peerClassLabel: getClassById(peer.classId)?.label ?? '',
        })
      }
    }
    if (a.objectId === id) {
      const peer = getIndividualById(a.subjectId)
      if (peer) {
        rows.push({
          direction: 'in',
          relationLabel: rel,
          peerId: peer.id,
          peerLabel: peer.label,
          peerClassLabel: getClassById(peer.classId)?.label ?? '',
        })
      }
    }
  })
  return rows
}

export function resolveBusinessActions(ind: OntologyIndividual): KnowledgeBusinessAction[] {
  const actions: KnowledgeBusinessAction[] = []
  const biz = CLASS_TO_BIZ[ind.classId]

  if (biz === 'product' || ind.classId === 'CLS_Product') {
    actions.push({
      key: 'monitor',
      label: '运营盯盘',
      route: '/operation-monitor',
      query: { period: '7d' },
      type: 'primary',
      reason: '查看产品在营指标与告警',
    })
    actions.push({
      key: 'initiation',
      label: '新品立项参考',
      route: '/product-initiation',
      query: { step: '1' },
      type: 'default',
      reason: '对标同类产品要素与风险',
    })
  }

  if (biz === 'metric' || ind.classId === 'CLS_Metric') {
    actions.push({
      key: 'market',
      label: '市场研判',
      route: '/market-analysis',
      query: { period: '30d', city: 'all' },
      type: 'default',
      reason: '查看指标口径与区域表现',
    })
    actions.push({
      key: 'monitor-m',
      label: '指标监控',
      route: '/operation-monitor',
      type: 'primary',
      reason: '下钻异动与 AI 归因',
    })
  }

  if (ind.classId === 'CLS_RiskEvent' || ind.id.startsWith('A')) {
    const alertId = ind.id.startsWith('A') ? ind.id : 'A001'
    actions.push({
      key: 'alert',
      label: '告警处置',
      route: '/operation-monitor',
      query: { alertId, drill: 'province' },
      type: 'primary',
      reason: '进入监控台溯源与闭环',
    })
    actions.push({
      key: 'todo',
      label: '纳入待办',
      route: '/operation-monitor',
      query: { alertId },
      type: 'default',
      reason: '与运营待办联动',
    })
  }

  if (ind.classId === 'CLS_BusinessRule' || ind.id.includes('RULE')) {
    actions.push({
      key: 'audit',
      label: '合规稽核',
      route: '/risk-audit',
      query: { taskId: 'T002' },
      type: 'primary',
      reason: '按规则发起专项扫描',
    })
    actions.push({
      key: 'config',
      label: '规则维护',
      route: '/system-config',
      query: { tab: 'riskRule' },
      type: 'default',
      reason: '管理员调整风控策略',
    })
  }

  if (ind.classId === 'CLS_DataCaliber') {
    actions.push({
      key: 'caliber',
      label: '口径管理',
      route: '/system-config',
      query: { tab: 'caliber' },
      type: 'primary',
      reason: '统一全省指标统计口径',
    })
    actions.push({
      key: 'market-c',
      label: '市场分析',
      route: '/market-analysis',
      query: { period: '30d' },
      type: 'default',
      reason: '按生效口径出报告',
    })
  }

  if (ind.id === 'PROD_015' || ind.label.includes('0元')) {
    actions.unshift({
      key: 'zero-audit',
      label: '0元资费专项',
      route: '/risk-audit',
      query: { taskId: 'T002' },
      type: 'primary',
      reason: '高风险产品优先稽核',
    })
  }

  if (!actions.length) {
    actions.push({
      key: 'graph',
      label: '继续查关联',
      route: '/ontology',
      query: { entityId: ind.id },
      type: 'default',
      reason: '在本库内展开关联',
    })
  }

  return actions.slice(0, 4)
}

export function getProductionCoverage() {
  const classes = getClasses()
  const activeCount = individuals.filter((i) => i.status === 'active').length
  const systems = new Set(individuals.map((i) => i.sourceSystem).filter(Boolean))
  return {
    categoryCount: classes.length,
    instanceCount: individuals.length,
    activeCount,
    sourceSystemCount: systems.size,
    assertionCount: assertions.length,
  }
}

export function getKnowledgeTips() {
  return summaries as string[]
}

export function quickLocateIndividual(keyword: string) {
  return searchIndividuals(keyword) ?? individuals.find((i) => i.label.includes(keyword.trim()))
}