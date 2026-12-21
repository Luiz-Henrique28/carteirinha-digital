import { z } from 'zod'

const reviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  admin_feedback: z.string().trim().optional()
}).refine(
  (data) => {
    if (data.status === 'REJECTED') {
      return !!data.admin_feedback && data.admin_feedback.length >= 5
    }
    return true
  },
  {
    message: 'Para reprovar a solicitação, é obrigatório informar o motivo (mínimo 5 caracteres)',
    path: ['admin_feedback']
  }
)

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const sb = useServiceClient()

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID da solicitação não informado' })
  }

  const body = await readBody(event)
  const parsed = reviewSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados de avaliação inválidos',
      data: { issues: parsed.error.issues }
    })
  }

  const { status, admin_feedback } = parsed.data

  // Verifica se o passe existe
  const { data: pass, error: findError } = await sb
    .from('semester_passes')
    .select('id, status, user_id, semester')
    .eq('id', id)
    .maybeSingle()

  if (findError || !pass) {
    throw createError({ statusCode: 404, statusMessage: 'Solicitação não encontrada' })
  }

  const activeSemester = await getActiveSemester()
  if (pass.semester !== activeSemester) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Não é possível alterar solicitações de um semestre encerrado'
    })
  }

  if (pass.status === status) {
    throw createError({
      statusCode: 409,
      statusMessage: status === 'APPROVED' ? 'Esta solicitação já está aprovada' : 'Esta solicitação já está reprovada'
    })
  }

  const now = new Date().toISOString()

  const { error: updateError } = await sb
    .from('semester_passes')
    .update({
      status,
      admin_feedback: status === 'REJECTED' ? admin_feedback : null,
      reviewed_by: admin.id,
      reviewed_at: now,
      updated_at: now
    })
    .eq('id', id)

  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: `Erro ao atualizar solicitação: ${updateError.message}` })
  }

  return {
    success: true,
    message: status === 'APPROVED' ? 'Solicitação aprovada com sucesso' : 'Solicitação reprovada com sucesso',
    status
  }
})

