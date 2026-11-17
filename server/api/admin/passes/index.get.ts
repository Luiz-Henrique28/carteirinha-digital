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

  const activeSemester = await getActiveSemester()
  const semester = parsed.data.semester || activeSemester
  const statusFilter = parsed.data.status
  const search = parsed.data.search

  // Lista todos os semestres com solicitações + semestre vigente (mais recentes primeiro)
  const { data: semRows } = await sb.from('semester_passes').select('semester')
  const semesters = [...new Set([activeSemester, ...(semRows ?? []).map((r) => r.semester)])].sort((a, b) =>
    b.localeCompare(a)
  )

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

  // Miniaturas: URLs assinadas curtas; o caminho interno do bucket nunca sai do servidor.
  const rows = items ?? []
  const paths = [...new Set(rows.map((r: any) => r.profiles?.photo_path).filter(Boolean))] as string[]
  const urlByPath = new Map<string, string>()
  if (paths.length) {
    const { data: signed } = await sb.storage.from('avatars').createSignedUrls(paths, 60 * 10)
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl)
    })
  }
  const safeItems = rows.map((r: any) => {
    const { photo_path, ...profile } = r.profiles
    return { ...r, profiles: { ...profile, photo_url: photo_path ? (urlByPath.get(photo_path) ?? null) : null } }
  })

  return {
    semester,
    active_semester: activeSemester,
    semesters,
    counts,
    items: safeItems
  }
})

