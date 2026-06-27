/** 商务化导航：按工作场景分组，降低学习成本 */
import { MODULE_VALUES } from '@/config/moduleValue'

export interface NavItem {
  path: string
  title: string
  icon: string
  key: string
  desc?: string
  /** 解决什么问题（侧栏 tooltip） */
  value?: string
  hidden?: boolean
}

export interface NavGroup {
  id: string
  title: string
  subtitle: string
  items: NavItem[]
}

function itemFromKey(key: string, hidden = false): NavItem {
  const m = MODULE_VALUES[key]
  return {
    path: m.path,
    title: m.title,
    icon: m.icon,
    key: m.key,
    desc: m.cardDesc,
    value: m.value,
    hidden,
  }
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'workbench',
    title: '工作台',
    subtitle: '日常总览与待办',
    items: [itemFromKey('dashboard'), itemFromKey('hub')],
  },
  {
    id: 'business',
    title: '业务办理',
    subtitle: '研·发·营·控',
    items: [
      itemFromKey('market'),
      itemFromKey('initiation'),
      itemFromKey('monitor'),
      itemFromKey('audit'),
    ],
  },
  {
    id: 'support',
    title: '能力与配置',
    subtitle: '知识支撑（管理员项见总览/各模块内链）',
    items: [itemFromKey('ontology'), itemFromKey('manual'), itemFromKey('config', true)],
  },
]

export const ROUTE_TITLES: Record<string, string> = Object.fromEntries(
  Object.values(MODULE_VALUES).map((m) => [m.path, m.title]),
)