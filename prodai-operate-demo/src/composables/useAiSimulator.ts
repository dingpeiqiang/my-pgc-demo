import { ref } from 'vue'
import { useConfigStore } from '@/stores/config'
import alerts from '@/mock/alerts.json'
import ontologySummaries from '@/mock/ontology/summaries.json'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  time: string
}

const KEYWORD_REPLIES: { keys: string[]; reply: (input: string) => string }[] = [
  {
    keys: ['口径', '数据口径', '统一口径'],
    reply: () => {
      const config = useConfigStore()
      const c = config.enabledCaliber
      return `【数据口径】\n当前启用：${c?.name ?? '省市场部 2024 统一口径'} ${c?.version ?? 'v1.0'}\n适用指标：营收转化率、用户规模、流失率、渗透率等核心运营指标。\n可在「系统配置 → 数据口径」中切换启用版本。`
    },
  },
  {
    keys: ['0元', '零元', '零资费'],
    reply: () =>
      `【风控规则 R-ZERO-001】\n触发条件：资费模式含「0元」或等价免费策略。\n风险等级：高\n处置建议：限投/专项稽核/下线评估；请前往「风控智能稽核」发起 0 元资费专项扫描。`,
  },
  {
    keys: ['异动', '告警', '监控'],
    reply: () =>
      `【运营监控指引】\n1. 打开「产商品运营实时监控平台」\n2. 按产品/地市筛选，查看高/中/低危告警列表\n3. 点击告警行展开下钻（全省→地市→渠道→客群）\n4. 使用「AI 智能排查」获取根因与策略，可「加入待办」同步首页。`,
  },
  {
    keys: ['立项', '新品', '可研'],
    reply: () =>
      `【智能立项五步法】\n① 需求要素拆解（自动补全渠道、生命周期）\n② 全域数据拉取（约 2s 模拟）\n③ 市场可行性校验（风险红黄绿）\n④ 立项报告生成\n⑤ 审批流转提交\n路径：产品需求智能立项工作台。`,
  },
  {
    keys: ['低效', '沉淀'],
    reply: () =>
      `【低效产品治理】\n稽核页展示低效 TOP10 与 ROI 测算；规则来自本体「风险-低效」关联。\n建议：优化资费结构 → 限投渠道 → 评估下线。入口：风控智能稽核管理中心。`,
  },
  {
    keys: ['图谱', '本体', '知识'],
    reply: () =>
      `【知识本体】五大实体：产品、指标、用户、规则、风险；边表示关联与规则约束。\n各业务模块调用会写入右侧「调用日志」。可在图谱页搜索实体 ID 或关键词定位。`,
  },
]

function fuzzyMatch(input: string, keys: string[]): boolean {
  const lower = input.toLowerCase()
  return keys.some((k) => lower.includes(k.toLowerCase()))
}

export function useAiSimulator() {
  const messages = ref<ChatMessage[]>([
    {
      role: 'assistant',
      content: '您好，我是产商品运营智能助手（离线演示）。可咨询：数据口径、告警异动、立项流程、0元风控、低效产品、产品与规则关联等。',
      time: new Date().toISOString(),
    },
  ])
  const sending = ref(false)

  async function send(userText: string): Promise<void> {
    const text = userText.trim()
    if (!text) return
    messages.value.push({ role: 'user', content: text, time: new Date().toISOString() })
    sending.value = true
    await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800))

    let reply = ''
    for (const item of KEYWORD_REPLIES) {
      if (fuzzyMatch(text, item.keys)) {
        reply = item.reply(text)
        break
      }
    }
    if (!reply) {
      const alertHint = (alerts as { id: string; productName: string }[])[0]
      const summary =
        ontologySummaries[Math.floor(Math.random() * ontologySummaries.length)] ??
        '产品-指标-规则关联已就绪。'
      reply = `离线演示模式下，已为您关联本体知识：${summary}\n\n相关演示数据示例：告警 ${alertHint?.id ?? 'A001'}（${alertHint?.productName ?? '5G套餐'}）。如需具体操作，请说明「口径」「立项」「告警」等关键词。`
    }

    messages.value.push({ role: 'assistant', content: reply, time: new Date().toISOString() })
    sending.value = false
  }

  function getAlertDiagnosis(alertId: string): string {
    const a = (alerts as { id: string; aiDiagnosis: { rootCause: string; risk: string; suggestion: string } }[]).find(
      (x) => x.id === alertId,
    )
    if (!a) return '未找到该告警的离线归因数据。'
    const d = a.aiDiagnosis
    return `【根因分析】\n${d.rootCause}\n\n【风险判定】\n${d.risk}\n\n【优化策略】\n${d.suggestion}`
  }

  return { messages, sending, send, getAlertDiagnosis }
}