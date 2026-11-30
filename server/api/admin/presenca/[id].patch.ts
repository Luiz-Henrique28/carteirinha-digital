import { z } from 'zod'

const schema = z.object({
  abre_em: z.string().datetime({ offset: true }).optional(),
  encerra_em: z.string().datetime({ offset: true }).optional()
}).refine(d => {
  if (d.abre_em && d.encerra_em) return new Date(d.encerra_em) > new Date(d.abre_em)
  return true
}, { message: 'encerra_em deve ser posterior a abre_em', path: ['encerra_em'] })

/** PATCH /api/admin/presenca/[id] — ajusta horários da lista (admin) */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados inválidos'
    })
  }

  const sb = useServiceClient()
  const { data, error } = await sb
    .from('listas_presenca')
    .update(parsed.data)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === '23514') {
      throw createError({ statusCode: 422, statusMessage: 'encerra_em deve ser posterior a abre_em' })
    }
    throw createError({ statusCode: 500, statusMessage: 'Erro ao atualizar lista' })
  }
  return { lista: data }
})
