/** Páginas públicas (CPF, login, cadastro): quem já tem sessão vai direto ao destino ou painel (RN01). */
export default defineNuxtRouteMiddleware(async (to) => {
  const user = await useAuth().fetchMe()
  if (!user) return

  const redirect = safeInternalRedirect(to.query.redirect)
  if (redirect) return navigateTo(redirect)

  return navigateTo(user.role === 'ADMIN' ? '/admin' : '/aluno')
})
