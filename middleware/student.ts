/** Áreas do aluno exigem sessão válida (ou carteirinha aprovada em cache quando sem internet). */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  const user = await auth.fetchMe()
  if (user) return

  const offline = auth.networkError.value || (typeof navigator !== 'undefined' && !navigator.onLine)
  if (to.path === '/aluno' && offline) {
    const canShowOffline = await useOfflineCard().checkAvailability()
    if (canShowOffline) return
  }

  return navigateTo('/')
})
