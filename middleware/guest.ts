/** Páginas públicas (CPF, login, cadastro): quem já tem sessão vai direto ao destino ou painel (RN01). */
export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  const user = await auth.fetchMe()
  if (user) {
    const redirect = safeInternalRedirect(to.query.redirect)
    if (redirect) return navigateTo(redirect)
    return navigateTo(user.role === 'ADMIN' ? '/admin' : '/aluno')
  }

  // Sem internet, mas com carteirinha aprovada salva no aparelho: abre direto em /aluno.
  const offline = auth.networkError.value || (typeof navigator !== 'undefined' && !navigator.onLine)
  if (to.path === '/' && offline && (await useOfflineCard().checkAvailability())) {
    return navigateTo('/aluno')
  }
})
