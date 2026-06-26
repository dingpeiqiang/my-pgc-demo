/** 本体模式层 TBox：类 */
export interface OntologyClass {
  id: string
  label: string
  labelEn: string
  description: string
  parentId?: string
  icon: string
  color: string
  instanceCount: number
}

/** TBox：对象属性（关系类型） */
export interface OntologyObjectProperty {
  id: string
  label: string
  domainClassId: string
  rangeClassId: string
  cardinality?: string
  ruleHint?: string
}

/** TBox：数据属性 */
export interface OntologyDataProperty {
  id: string
  label: string
  domainClassId: string
  dataType: string
  example?: string
}

/** ABox：实例个体 */
export interface OntologyIndividual {
  id: string
  label: string
  classId: string
  status: 'active' | 'deprecated' | 'draft'
  attributes: Record<string, string | number>
  sourceSystem?: string
  updatedAt: string
}

export type OntologyViewMode = 'schema' | 'instance'

export interface GraphNodePayload {
  id: string
  label: string
  layer: 'class' | 'individual'
  classId?: string
  category: string
  color: string
  icon?: string
  subtitle?: string
}

export interface GraphEdgePayload {
  id: string
  source: string
  target: string
  label: string
  layer: 'schema' | 'instance'
  propertyId?: string
  animated?: boolean
}