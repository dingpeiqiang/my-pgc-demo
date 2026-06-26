import { ref } from 'vue'

export function useSimulatedLoading() {
  const loading = ref(false)
  const progress = ref(0)

  function run(durationMs = 2000, onProgress?: (p: number) => void): Promise<void> {
    loading.value = true
    progress.value = 0
    const start = Date.now()
    return new Promise((resolve) => {
      const tick = () => {
        const elapsed = Date.now() - start
        const p = Math.min(100, Math.round((elapsed / durationMs) * 100))
        progress.value = p
        onProgress?.(p)
        if (p >= 100) {
          loading.value = false
          resolve()
        } else {
          requestAnimationFrame(tick)
        }
      }
      requestAnimationFrame(tick)
    })
  }

  return { loading, progress, run }
}