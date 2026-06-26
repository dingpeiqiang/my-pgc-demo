/** 产商品运营平台技术底座（对外叙事与演示统一口径） */
export const PLATFORM_FOUNDATION = {
  headline: 'AI+ · 本体定义 · 图数据库',
  tagline: '以领域本体统一语义，以图库承载关联，以大模型辅助决策',
  pillars: [
    {
      id: 'ontology',
      title: '本体定义',
      short: '本体',
      icon: 'Collection',
      desc: '产品、指标、规则、风险等概念与关系标准化，全省口径一致、可治理、可复用。',
      demoHint: '概念模型 + 业务实例，支撑血缘与风控规则挂载。',
    },
    {
      id: 'graph',
      title: '图数据库',
      short: '图库',
      icon: 'Share',
      desc: '实体—关系—属性以图结构存储与查询，支撑多跳溯源、关联分析与实时推理（演示为本地图模拟）。',
      demoHint: '告警—产品—渠道—规则一键关联下钻。',
    },
    {
      id: 'ai',
      title: 'AI+',
      short: 'AI+',
      icon: 'MagicStick',
      desc: '在图与本体约束下做归因、报告、处置建议，降低查数与经验依赖。',
      demoHint: '问答、异动诊断、可研与稽核建议均引用本体上下文。',
    },
  ],
} as const

/** 离线演示：图库运行态文案 */
export const GRAPH_DB_DEMO_STATUS = {
  engine: '产商品运营知识图（演示集群）',
  mode: '离线 Mock · 图语义与 Pinia/本地存储对齐',
  nodeCount: 1286,
  edgeCount: 3420,
  lastSync: '2026-06-26T08:00:00',
}