import { z } from 'zod'
import { normalizeCpf } from '../../../../shared/cpf'
import { getActiveSemester, getAvailableSemesters } from '../../../utils/semester'

const querySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'ALL']).default('ALL'),
  semester: z.string().regex(/^[0-9]{4}\.[12]$/).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10)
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
  const { status: statusFilter, search, page, pageSize } = parsed.data
  const semester = parsed.data.semester || activeSemester
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const countByStatus = (st: 'PENDING' | 'APPROVED' | 'REJECTED') =>
    sb.from('semester_passes').select('*', { count: 'exact', head: true }).eq('semester', semester).eq('status', st)

  let dbQuery = sb
    .from('semester_passes')
    .select(
      `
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
    `,
      { count: 'exact' }
    )
    .eq('semester', semester)
    .order('created_at', { ascending: false })
    .range(from, to)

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

  // Executa todas as consultas em paralelo no banco
  const [semesters, pendingRes, approvedRes, rejectedRes, listRes] = await Promise.all([
    getAvailableSemesters(activeSemester),
    countByStatus('PENDING'),
    countByStatus('APPROVED'),
    countByStatus('REJECTED'),
    dbQuery
  ])

  if (listRes.error) {
    throw createError({ statusCode: 500, statusMessage: `Erro ao buscar solicitações: ${listRes.error.message}` })
  }

  const pending = pendingRes.count ?? 0
  const approved = approvedRes.count ?? 0
  const rejected = rejectedRes.count ?? 0
  const counts = { pending, approved, rejected, total: pending + approved + rejected }

  const filteredTotal = listRes.count ?? 0
  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize))

  // Miniaturas: gera URLs assinadas apenas para os itens da página atual (ex.: 10 fotos).
  const rows = listRes.data ?? []
  const paths = [...new Set(rows.map((r: any) => r.profiles?.photo_path).filter(Boolean))] as string[]
  const urlByPath = new Map<string, string>()
  if (paths.length) {
    const { data: signed } = await sb.storage.from('avatars').createSignedUrls(paths, 60 * 60)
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
    pagination: { page, pageSize, total: filteredTotal, totalPages },
    items: safeItems
  }
})
