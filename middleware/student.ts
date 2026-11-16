/** Áreas do aluno exigem sessão válida (ou carteirinha aprovada em cache quando offline). */
export default defineNuxtRouteMiddleware(async (to) => {
  const user = await useAuth().fetchMe()
  if (user) return

  if (to.path === '/aluno' && typeof navigator !== 'undefined' && !navigator.onLine) {
    const canShowOffline = await useOfflineCard().checkAvailability()
    if (canShowOffline) return
  }

  return navigateTo('/')
})
