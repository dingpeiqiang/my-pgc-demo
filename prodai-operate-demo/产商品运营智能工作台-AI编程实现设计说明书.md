# 产商品运营智能工作台 — AI 编程实现设计说明书

> **文档用途**：供 AI 辅助编程与人工开发直接落地的唯一技术设计源。  
> **原型形态**：纯前端离线可运行（Vue 3 + Vite + ECharts + 本地 Mock + localStorage）。  
> **版本**：v1.0 | 基于《可体验式原型设计方案（离线体验增强版）》优化完善。

---

## 文档修订说明

| 相对原方案新增/强化内容 |
| --- |
| 技术栈与工程目录规范 |
| 路由、Query 参数、页面 ID 枚举 |
| Pinia 状态域与 localStorage 键名约定 |
| TypeScript 核心数据模型（可直接建 `types/`） |
| Mock 数据文件拆分与字段清单 |
| 全局布局与可复用组件清单 |
| AI 离线模拟引擎（匹配规则与输出模板） |
| 系统配置页完整布局与 CRUD 交互 |
| 跨页面业务闭环（待办/告警/任务 ID） |
| 分阶段 AI 编程任务清单与验收标准 |

---

## 一、项目概述

### 1.1 项目定位

依托**产品市场运营知识本体图谱 + 大模型（离线模拟）**，面向中国移动省市场部、地市分公司运营人员，覆盖 **市场研究 → 新品立项 → 运营监控 → 风控稽核 → 产品优化** 全链路，解决四大痛点，实现运营提效、风控加固、智能决策。

### 1.2 目标角色

- 省市场部运营人员  
- 各地市产商品运营专员  

### 1.3 四大业务痛点与模块映射

| 痛点 | 描述 | 一级菜单 | 路由 path |
| --- | --- | --- | --- |
| P1 | 数据分散、口径不统一 | 市场智能分析中心 | `/market-analysis` |
| P2 | 人工依赖高、决策链长 | 产品需求智能立项工作台 | `/product-initiation` |
| P3 | 异动溯源滞后、查数低效 | 产商品运营实时监控平台 | `/operation-monitor` |
| P4 | 人工抽检漏判、低效产品沉淀 | 风控智能稽核管理中心 | `/risk-audit` |

### 1.4 交付物

1. 可 `npm run build` 后静态部署或 `npm run dev` 本地打开的离线前端工程  
2. 本文档（功能 + 交互 + 数据 + 工程规范）  
3. （可选）客户体验操作手册（演示脚本见第九章）  

### 1.5 非功能约束（必须遵守）

- **禁止**真实 HTTP 请求；所有“拉取/扫描/生成”均为本地延时 + Mock 数据。  
- **必须**支持浏览器刷新后：筛选条件、表单草稿、待办状态、配置项从 localStorage 恢复。  
- **必须**支持路由前进/后退；深链携带 `query` 定位告警/任务。  
- 推荐分辨率：**1920×1080** 为主，**1366×768** 可横向滚动或栅格折行，不得布局崩溃。

---

## 二、技术架构与工程规范

### 2.1 技术栈（建议锁定版本）

| 类别 | 选型 | 说明 |
| --- | --- | --- |
| 框架 | Vue 3.4+（Composition API + `<script setup>`） | 全项目统一 |
| 构建 | Vite 5+ | 离线包可 `base: './'` 便于 file 协议或内网静态服 |
| 路由 | Vue Router 4 | History 或 Hash（离线演示推荐 **Hash**：`createWebHashHistory`） |
| 状态 | Pinia 2 | 全局待办、配置、用户会话、跨页告警上下文 |
| UI | Element Plus 2 或 Ant Design Vue 4（二选一，全项目统一） | 政企表格、表单、抽屉、Message |
| 图表 | ECharts 5 + vue-echarts | 折线、柱状、饼图、热力（地图可用简化矩阵热力） |
| 图谱 | @antv/g6 或 relation-graph（二选一） | 知识本体页 |
| 样式 | SCSS + CSS Variables | 主题色见第十一章 |
| 工具 | dayjs、lodash-es（按需） | 时间轴、深拷贝 |
| 持久化 | localStorage（JSON） | 见 2.4 |

### 2.2 推荐目录结构

```text
prodai-operate-demo/
├── public/
│   └── logos/                 # 移动、思特奇 LOGO
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── router/
│   │   └── index.ts           # 路由表 + 路由守卫（可选：记录 lastVisit）
│   ├── stores/
│   │   ├── app.ts             # 侧栏折叠、全局 loading
│   │   ├── user.ts            # 演示账号、消息未读数
│   │   ├── todo.ts            # 待办 CRUD、与首页/监控/稽核同步
│   │   ├── alert.ts           # 告警列表、选中告警、AI 归因缓存
│   │   ├── config.ts          # 口径/阈值/规则/权限（可编辑并持久化）
│   │   └── ontology.ts        # 图谱选中节点、调用日志追加
│   ├── layouts/
│   │   └── MainLayout.vue     # 顶栏 + 侧栏 + RouterView + 全局 AI 悬浮钮
│   ├── views/                 # 7 个一级页面（见 2.3）
│   ├── components/            # 见第五章组件清单
│   ├── composables/
│   │   ├── useSimulatedLoading.ts   # 1~3s 进度条
│   │   ├── useAiSimulator.ts        # AI 问答/报告/归因
│   │   └── usePersistFilters.ts     # 筛选条件持久化
│   ├── mock/                  # 静态 JSON/TS 模块（见第七章）
│   ├── services/              # 仅封装“读 mock + 写 store”，无 fetch
│   ├── types/                 # 见第六章
│   ├── utils/
│   │   ├── storage.ts         # localStorage 封装
│   │   └── format.ts
│   └── assets/styles/
│       ├── variables.scss
│       └── global.scss
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### 2.3 路由表（实现时必须一致）

| name | path | 组件 | 默认 query 示例 |
| --- | --- | --- | --- |
| Dashboard | `/` 或 `/dashboard` | `views/dashboard/index.vue` | — |
| MarketAnalysis | `/market-analysis` | `views/market-analysis/index.vue` | `period=30d&city=all` |
| ProductInitiation | `/product-initiation` | `views/product-initiation/index.vue` | `step=1` |
| OperationMonitor | `/operation-monitor` | `views/operation-monitor/index.vue` | `alertId=A001&drill=province` |
| RiskAudit | `/risk-audit` | `views/risk-audit/index.vue` | `taskId=T001` |
| Ontology | `/ontology` | `views/ontology/index.vue` | `entityId=PROD_001` |
| SystemConfig | `/system-config` | `views/system-config/index.vue` | `tab=caliber` |

**侧栏菜单顺序**：与上表 1~7 一致；高亮规则：`route.path` 前缀匹配。

**跨页跳转约定**：

- 首页告警 → `/operation-monitor?alertId={id}`  
- 首页待办 → 根据 `todo.targetRoute` + `todo.targetQuery` 跳转  
- 监控页「加入待办」→ 写入 `todo` store，首页右侧列表即时可见（同会话）  

### 2.4 localStorage 键名约定

| Key | 内容 | 说明 |
| --- | --- | --- |
| `po_demo_filters_{pageId}` | 各页筛选 JSON | pageId: dashboard/market/... |
| `po_demo_initiation_draft` | 立项表单草稿 |  |
| `po_demo_todos` | 待办数组 | 与 store 双向同步 |
| `po_demo_config` | 系统配置快照 | 口径、阈值、规则、角色 |
| `po_demo_disposed_alerts` | 已处理告警 id 列表 | 可选 |
| `po_demo_audit_tasks` | 稽核任务状态 | 扫描进度、处置结果 |

---

## 三、全局布局与公共能力

### 3.1 MainLayout 结构

1. **顶栏（高度 56~64px）**  
   - 左：中国移动 LOGO + 思特奇 LOGO + 系统名「产商品运营智能工作台」  
   - 右：消息铃铛（未读角标）、用户「演示账号｜省市场部」、退出（演示可 toast「离线演示无需退出」）  

2. **左侧导航（宽度 220px，可折叠至 64px）**  
   - 7 个一级菜单 + 图标  

3. **主内容区**  
   - `padding: 16~24px`，背景 `#F5F7FA`  

4. **页脚（可选）**  
   - 文案：「省市场部产商品运营智能化升级项目」  

5. **全局悬浮：AI 智能问答**  
   - 固定右下角，`z-index: 2000`  
   - 抽屉或对话框：消息列表 + 输入框 + 发送  

### 3.2 全局 AI 智能问答（离线）

- **交互**：发送 → 按钮 loading 1~2s → 流式或一次性输出（推荐一次性，实现简单）  
- **匹配逻辑**（`useAiSimulator`）：  
  1. 精确关键词表（见 8.1）  
  2. 模糊包含匹配（优先级次之）  
  3. 兜底：「离线演示模式下，已为您关联本体知识：…」+ 随机一条本体摘要  

### 3.3 统一加载与按钮态

- `useSimulatedLoading(durationMs, onProgress?)`  
- 加载中：主按钮 `disabled` + `loading`  
- AI 类操作默认 **3000ms**，数据拉取 **2000ms**，稽核扫描 **2500~4000ms**（进度 0→100 线性或分步）

### 3.4 弹窗规范

- `append-to-body`、`close-on-click-modal`、`close-on-press-escape`  
- 打开时 `document.body.style.overflow = 'hidden'`（关闭恢复）  

---

## 四、分页面详细设计（布局 + 交互 + 数据绑定）

### 4.1 首页｜智能运营驾驶舱

**路由**：`/dashboard`

#### 布局区块

| 区块 | 内容 |
| --- | --- |
| 场景卡片×4 | 市场分析 / 新品立项 / 运营监控 / 风控稽核；图标+一句话价值 |
| 指标卡片×5 | 在营产品总数、营收转化率、业务流失率、高危告警数、低效产品数；较昨日环比（Mock） |
| 趋势图 | 近 30 天「运营效率指数」折线（双 Y 可选：效率 + 告警数） |
| 右侧 | 待办列表（Top 8）+ 本体快捷检索（输入跳图谱并带 `keyword`） |
| 告警条 | 顶部或卡片下方红色条目 1~3 条，点击开诊断弹窗 |

#### 交互清单（验收）

| ID | 行为 | 实现要点 |
| --- | --- | --- |
| D-01 | 场景卡片跳转 | `router.push` 对应 path |
| D-02 | 告警弹窗 | 读 `mock/alerts.json` 中 `aiDiagnosis` |
| D-03 | 一键下钻监控 | 弹窗按钮 → `/operation-monitor?alertId=` |
| D-04 | 待办点击 | `todo.link` 跳转并注入 query |
| D-05 | 指标微动效 | 定时 ±0.1% 随机波动，不影响存储 |
| D-06 | 本体检索 | `/ontology?keyword=xxx` 并触发检索 |

#### 数据依赖

- `mock/dashboard/kpi.json`  
- `mock/dashboard/trend30d.json`  
- `stores/todo`（合并 mock 初始 + 用户新增）  
- `mock/alerts.json`（首页展示 subset）

---

### 4.2 市场智能分析中心（P1）

**路由**：`/market-analysis`

#### 布局

- **筛选条**：统计周期（7d/30d/90d/12m）、地市（全省+11地市 Mock）、产品类型、**官方标准数据口径**（下拉单选，默认「省市场部 2024 统一口径 v1.0」）  
- **左侧 240px**：数据源勾选（内部/竞品/政策）+「数据口径标准化对齐」  
- **中间**：竞品对标柱状、区域渗透率热力、用户偏好饼图  
- **右侧 360px**：NL 输入 +「一键生成市场分析报告」+ 报告预览区  
- **底部抽屉**：指标血缘（点击图表 series 触发）

#### 交互清单

| ID | 行为 | 要点 |
| --- | --- | --- |
| M-01 | 筛选联动 | 组合 key 映射到 `mock/market/datasets/{key}.json` |
| M-02 | 口径对齐 | 进度条弹窗 → 展示 `alignmentLog` 列表 |
| M-03 | 报告生成 | 3s loading → 按模板 id 渲染 Markdown/HTML |
| M-04 | 模拟 PDF 下载 | `Message.success` + 可选生成 Blob 文本文件 |
| M-05 | 血缘抽屉 | `mock/market/lineage/{metricCode}.json` |

---

### 4.3 产品需求智能立项工作台（P2）

**路由**：`/product-initiation`

#### 布局

- **步骤条**（5 步）：拆解 → 拉取 → 校验 → 报告 → 审批  
- **左栏表单**：productType, targetCities[], feeModel, targetSegment, expectedRevenue（万元）  
- **中栏**：可行性面板（历史同类产品、区域容量、竞品、**风险灯**）  
- **右栏**：可研报告预览（可编辑 textarea 或富文本简化版）  
- **底部**：历史案例表格（3~5 条）

#### 表单校验规则

- 必填：产品类型、至少 1 个地市、资费模式、预期营收 > 0  
- 「需求要素拆解」：自动填充 `channels`、`lifecycle` 等默认字段  

#### 风险评级规则（本地）

| 条件 | 等级 |
| --- | --- |
| 资费模式含「0元」 | 高（红） |
| 预期营收/容量比低于阈值 | 中（黄） |
| 其余 | 低（绿） |

阈值来自 `config` store 中 `riskRules`。

#### 交互清单

| ID | 行为 |
| --- | --- |
| I-01 | 步骤条随操作前进，可点击已完成步骤回看 |
| I-02 | 拉取数据 2s 模拟 |
| I-03 | 生成报告 + 提交审批弹窗（审批人 Mock 列表） |
| I-04 | 案例弹窗详情 |

---

### 4.4 产商品运营实时监控平台（P3）

**路由**：`/operation-monitor`

#### 布局

- **顶栏**：指标搜索（本地 filter）、产品/地市筛选、告警规则快捷入口（跳系统配置 tab=threshold）  
- **驾驶舱**：营收、转化率、用户规模（折线+卡片）  
- **告警列表**：高/中/低 Tag，字段：指标名、幅度、时间、产品、地市  
- **下钻面板**：面包屑 全省 → 地市 → 渠道 → 客群  
- **AI 归因侧栏**：根因、风险、策略（打字机效果可选）

#### 下钻数据结构

```text
drillLevel: 'province' | 'city' | 'channel' | 'segment'
drillStack: { level, code, name }[]
```

每深入一层，图表切换为 `mock/monitor/drill/{alertId}/{level}.json`。

#### 交互清单

| ID | 行为 |
| --- | --- |
| O-01 | 周期切换刷新图表与告警 |
| O-02 | 点击告警展开下钻 |
| O-03 | AI 排查 2~3s → 弹窗或侧栏输出 |
| O-04 | 加入待办 → `todoStore.add` + 持久化 |
| O-05 | 从首页带 `alertId` 自动选中并滚动到行 |

---

### 4.5 风控智能稽核管理中心（P4）

**路由**：`/risk-audit`

#### 布局

- **上左**：任务列表（周期任务 + 专项任务新建）  
- **上右**：规则摘要（只读，编辑跳配置页）  
- **中部**：通过率环形图 + 违规清单表格 + 低效 TOP10  
- **下**：AI 诊断 + 人工处置表单（意见、处置类型：优化/限投/下线）

#### 专项稽核流程状态机

```text
draft → scanning → completed → disposed
```

扫描进度：`requestAnimationFrame` 或 `setInterval` 更新 0~100。

#### 交互清单

| ID | 行为 |
| --- | --- |
| R-01 | 新建 0 元资费专项并启动扫描 |
| R-02 | 完成后加载违规清单 |
| R-03 | 选中产品 → ROI 测算面板 + AI 建议 |
| R-04 | 提交处置 → 更新行状态 + 全局 KPI |
| R-05 | 效率对比图（自动 vs 人工） |

---

### 4.6 知识本体图谱中心

**路由**：`/ontology`

#### 布局

- 顶：搜索 + 实体类型筛选（产品/指标/用户/规则/风险）  
- 中：图谱画布（≥30 节点演示子图，可扩展）  
- 左：节点属性  
- 右：调用日志（各模块写入 `ontologyStore.appendLog`）

#### 交互

| ID | 行为 |
| --- | --- |
| K-01 | 拖拽、缩放 |
| K-02 | 点击节点高亮 1-hop 邻居 |
| K-03 | 点击边 → 规则弹窗 |
| K-04 | 搜索定位 `focusItemById` |

**数据**：`mock/ontology/graph.json`（nodes + edges + rulesOnEdge）

---

### 4.7 系统配置管理

**路由**：`/system-config`

#### Tab 结构（必须实现）

| Tab key | 名称 | 功能 |
| --- | --- | --- |
| caliber | 数据口径 | 表格：口径名称、版本、字段定义、启用；增删改；启用唯一 |
| threshold | 告警阈值 | 指标、运算符、阈值、等级；保存后监控页告警计算用同一套 |
| riskRule | 风控规则 | 规则编码、名称、条件表达式（展示型）、处置建议、启用 |
| role | 角色权限 | 角色名、菜单权限 checkbox 树（演示即可） |

#### 交互

- 保存 → `configStore.save()` + `localStorage` + `ElMessage.success('配置保存成功')`  
- 启用/禁用切换即时影响：立项风险灯、监控告警条数（通过 computed 重算 Mock 或 filter）

---

## 五、可复用组件清单

| 组件名 | 职责 |
| --- | --- |
| `AppHeader` | 顶栏 LOGO、用户、消息 |
| `AppSidebar` | 菜单与折叠 |
| `SceneCard` | 首页场景入口 |
| `KpiCard` | 指标卡片+环比 |
| `TrendLineChart` | 封装的折线图 |
| `AlertLevelTag` | 高/中/低危样式 |
| `SimulatedProgressDialog` | 口径对齐/扫描进度 |
| `AiChatDrawer` | 全局 AI 对话 |
| `AiTypingPanel` | 归因打字机展示 |
| `MetricLineageDrawer` | 血缘 |
| `DrillBreadcrumb` | 下钻面包屑 |
| `RiskLight` | 红黄牌 |
| `InitiationStepBar` | 立项步骤 |
| `OntologyGraph` | 图谱容器 |
| `ReportPreview` | 报告预览 |
| `TodoListWidget` | 待办列表 |

---

## 六、TypeScript 核心类型（`src/types/`）

```typescript
/** 待办 */
export interface TodoItem {
  id: string;
  title: string;
  type: 'audit' | 'alert' | 'initiation';
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'done';
  createdAt: string;
  targetRoute: string;
  targetQuery?: Record<string, string>;
}

/** 告警 */
export interface AlertItem {
  id: string;
  level: 'high' | 'medium' | 'low';
  metricName: string;
  productId: string;
  productName: string;
  cityCode: string;
  changeRate: number;
  occurredAt: string;
  aiDiagnosis: {
    rootCause: string;
    risk: string;
    suggestion: string;
  };
}

/** 立项表单 */
export interface InitiationForm {
  productType: string;
  targetCities: string[];
  feeModel: string;
  targetSegment: string;
  expectedRevenue: number;
  channels?: string[];
  lifecycle?: string;
}

/** 稽核任务 */
export interface AuditTask {
  id: string;
  name: string;
  type: 'periodic' | 'special';
  specialType?: 'zero_fee' | 'low_price';
  status: 'draft' | 'scanning' | 'completed' | 'disposed';
  progress: number;
  resultSummary?: { passRate: number; violationCount: number };
}

/** 本体节点 */
export interface OntologyNode {
  id: string;
  label: string;
  category: 'product' | 'metric' | 'user' | 'rule' | 'risk';
  properties: Record<string, string | number>;
}

/** 数据口径 */
export interface DataCaliber {
  id: string;
  name: string;
  version: string;
  definition: string;
  enabled: boolean;
}

/** 风险规则 */
export interface RiskRuleConfig {
  id: string;
  code: string;
  name: string;
  conditionDesc: string;
  level: 'high' | 'medium' | 'low';
  actionSuggestion: string;
  enabled: boolean;
}
```

---

## 七、Mock 数据规范

### 7.1 文件组织

```text
mock/
├── org/cities.json
├── products/catalog.json
├── dashboard/kpi.json, trend30d.json
├── alerts.json
├── todos.initial.json
├── market/
│   ├── datasets/index.json          # 筛选组合 → 文件 key
│   ├── datasets/30d_all_flow.json
│   ├── reports/templates.json
│   └── lineage/REVENUE_RATE.json
├── initiation/
│   ├── cases.json
│   └── feasibility/{productType}.json
├── monitor/
│   ├── periods/{7d|30d}.json
│   └── drill/{alertId}/{level}.json
├── audit/
│   ├── violations.json
│   ├── inefficient-top.json
│   └── efficiency-compare.json
├── ontology/graph.json
└── config/default-config.json       # 首次加载合并进 configStore
```

### 7.2 口径与一致性

- 同一 `productId` 在各文件中 `productName`、地市编码一致。  
- 告警 `alertId=A001` 在下钻、AI 归因、首页条目中 **同一对象**。  
- 地市编码示例：`370100` 济南，`370200` 青岛（可 fictitious 但需全库统一）。

### 7.3 初始演示数据量建议

| 实体 | 数量 |
| --- | --- |
| 产品 | ≥20 |
| 地市 | 全省 + 10 |
| 告警 | ≥15（高 3 / 中 5 / 低 7） |
| 待办 | ≥6 |
| 图谱节点 | ≥35 |
| 历史立项案例 | ≥5 |

---

## 八、AI 离线模拟引擎

### 8.1 全局问答关键词表（示例，可扩展）

| 用户输入包含 | 回复要点 |
| --- | --- |
| 口径 | 当前启用口径名称、版本、适用指标范围 |
| 0元 / 零元 | 风控规则 R-ZERO-001、处置建议 |
| 异动 / 告警 | 指引到监控页操作步骤 |
| 立项 | 五步骤说明 |
| 低效产品 | TOP 规则与稽核入口 |
| 图谱 / 本体 | 五大实体关系一句话 |

### 8.2 场景模板 ID

| templateId | 场景 |
| --- | --- |
| `MARKET_REPORT_STD` | 市场分析报告 |
| `INITiation_FEASIBILITY` | 立项可研 |
| `ALERT_ROOT_CAUSE_{alertId}` | 归因（优先读 alert 对象） |
| `AUDIT_DISPOSE_{productId}` | 处置建议 |

### 8.3 输出格式

- 标题 + 分段小标题 + 列表；禁止空洞废话；数字引用 Mock 中真实字段。

---

## 九、标准演示脚本（客户离线体验）

顺序：**首页 → 市场分析 → 立项 → 监控溯源 → 风控稽核 → 本体 → 首页收尾**  

每步 3~5 分钟，强调：**无网络、数据口径统一、AI 辅助决策、闭环待办**。

---

## 十、分阶段 AI 编程任务与验收

### Phase 0 — 工程脚手架

- [ ] Vite + Vue3 + TS + Router + Pinia + UI 库 + ECharts  
- [ ] MainLayout + 7 路由空页面  
- [ ] 主题变量、LOGO 占位  
**验收**：`npm run dev` 可切换 7 页，侧栏高亮正确。

### Phase 1 — 数据与状态底座

- [ ] `types/` + `mock/` 默认 config + cities + products  
- [ ] `storage.ts` + config/todo/alert stores  
**验收**：刷新后 config 与 todo 不丢失。

### Phase 2 — 首页 + 全局 AI

- [ ] Dashboard 全部区块 + 跳转 + 告警弹窗  
- [ ] AiChatDrawer + 关键词匹配  
**验收**：D-01~D-06 通过。

### Phase 3 — 市场分析 + 立项

- [ ] M-01~M-05、I-01~I-04  
**验收**：筛选联动无报错，报告可生成。

### Phase 4 — 监控 + 稽核闭环

- [ ] O-01~O-05、R-01~R-05、待办联动  
**验收**：首页待办与监控添加一致。

### Phase 5 — 图谱 + 系统配置

- [ ] K-01~K-04、Config 四 Tab CRUD  
**验收**：改阈值后监控告警列表有可见变化（逻辑或数量）。

### Phase 6 —  polish

- [ ] 加载态、空态、ESC 关窗、Hash 路由、`base:'./'` 构建  
**验收**：`npm run build` 后离线打开 `dist/index.html` 可演示（Hash 模式）。

---

## 十一、视觉与主题 Token

```scss
// variables.scss
$color-primary: #0066CC;      // 中国移动蓝
$color-success: #52C41A;
$color-warning: #FA8C16;
$color-danger:  #F5222D;
$color-text:    #262626;
$color-bg:      #F5F7FA;
$radius-card:   8px;
$shadow-card:   0 2px 8px rgba(0,0,0,0.08);
```

- 图表主色序列：`#0066CC`, `#52C41A`, `#FA8C16`, `#722ED1`, `#13C2C2`  
- 卡片标题 16px 加粗，正文 14px。

---

## 十二、四大痛点闭环逻辑（业务叙事）

```mermaid
flowchart LR
  A[市场分析统一口径] --> B[立项风险前置]
  B --> C[产品上市监控]
  C --> D{指标异动?}
  D -->|是| E[AI归因+待办]
  E --> F[风控稽核]
  F --> G[处置/优化]
  G --> C
  H[(知识本体)] --> A
  H --> B
  H --> E
  H --> F
```

---

## 附录 A：页面 7 系统配置 — 字段级表格列

**数据口径**：名称 | 版本 | 指标范围 | 定义说明 | 状态 | 操作  
**告警阈值**：指标编码 | 指标名称 | 条件 | 阈值 | 告警等级 | 操作  
**风控规则**：规则编码 | 规则名称 | 触发条件说明 | 风险等级 | 处置建议 | 启用 | 操作  
**角色权限**：角色 | 描述 | 菜单权限 | 操作  

---

## 附录 B：首页待办与 Mock 初始示例

```json
{
  "id": "TODO-001",
  "title": "【高危】济南地市 5G 套餐转化率异动排查",
  "type": "alert",
  "priority": "high",
  "status": "pending",
  "createdAt": "2026-06-25T09:30:00",
  "targetRoute": "/operation-monitor",
  "targetQuery": { "alertId": "A001" }
}
```

---

## 附录 C：给 AI 编程助手的执行提示（Prompt 片段）

实现时请严格遵循：

1. 路由 path 与本文 **2.3** 一致。  
2. 所有异步操作用 **composables 模拟延时**，禁止 `fetch/axios`。  
3. 跨页状态走 **Pinia + localStorage**。  
4. 每个页面完成对应 **交互 ID** 验收表。  
5. UI 文案使用中文政企表述，避免英文占位。  

---

*文档结束 — 可直接作为后续 AI 分 Phase 生成代码的唯一设计输入。*