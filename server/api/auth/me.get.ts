/** Retorna o usuário da sessão atual (usado pelo middleware de rotas do front). */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return { user }
})
