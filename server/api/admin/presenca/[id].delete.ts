/** DELETE /api/admin/presenca/[id] — exclui uma lista diária e suas presenças em cascata (admin) */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const sb = useServiceClient()
  const { data, error } = await sb
    .from('listas_presenca')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) throw createError({ statusCode: 500, statusMessage: 'Erro ao excluir lista' })
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Lista não encontrada' })

  return { ok: true }
})
