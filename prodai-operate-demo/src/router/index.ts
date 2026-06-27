import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '运营总览', menuKey: 'dashboard' },
      },
      {
        path: 'hub',
        name: 'Hub',
        component: () => import('@/views/hub/index.vue'),
        meta: { title: '场景向导', menuKey: 'hub' },
      },
      {
        path: 'market-analysis',
        name: 'MarketAnalysis',
        component: () => import('@/views/market-analysis/index.vue'),
        meta: { title: '市场研判', menuKey: 'market' },
      },
      {
        path: 'product-initiation',
        name: 'ProductInitiation',
        component: () => import('@/views/product-initiation/index.vue'),
        meta: { title: '新品立项', menuKey: 'initiation' },
      },
      {
        path: 'operation-monitor',
        name: 'OperationMonitor',
        component: () => import('@/views/operation-monitor/index.vue'),
        meta: { title: '运营盯盘', menuKey: 'monitor' },
      },
      {
        path: 'risk-audit',
        name: 'RiskAudit',
        component: () => import('@/views/risk-audit/index.vue'),
        meta: { title: '合规稽核', menuKey: 'audit' },
      },
      {
        path: 'ontology',
        name: 'Ontology',
        component: () => import('@/views/ontology/index.vue'),
        meta: { title: '领域知识库', menuKey: 'ontology' },
      },
      {
        path: 'system-config',
        name: 'SystemConfig',
        component: () => import('@/views/system-config/index.vue'),
        meta: { title: '规则与权限', menuKey: 'config' },
      },
      {
        path: 'user-manual',
        name: 'UserManual',
        component: () => import('@/views/user-manual/index.vue'),
        meta: { title: '用户使用手册', menuKey: 'manual' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.afterEach((to) => {
  const title = (to.meta.title as string) || '产商品运营智能工作台'
  document.title = `${title} - 产商品运营智能工作台`
})

export default router