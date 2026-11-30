/** POST /api/presenca/[id]/confirmar — confirma presença via RPC atômica */
export default defineEventHandler(async (event) => {
  // Exige sessão válida; a elegibilidade (carteirinha aprovada) é verificada pelo RPC.
  const userId = await resolveSessionUserId(event)
  if (!userId) throw createError({ statusCode: 401, statusMessage: 'Não autenticado' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  // A função RPC usa auth.uid() internamente — não passamos o aluno_id pelo body.
  // Precisamos chamar com o access token do aluno para auth.uid() funcionar.
  const accessToken = event.context.accessToken ?? getCookie(event, 'cd_at')
  if (!accessToken) throw createError({ statusCode: 401, statusMessage: 'Não autenticado' })

  const { createClient } = await import('@supabase/supabase-js')
  const config = useRuntimeConfig()
  const sb = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  })

  const { data, error } = await sb.rpc('confirmar_presenca', { p_lista_id: id })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const result = data as {
    confirmado: boolean
    ja_confirmado?: boolean
    motivo?: string
    id?: string
    lista_id?: string
    aluno_id?: string
    confirmado_em?: string
  }

  if (!result.confirmado) {
    throw createError({ statusCode: 422, statusMessage: result.motivo ?? 'Não foi possível confirmar' })
  }

  return result
})
