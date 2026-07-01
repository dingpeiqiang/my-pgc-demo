<script setup>
defineProps({
  productCount: { type: Number, default: 0 },
})
defineEmits(['open-product-list'])
</script>

<template>
  <header class="header">
    <div class="header-title">
      <div class="icon" aria-hidden="true">
        <i class="fa-solid fa-microchip" />
      </div>
      <div class="title-block">
        <h1>产品智能配置助手</h1>
        <span class="subtitle">AI 驱动的资费配置工作台</span>
      </div>
    </div>
    <div class="header-actions">
      <button type="button" class="header-btn" @click="$emit('open-product-list')">
        <i class="fa-solid fa-list" />
        商品列表
        <span class="badge">{{ productCount }}</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.header {
  background: var(--header-gradient);
  color: white;
  padding: 14px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: var(--shadow-md);
  flex-shrink: 0;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 14px;
}

.icon {
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(8px);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.title-block h1 {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.subtitle {
  font-size: 0.75rem;
  opacity: 0.85;
  font-weight: 400;
}

.header-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: white;
  padding: 9px 16px;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 500;
  transition: var(--transition);
}

.header-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateY(-1px);
}

.badge {
  background: rgba(255, 255, 255, 0.25);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
</style>