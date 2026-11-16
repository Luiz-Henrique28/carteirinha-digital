/** Áreas do aluno exigem sessão válida. A autorização real é feita no servidor. */
export default defineNuxtRouteMiddleware(async () => {
  const user = await useAuth().fetchMe()
  if (!user) return navigateTo('/')
})
