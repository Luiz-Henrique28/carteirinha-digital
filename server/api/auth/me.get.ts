/** Retorna o usuário da sessão atual (usado pelo middleware de rotas do front). */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)

  const { data: profile } = await useServiceClient()
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle()

  return { user: { ...user, full_name: profile?.full_name ?? undefined } }
})
