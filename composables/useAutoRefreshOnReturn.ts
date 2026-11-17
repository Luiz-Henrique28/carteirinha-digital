/**
 * Renova dados (e Signed URLs) automaticamente quando a aba fica aberta por muito
 * tempo ou o usuário retorna após o prazo de segurança, evitando que imagens/PDFs expirem.
 */
export function useAutoRefreshOnReturn(fn: () => void | Promise<void>, maxAgeMs = 45 * 60_000) {
  let lastRun = Date.now()
  let timer: ReturnType<typeof setInterval> | null = null

  const triggerIfStale = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    if (typeof navigator !== 'undefined' && !navigator.onLine) return
    if (Date.now() - lastRun >= maxAgeMs) {
      lastRun = Date.now()
      void fn()
    }
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', triggerIfStale)
    timer = setInterval(triggerIfStale, 5 * 60_000)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', triggerIfStale)
    if (timer) clearInterval(timer)
  })

  return {
    markFresh: () => {
      lastRun = Date.now()
    }
  }
}
