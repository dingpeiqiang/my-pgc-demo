import tbox from '@/mock/ontology/tbox.json'
import abox from '@/mock/ontology/abox.json'
import type {
  GraphEdgePayload,
  GraphNodePayload,
  OntologyClass,
  OntologyIndividual,
  OntologyObjectProperty,
  OntologyViewMode,
} from '@/types/ontology'

const classes = tbox.classes as OntologyClass[]
const objectProperties = tbox.objectProperties as OntologyObjectProperty[]
const individuals = abox.individuals as OntologyIndividual[]
const assertions = abox.assertions as { subjectId: string; propertyId: string; objectId: string }[]

const classMap = new Map(classes.map((c) => [c.id, c]))
const propMap = new Map(objectProperties.map((p) => [p.id, p]))

export function getOntologyStats() {
  return {
    classCount: classes.length,
    propertyCount: objectProperties.length + (tbox.dataProperties as unknown[]).length,
    individualCount: individuals.length,
    assertionCount: assertions.length,
  }
}

export function getClasses() {
  return classes
}

export function getIndividualById(id: string) {
  return individuals.find((i) => i.id === id)
}

export function getClassById(id: string) {
  return classMap.get(id)
}

export function getPropertyById(id: string) {
  return propMap.get(id)
}

export function buildSchemaGraph(classFilter?: string): {
  nodes: GraphNodePayload[]
  edges: GraphEdgePayload[]
} {
  let cls = classes
  if (classFilter && classFilter !== 'all') {
    cls = classes.filter((c) => c.id === classFilter || c.parentId === classFilter)
    const ids = new Set(cls.map((c) => c.id))
    cls = classes.filter((c) => ids.has(c.id) || (c.parentId && ids.has(c.parentId)))
  }

  const ids = new Set(cls.map((c) => c.id))
  const nodes: GraphNodePayload[] = cls.map((c) => ({
    id: c.id,
    label: c.label,
    layer: 'class',
    category: 'class',
    color: c.color,
    icon: c.icon,
    subtitle: `${c.labelEn} · ${c.instanceCount} 实例`,
  }))

  const edges: GraphEdgePayload[] = []
  objectProperties.forEach((op) => {
    if (ids.has(op.domainClassId) && ids.has(op.rangeClassId)) {
      edges.push({
        id: op.id,
        source: op.domainClassId,
        target: op.rangeClassId,
        label: op.label,
        layer: 'schema',
        propertyId: op.id,
      })
    }
  })
  cls.forEach((c) => {
    if (c.parentId && ids.has(c.parentId) && ids.has(c.id)) {
      edges.push({
        id: `sub-${c.id}`,
        source: c.parentId,
        target: c.id,
        label: '子类',
        layer: 'schema',
      })
    }
  })

  return { nodes, edges }
}

export function buildInstanceGraph(options?: {
  classId?: string
  centerId?: string
  keyword?: string
}): { nodes: GraphNodePayload[]; edges: GraphEdgePayload[] } {
  let inds = individuals
  if (options?.classId && options.classId !== 'all') {
    inds = inds.filter((i) => i.classId === options.classId)
  }
  if (options?.keyword) {
    const q = options.keyword.toLowerCase()
    inds = inds.filter(
      (i) => i.id.toLowerCase().includes(q) || i.label.toLowerCase().includes(q),
    )
  }

  const idSet = new Set(inds.map((i) => i.id))
  if (options?.centerId) {
    const related = new Set<string>([options.centerId])
    assertions.forEach((a) => {
      if (a.subjectId === options.centerId) related.add(a.objectId)
      if (a.objectId === options.centerId) related.add(a.subjectId)
    })
    inds = individuals.filter((i) => related.has(i.id))
    idSet.clear()
    inds.forEach((i) => idSet.add(i.id))
  }

  if (inds.length > 14 && !options?.centerId) {
    inds = inds.slice(0, 14)
    idSet.clear()
    inds.forEach((i) => idSet.add(i.id))
  }

  const nodes: GraphNodePayload[] = inds.map((i) => {
    const cls = classMap.get(i.classId)
    return {
      id: i.id,
      label: i.label,
      layer: 'individual',
      classId: i.classId,
      category: cls?.label ?? '实例',
      color: cls?.color ?? '#597ef7',
      subtitle: cls?.label ?? '',
    }
  })

  const edges: GraphEdgePayload[] = []
  assertions.forEach((a, idx) => {
    if (!idSet.has(a.subjectId) || !idSet.has(a.objectId)) return
    const prop = propMap.get(a.propertyId)
    edges.push({
      id: `assert-${idx}`,
      source: a.subjectId,
      target: a.objectId,
      label: prop?.label ?? '关联',
      layer: 'instance',
      propertyId: a.propertyId,
      animated: a.propertyId === 'OP_triggers',
    })
  })

  return { nodes, edges }
}

export function searchIndividuals(keyword: string): OntologyIndividual | undefined {
  const q = keyword.trim().toLowerCase()
  if (!q) return undefined
  return individuals.find(
    (i) => i.id.toLowerCase().includes(q) || i.label.toLowerCase().includes(q),
  )
}

export function getDataPropertiesForClass(classId: string) {
  return (tbox.dataProperties as { domainClassId: string }[]).filter(
    (d) => d.domainClassId === classId,
  )
}

export function getObjectPropertiesForClass(classId: string) {
  return objectProperties.filter(
    (p) => p.domainClassId === classId || p.rangeClassId === classId,
  )
}

export function resolveGraph(
  mode: OntologyViewMode,
  filters: { classFilter?: string; keyword?: string; focusId?: string },
) {
  if (mode === 'schema') {
    return buildSchemaGraph(filters.classFilter)
  }
  return buildInstanceGraph({
    classId: filters.classFilter,
    keyword: filters.keyword,
    centerId: filters.focusId,
  })
}