/** GET /api/presenca/[id] — info da lista + presença do aluno autenticado */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const sb = useServiceClient()

  const { data: lista, error: le } = await sb
    .from('listas_presenca')
    .select('id, data_referencia, abre_em, encerra_em, criado_em')
    .eq('id', id)
    .maybeSingle()

  if (le || !lista) throw createError({ statusCode: 404, statusMessage: 'Lista não encontrada' })

  const { data: minha_presenca } = await sb
    .from('presencas')
    .select('id, lista_id, aluno_id, confirmado_em, cancelado_em')
    .eq('lista_id', id)
    .eq('aluno_id', user.id)
    .maybeSingle()

  const agora_servidor = new Date().toISOString()

  return { lista, minha_presenca: minha_presenca ?? null, agora_servidor }
})
