/** GET /api/admin/presenca — lista todas as listas diárias (admin) */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const sb = useServiceClient()

  const { data, error } = await sb
    .from('listas_presenca')
    .select(`
      id,
      data_referencia,
      abre_em,
      encerra_em,
      criado_por,
      criado_em,
      presencas(count)
    `)
    .order('data_referencia', { ascending: false })
    .limit(60)

  if (error) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar listas' })

  const items = (data ?? []).map((row: any) => ({
    id: row.id,
    data_referencia: row.data_referencia,
    abre_em: row.abre_em,
    encerra_em: row.encerra_em,
    criado_por: row.criado_por,
    criado_em: row.criado_em,
    total_confirmados: row.presencas?.[0]?.count ?? 0
  }))

  return { items }
})
