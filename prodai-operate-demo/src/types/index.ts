/** 待办 */
export interface TodoItem {
  id: string
  title: string
  type: 'audit' | 'alert' | 'initiation'
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'done'
  createdAt: string
  targetRoute: string
  targetQuery?: Record<string, string>
}

/** 告警 */
export interface AlertItem {
  id: string
  level: 'high' | 'medium' | 'low'
  metricName: string
  productId: string
  productName: string
  cityCode: string
  cityName: string
  changeRate: number
  occurredAt: string
  aiDiagnosis: {
    rootCause: string
    risk: string
    suggestion: string
  }
}

/** 立项表单 */
export interface InitiationForm {
  productType: string
  targetCities: string[]
  feeModel: string
  targetSegment: string
  expectedRevenue: number
  channels?: string[]
  lifecycle?: string
}

/** 稽核专项类型 */
export type AuditSpecialType = 'zero_fee' | 'low_price' | 'channel' | 'periodic'

/** 稽核任务 */
export interface AuditTask {
  id: string
  name: string
  type: 'periodic' | 'special'
  specialType?: AuditSpecialType
  status: 'draft' | 'scanning' | 'completed' | 'disposing' | 'disposed'
  progress: number
  scopeCity?: string
  createdAt?: string
  completedAt?: string
  resultSummary?: {
    passRate: number
    violationCount: number
    scannedProducts?: number
    pendingDispose?: number
  }
}

/** 违规命中明细 */
export interface AuditViolation {
  id: string
  productId: string
  productName: string
  ruleCode: string
  ruleName?: string
  city: string
  cityCode?: string
  severity: 'high' | 'medium' | 'low'
  hitAt?: string
  status: 'pending' | 'optimized' | 'limited' | 'offline' | 'exempt'
  taskId?: string
}

/** 低效产品（稽核视角） */
export interface AuditInefficientProduct {
  productId: string
  name: string
  roi: number
  revenue: number
  cost?: number
  channelHint?: string
}

/** 处置留痕 */
export interface AuditDisposeRecord {
  id: string
  taskId: string
  productId: string
  productName: string
  disposeType: 'optimize' | 'limit' | 'offline' | 'exempt'
  comment: string
  operator: string
  createdAt: string
  ruleCode?: string
}

/** 本体节点 */
export interface OntologyNode {
  id: string
  label: string
  category: 'product' | 'metric' | 'user' | 'rule' | 'risk'
  properties: Record<string, string | number>
}

/** 数据口径 */
export interface DataCaliber {
  id: string
  name: string
  version: string
  definition: string
  metricScope?: string
  enabled: boolean
}

/** 告警阈值 */
export interface AlertThreshold {
  id: string
  metricCode: string
  metricName: string
  operator: string
  threshold: number
  level: 'high' | 'medium' | 'low'
}

/** 风险规则 */
export interface RiskRuleConfig {
  id: string
  code: string
  name: string
  conditionDesc: string
  level: 'high' | 'medium' | 'low'
  actionSuggestion: string
  enabled: boolean
}

/** 角色权限 */
export interface RoleConfig {
  id: string
  name: string
  description: string
  menuKeys: string[]
}

export type DrillLevel = 'province' | 'city' | 'channel' | 'segment'

export interface DrillStackItem {
  level: DrillLevel
  code: string
  name: string
}

/** 运营盯盘处置留痕 */
export type MonitorDisposeType = 'optimize' | 'limit' | 'follow' | 'false_alarm'

export interface MonitorDisposeRecord {
  id: string
  alertId: string
  productId: string
  productName: string
  metricName: string
  cityName: string
  disposeType: MonitorDisposeType
  comment: string
  operator: string
  createdAt: string
}