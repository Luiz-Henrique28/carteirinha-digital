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
      presencas(cancelado_em)
    `)
    .order('data_referencia', { ascending: false })
    .limit(60)

  if (error) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar listas' })

  const items = (data ?? []).map((row: any) => {
    const rows = Array.isArray(row.presencas) ? row.presencas : []
    let total_confirmados = 0
    let total_cancelados = 0
    for (const p of rows) {
      if (p.cancelado_em) total_cancelados += 1
      else total_confirmados += 1
    }
    return {
      id: row.id,
      data_referencia: row.data_referencia,
      abre_em: row.abre_em,
      encerra_em: row.encerra_em,
      criado_por: row.criado_por,
      criado_em: row.criado_em,
      total_confirmados,
      total_cancelados
    }
  })

  return { items }
})
