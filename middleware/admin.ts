/** Painel admin: redireciona quem não é ADMIN (a rota de API também bloqueia com 403). */
export default defineNuxtRouteMiddleware(async () => {
  const user = await useAuth().fetchMe()
  if (!user) return navigateTo('/')
  if (user.role !== 'ADMIN') return navigateTo('/aluno')
})
