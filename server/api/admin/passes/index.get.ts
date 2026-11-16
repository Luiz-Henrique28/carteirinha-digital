import { z } from 'zod'
import { normalizeCpf } from '../../../../shared/cpf'
import { getActiveSemester } from '../../../utils/semester'

const querySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'ALL']).default('ALL'),
  semester: z.string().regex(/^[0-9]{4}\.[12]$/).optional(),
  search: z.string().trim().optional()
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const sb = useServiceClient()

  const query = getQuery(event)
  const parsed = querySchema.safeParse(query)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Parâmetros de busca inválidos' })
  }

  const semester = parsed.data.semester || (await getActiveSemester())
  const statusFilter = parsed.data.status
  const search = parsed.data.search

  // 1. Contadores gerais para os cards do Admin (para o semestre selecionado)
  const { data: allPasses } = await sb
    .from('semester_passes')
    .select('status')
    .eq('semester', semester)

  const counts = {
    pending: allPasses?.filter((p) => p.status === 'PENDING').length ?? 0,
    approved: allPasses?.filter((p) => p.status === 'APPROVED').length ?? 0,
    rejected: allPasses?.filter((p) => p.status === 'REJECTED').length ?? 0,
    total: allPasses?.length ?? 0
  }

  // 2. Consulta detalhada das solicitações com JOIN em profiles (especificando user_id)
  let dbQuery = sb
    .from('semester_passes')
    .select(`
      id,
      semester,
      institution,
      course,
      days_of_week,
      status,
      admin_feedback,
      reviewed_at,
      created_at,
      updated_at,
      profiles:user_id!inner (
        id,
        full_name,
        cpf,
        phone,
        photo_path
      )
    `)
    .eq('semester', semester)
    .order('created_at', { ascending: false })

  if (statusFilter !== 'ALL') {
    dbQuery = dbQuery.eq('status', statusFilter)
  }

  if (search) {
    const cleanCpf = normalizeCpf(search)
    if (cleanCpf.length > 0) {
      dbQuery = dbQuery.or(`cpf.ilike.%${cleanCpf}%,full_name.ilike.%${search}%`, { referencedTable: 'profiles' })
    } else {
      dbQuery = dbQuery.ilike('profiles.full_name', `%${search}%`)
    }
  }

  const { data: items, error } = await dbQuery

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Erro ao buscar solicitações: ${error.message}` })
  }

  return {
    semester,
    counts,
    items: items ?? []
  }
})

