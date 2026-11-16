/** Páginas públicas (CPF, login, cadastro): quem já tem sessão vai direto ao seu painel (RN01). */
export default defineNuxtRouteMiddleware(async () => {
  const user = await useAuth().fetchMe()
  if (user) return navigateTo(user.role === 'ADMIN' ? '/admin' : '/aluno')
})
