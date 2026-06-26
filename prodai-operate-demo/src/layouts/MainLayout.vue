<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import AiChatDrawer from '@/components/AiChatDrawer.vue'
import { ref } from 'vue'

const aiVisible = ref(false)
</script>

<template>
  <div class="main-layout">
    <AppHeader />
    <div class="body">
      <AppSidebar />
      <main class="content">
        <router-view />
        <footer class="footer">省市场部产商品运营智能化升级项目</footer>
      </main>
    </div>
    <AiChatDrawer v-model:visible="aiVisible" />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/variables.scss' as *;

.main-layout {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.content {
  flex: 1;
  overflow: auto;
  padding: 20px 24px;
  background: $color-bg;
  display: flex;
  flex-direction: column;
}

.footer {
  margin-top: 24px;
  text-align: center;
  color: #999;
  font-size: 12px;
  padding-bottom: 8px;
}
</style>