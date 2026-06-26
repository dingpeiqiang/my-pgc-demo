<script setup lang="ts">
import { ref } from 'vue'
import { useAiSimulator } from '@/composables/useAiSimulator'
import { formatDateTime } from '@/utils/format'

const visible = defineModel<boolean>('visible', { default: false })
const input = ref('')
const { messages, sending, send } = useAiSimulator()

async function onSend() {
  const t = input.value
  input.value = ''
  await send(t)
}

defineExpose({ open: () => (visible.value = true) })
</script>

<template>
  <el-drawer
    v-model="visible"
    title="AI 智能问答（离线演示）"
    direction="rtl"
    size="420px"
    append-to-body
    :close-on-click-modal="true"
    :close-on-press-escape="true"
  >
    <div class="chat-body">
      <div v-for="(m, i) in messages" :key="i" class="msg" :class="m.role">
        <div class="bubble">{{ m.content }}</div>
        <div class="time">{{ formatDateTime(m.time) }}</div>
      </div>
    </div>
    <template #footer>
      <div class="chat-footer">
        <el-input
          v-model="input"
          type="textarea"
          :rows="2"
          placeholder="输入：口径、告警、立项、0元、图谱…"
          @keydown.enter.ctrl="onSend"
        />
        <el-button type="primary" :loading="sending" @click="onSend">发送</el-button>
      </div>
    </template>
  </el-drawer>
  <el-button
    class="fab"
    type="primary"
    round
    size="large"
    @click="visible = true"
  >
    AI 问答
  </el-button>
</template>

<style scoped lang="scss">
.chat-body {
  flex: 1;
  overflow-y: auto;
  max-height: calc(100vh - 200px);
}

.msg {
  margin-bottom: 12px;

  &.user .bubble {
    background: #e6f4ff;
    margin-left: 24px;
  }

  &.assistant .bubble {
    background: #f5f5f5;
    margin-right: 24px;
  }
}

.bubble {
  padding: 10px 12px;
  border-radius: 8px;
  white-space: pre-wrap;
  line-height: 1.5;
  font-size: 13px;
}

.time {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.chat-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 2000;
  box-shadow: 0 4px 12px rgba(0, 102, 204, 0.35);
}
</style>