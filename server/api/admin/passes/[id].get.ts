export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const sb = useServiceClient()

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID da solicitação não informado' })
  }

  const { data: pass, error } = await sb
    .from('semester_passes')
    .select(`
      *,
      profiles:user_id!inner (
        id,
        full_name,
        cpf,
        phone,
        photo_path
      )
    `)
    .eq('id', id)
    .maybeSingle()

  if (error || !pass) {
    throw createError({ statusCode: 404, statusMessage: 'Solicitação não encontrada' })
  }

  // Gera Signed URLs temporárias (1 hora): 1 chamada para avatar + 1 chamada em lote para os 3 PDFs
  const ONE_HOUR = 60 * 60
  const docPaths = [pass.id_doc_path, pass.residence_doc_path, pass.enrollment_doc_path].filter(Boolean) as string[]

  const [activeSemester, photoRes, docsRes] = await Promise.all([
    getActiveSemester(),
    pass.profiles.photo_path
      ? sb.storage.from('avatars').createSignedUrl(pass.profiles.photo_path, ONE_HOUR)
      : Promise.resolve({ data: null }),
    docPaths.length
      ? sb.storage.from('documents').createSignedUrls(docPaths, ONE_HOUR)
      : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] })
  ])

  const docUrlByPath = new Map<string, string>()
  docsRes.data?.forEach((d) => {
    if (d.path && d.signedUrl) docUrlByPath.set(d.path, d.signedUrl)
  })

  return {
    active_semester: activeSemester,
    pass: {
      id: pass.id,
      semester: pass.semester,
      institution: pass.institution,
      course: pass.course,
      days_of_week: pass.days_of_week,
      status: pass.status,
      admin_feedback: pass.admin_feedback,
      reviewed_by: pass.reviewed_by,
      reviewed_at: pass.reviewed_at,
      created_at: pass.created_at,
      updated_at: pass.updated_at
    },
    profile: {
      id: pass.profiles.id,
      full_name: pass.profiles.full_name,
      cpf: pass.profiles.cpf,
      phone: pass.profiles.phone
    },
    documents: {
      photo_url: photoRes.data?.signedUrl ?? null,
      id_doc_url: docUrlByPath.get(pass.id_doc_path) ?? null,
      residence_doc_url: docUrlByPath.get(pass.residence_doc_path) ?? null,
      enrollment_doc_url: docUrlByPath.get(pass.enrollment_doc_path) ?? null
    }
  }
})
