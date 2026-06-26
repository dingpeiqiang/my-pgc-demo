import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const displayName = ref('张明')
  const orgName = ref('省市场部')
  const unreadMessages = ref(3)

  function logout() {
    return '已退出登录'
  }

  return { displayName, orgName, unreadMessages, logout }
})