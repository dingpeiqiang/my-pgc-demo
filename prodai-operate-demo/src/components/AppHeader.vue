<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const user = useUserStore()

function openManual() {
  router.push('/user-manual')
}

function onLogout() {
  ElMessage.success(user.logout())
}
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <div class="logo-row">
        <span class="logo cmcc">中国移动</span>
        <span class="divider" />
        <span class="logo sitech">思特奇</span>
      </div>
      <h1 class="sys-name">产商品运营智能工作台</h1>
    </div>
    <div class="actions">
      <el-button link type="primary" @click="openManual">
        <el-icon><Reading /></el-icon>
        使用手册
      </el-button>
      <el-badge :value="user.unreadMessages" :max="99" class="bell">
        <el-button circle><el-icon><Bell /></el-icon></el-button>
      </el-badge>
      <span class="user">{{ user.displayName }}｜{{ user.orgName }}</span>
      <el-button link type="primary" @click="onLogout">退出</el-button>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables.scss' as *;

.app-header {
  height: $header-height;
  background: #fff;
  border-bottom: 1px solid #e8e8e8;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
}

.logo.cmcc {
  color: $color-primary;
}

.logo.sitech {
  color: #333;
}

.divider {
  width: 1px;
  height: 14px;
  background: #d9d9d9;
}

.sys-name {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: $color-text;
}

.actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user {
  color: $color-text-secondary;
  font-size: 13px;
}
</style>