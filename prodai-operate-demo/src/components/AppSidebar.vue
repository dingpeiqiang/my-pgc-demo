<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { NAV_GROUPS } from '@/config/navigation'

const route = useRoute()
const router = useRouter()
const app = useAppStore()

const activePath = computed(() => {
  const p = route.path
  for (const g of NAV_GROUPS) {
    const hit = g.items.find((m) => p.startsWith(m.path))
    if (hit) return hit.path
  }
  return '/dashboard'
})

function go(path: string) {
  router.push(path)
}
</script>

<template>
  <aside class="sidebar" :class="{ collapsed: app.sidebarCollapsed }">
    <div class="toggle" @click="app.toggleSidebar">
      <el-icon><Fold v-if="!app.sidebarCollapsed" /><Expand v-else /></el-icon>
    </div>
    <el-menu
      :default-active="activePath"
      :collapse="app.sidebarCollapsed"
      background-color="#001529"
      text-color="rgba(255,255,255,0.75)"
      active-text-color="#fff"
      class="menu"
    >
      <template v-for="group in NAV_GROUPS" :key="group.id">
        <el-menu-item-group v-if="!app.sidebarCollapsed">
          <template #title>
            <span class="group-title">{{ group.title }}</span>
            <span class="group-sub">{{ group.subtitle }}</span>
          </template>
          <el-menu-item
            v-for="m in group.items.filter((i) => !i.hidden)"
            :key="m.path"
            :index="m.path"
            @click="go(m.path)"
          >
            <el-icon><component :is="m.icon" /></el-icon>
            <template #title>
              <el-tooltip
                v-if="m.value"
                :content="`价值：${m.value}`"
                placement="right"
                :show-after="400"
              >
                <span class="menu-title">{{ m.title }}</span>
              </el-tooltip>
              <span v-else class="menu-title">{{ m.title }}</span>
            </template>
          </el-menu-item>
        </el-menu-item-group>
        <template v-else>
          <el-menu-item
            v-for="m in group.items.filter((i) => !i.hidden)"
            :key="m.path"
            :index="m.path"
            @click="go(m.path)"
          >
            <el-icon><component :is="m.icon" /></el-icon>
            <template #title>{{ m.title }}</template>
          </el-menu-item>
        </template>
      </template>
    </el-menu>
  </aside>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables.scss' as *;

.sidebar {
  width: $sidebar-width;
  background: #001529;
  flex-shrink: 0;
  transition: width 0.2s;
  display: flex;
  flex-direction: column;

  &.collapsed {
    width: $sidebar-collapsed;
  }
}

.toggle {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: pointer;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.menu {
  border-right: none;
  flex: 1;
  overflow-y: auto;
}

:deep(.el-menu-item-group__title) {
  padding: 12px 16px 4px !important;
  line-height: 1.3;
}

.group-title {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  font-weight: 600;
}

.group-sub {
  display: block;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.28);
  font-weight: normal;
}
</style>