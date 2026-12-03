/** POST /api/presenca/[id]/cancelar — cancela a presença do aluno via RPC atômica */
export default defineEventHandler(async (event) => {
  const userId = await resolveSessionUserId(event)
  if (!userId) throw createError({ statusCode: 401, statusMessage: 'Não autenticado' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const accessToken = event.context.accessToken ?? getCookie(event, 'cd_at')
  if (!accessToken) throw createError({ statusCode: 401, statusMessage: 'Não autenticado' })

  const { createClient } = await import('@supabase/supabase-js')
  const config = useRuntimeConfig()
  const sb = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  })

  const { data, error } = await sb.rpc('cancelar_presenca', { p_lista_id: id })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const result = data as {
    cancelado: boolean
    motivo?: string
    id?: string
    lista_id?: string
    aluno_id?: string
    confirmado_em?: string
    cancelado_em?: string
  }

  if (!result.cancelado) {
    throw createError({ statusCode: 422, statusMessage: result.motivo ?? 'Não foi possível cancelar a presença' })
  }

  return result
})
