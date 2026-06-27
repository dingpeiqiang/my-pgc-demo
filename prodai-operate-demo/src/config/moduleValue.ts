/**
 * 功能模块价值定义：解决什么问题、价值点、怎么用。
 * showInPrimaryNav=false 的模块不在侧栏主入口展示，改从场景向导/总览/设置进入。
 */
export type ModuleTier = 'primary' | 'support' | 'advanced'

export interface ModuleValueDef {
  key: string
  path: string
  title: string
  /** 用户痛点（一句话） */
  pain: string
  /** 价值主张（解决什么问题） */
  value: string
  /** 适用角色 / 何时用 */
  howToUse: string
  /** 推荐操作步骤（3～4 步） */
  steps: string[]
  /** 是否在侧栏「主入口」展示 */
  showInPrimaryNav: boolean
  tier: ModuleTier
  icon: string
  /** 总览卡片 / 场景用短描述 */
  cardDesc: string
}

export const MODULE_VALUES: Record<string, ModuleValueDef> = {
  dashboard: {
    key: 'dashboard',
    path: '/dashboard',
    title: '运营总览',
    pain: '信息散在多个系统，不知道先看什么',
    value: '指标、高危告警、待办一屏掌握，并直达四大业务场景',
    howToUse: '每日开工先看总览；有告警点条目标；不确定办什么事点「场景向导」',
    steps: ['看 KPI 与趋势', '处理告警条', '点场景卡片进入办理'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'Odometer',
    cardDesc: '指标、告警、待办一屏掌握',
  },
  hub: {
    key: 'hub',
    path: '/hub',
    title: '办事指引',
    pain: '功能多、菜单记不住，不知道从哪开始',
    value: '按要办的事项进入对应功能',
    howToUse: '不确定从哪开始时，在此选择事项入口',
    steps: ['选择事项', '进入对应功能'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'Guide',
    cardDesc: '按事项进入对应功能',
  },
  market: {
    key: 'market',
    path: '/market-analysis',
    title: '市场研判',
    pain: '数据散、口径不一、汇报慢',
    value: '全省统一口径看竞品与区域渗透，快速出报告并沉淀为立项依据',
    howToUse: '定策略、写汇报、立项前做市场论证时使用',
    steps: ['选周期与地市', '确认统一数据口径', '生成市场分析报告', '带去新品立项'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'DataAnalysis',
    cardDesc: '统一口径，竞品与区域一屏看清',
  },
  initiation: {
    key: 'initiation',
    path: '/product-initiation',
    title: '新品立项',
    pain: '立项靠经验、风险后置、审批链长',
    value: '要素结构化填写，风险红黄灯前置，可研一键生成并走审批',
    howToUse: '上新套餐/活动、变更资费时使用；立项前建议先完成市场研判',
    steps: ['填写产品与资费', '看数据可行性与风险灯', '生成可研', '提交审批'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'DocumentAdd',
    cardDesc: '填要素、看风险灯、出可研、走审批',
  },
  monitor: {
    key: 'monitor',
    path: '/operation-monitor',
    title: '运营盯盘',
    pain: '查数慢、异动难下钻、闭环靠人工记',
    value: '告警下钻、AI 归因、待办闭环，缩短从发现到处置的时间',
    howToUse: '产品上市后日常监控；总览告警跳转或指标异常时使用',
    steps: ['看告警与指标', '选中异动一键归因', '下钻地市/渠道', '加入待办闭环'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'Monitor',
    cardDesc: '告警下钻、AI 归因、待办闭环',
  },
  audit: {
    key: 'audit',
    path: '/risk-audit',
    title: '合规稽核',
    pain: '抽检漏判、0 元/违规风险、处置无留痕',
    value: '专项扫描违规与低效清单，AI 给处置建议并留痕限投/优化/下线',
    howToUse: '合规整治、低效产品清理、审计迎检时使用',
    steps: ['发起专项稽核', '看违规与低效清单', '采纳 AI 处置建议', '提交并留痕'],
    showInPrimaryNav: true,
    tier: 'primary',
    icon: 'Warning',
    cardDesc: '扫描违规、低效处置留痕',
  },
  ontology: {
    key: 'ontology',
    path: '/ontology',
    title: '领域知识库',
    pain: '产品/指标/规则各说各话，异动时关联关系查不到',
    value: '生产知识统一检索与关联图谱，一键进入盯盘、稽核、立项等办单场景',
    howToUse: '盯盘/稽核前查产品与规则关联；管理员可开「专家」维护概念模型',
    steps: ['按业务分类检索', '查看关联与推荐办单', '跳转运营盯盘或合规稽核'],
    showInPrimaryNav: true,
    tier: 'support',
    icon: 'Collection',
    cardDesc: '产品·指标·规则关联可查',
  },
  manual: {
    key: 'manual',
    path: '/user-manual',
    title: '用户使用手册',
    pain: '功能多、流程长，缺少统一操作说明',
    value: '平台概览、模块步骤、演示脚本与常见问题一册掌握',
    howToUse: '新用户上手、客户演示前预习、现场答疑时查阅',
    steps: ['浏览目录定位章节', '按模块查看操作步骤', '使用「跳转演示」进入对应功能'],
    showInPrimaryNav: true,
    tier: 'support',
    icon: 'Reading',
    cardDesc: '操作说明与演示指引',
  },
  config: {
    key: 'config',
    path: '/system-config',
    title: '规则与权限',
    pain: '口径、阈值、风控规则分散在表格与口头约定',
    value: '集中维护数据口径、告警阈值、风控规则与菜单权限，全站生效',
    howToUse: '管理员/数据治理角色使用；业务人员从各模块「口径管理」链入即可',
    steps: ['维护生效口径', '配置告警阈值', '维护风控规则', '分配角色菜单'],
    showInPrimaryNav: false,
    tier: 'advanced',
    icon: 'Setting',
    cardDesc: '口径、阈值、风控规则（管理员）',
  },
}

/** 侧栏与总览场景区仅展示「主入口」+ 一线高频模块 */
export const PRIMARY_MODULE_KEYS = Object.values(MODULE_VALUES)
  .filter((m) => m.showInPrimaryNav && m.tier !== 'advanced')
  .map((m) => m.key)

export function getModuleByPath(path: string): ModuleValueDef | undefined {
  return Object.values(MODULE_VALUES).find((m) => path.startsWith(m.path))
}

export function getModuleByKey(key: string): ModuleValueDef | undefined {
  return MODULE_VALUES[key]
}