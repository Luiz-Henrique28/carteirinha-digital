/**
 * Middleware para /presenca/[id]:
 * Sempre confere no servidor se o aluno está logado antes de abrir a página.
 * Se não estiver logado, redireciona para a tela de login preservando o destino.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const user = await useAuth().fetchMe(true)
  if (user) return

  return navigateTo(`/?redirect=${encodeURIComponent(to.fullPath)}`)
})
