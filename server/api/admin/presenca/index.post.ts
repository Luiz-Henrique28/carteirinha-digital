import { z } from 'zod'

const schema = z.object({
  data_referencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida (esperado YYYY-MM-DD)'),
  abre_em: z.string().datetime({ offset: true }),
  encerra_em: z.string().datetime({ offset: true })
}).refine(d => new Date(d.encerra_em) > new Date(d.abre_em), {
  message: 'encerra_em deve ser posterior a abre_em',
  path: ['encerra_em']
})

/** POST /api/admin/presenca — cria a lista diária (admin) */
export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados inválidos'
    })
  }

  const { data_referencia, abre_em, encerra_em } = parsed.data
  const sb = useServiceClient()

  // Impede duplicata (já garantido pela constraint, mas evita erro 500 genérico)
  const { data: existing } = await sb
    .from('listas_presenca')
    .select('id')
    .eq('data_referencia', data_referencia)
    .maybeSingle()

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'Já existe uma lista para esta data' })
  }

  const { data, error } = await sb
    .from('listas_presenca')
    .insert({ data_referencia, abre_em, encerra_em, criado_por: admin.id })
    .select()
    .single()

  if (error) throw createError({ statusCode: 500, statusMessage: 'Erro ao criar lista' })

  setResponseStatus(event, 201)
  return { lista: data }
})
