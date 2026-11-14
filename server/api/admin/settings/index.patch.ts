import { z } from 'zod'
import { invalidateSettingsCache } from '../../../utils/semester'

const patchSettingsSchema = z.object({
  active_semester: z.string().regex(/^[0-9]{4}\.[12]$/, 'Semestre deve estar no formato AAAA.1 ou AAAA.2 (ex: 2027.1)').optional(),
  theme_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor deve estar no formato hexadecimal #RRGGBB (ex: #0ea5e9)').optional()
}).refine(
  (data) => data.active_semester !== undefined || data.theme_color !== undefined,
  { message: 'Informe ao menos active_semester ou theme_color para atualizar' }
)

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const sb = useServiceClient()

  const body = await readBody(event)
  const parsed = patchSettingsSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados de configuração inválidos',
      data: { issues: parsed.error.issues }
    })
  }

  const updates: Record<string, string> = {}
  if (parsed.data.active_semester) updates.active_semester = parsed.data.active_semester
  if (parsed.data.theme_color) updates.theme_color = parsed.data.theme_color

  const { data, error } = await sb
    .from('app_settings')
    .update(updates)
    .eq('id', true)
    .select('active_semester, theme_color')
    .single()

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: `Erro ao salvar configurações: ${error?.message}` })
  }

  // Invalida o cache local para refletir na hora em todo o servidor
  invalidateSettingsCache()

  return {
    success: true,
    message: 'Configurações atualizadas com sucesso',
    settings: data
  }
})

