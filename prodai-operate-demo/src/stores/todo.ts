import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import initialTodos from '@/mock/todos.initial.json'
import type { TodoItem } from '@/types'
import { getStorage, setStorage, STORAGE_KEYS } from '@/utils/storage'

export const useTodoStore = defineStore('todo', () => {
  const items = ref<TodoItem[]>(
    getStorage<TodoItem[]>(STORAGE_KEYS.todos, initialTodos as TodoItem[]),
  )

  const pendingTop = computed(() =>
    items.value.filter((t) => t.status === 'pending').slice(0, 8),
  )

  function persist() {
    setStorage(STORAGE_KEYS.todos, items.value)
  }

  function add(todo: Omit<TodoItem, 'id' | 'createdAt' | 'status'> & { status?: TodoItem['status'] }) {
    const id = `TODO-${Date.now()}`
    items.value.unshift({
      ...todo,
      id,
      status: todo.status ?? 'pending',
      createdAt: new Date().toISOString(),
    })
    persist()
  }

  function markDone(id: string) {
    const t = items.value.find((x) => x.id === id)
    if (t) {
      t.status = 'done'
      persist()
    }
  }

  return { items, pendingTop, add, markDone, persist }
})