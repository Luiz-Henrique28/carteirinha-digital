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

  // Gera Signed URLs temporárias (1 hora) para visualização dos documentos no painel
  const ONE_HOUR = 60 * 60

  const getSignedUrl = async (bucket: string, path: string | null) => {
    if (!path) return null
    const { data } = await sb.storage.from(bucket).createSignedUrl(path, ONE_HOUR)
    return data?.signedUrl ?? null
  }

  const [photoUrl, idDocUrl, residenceDocUrl, enrollmentDocUrl] = await Promise.all([
    getSignedUrl('avatars', pass.profiles.photo_path),
    getSignedUrl('documents', pass.id_doc_path),
    getSignedUrl('documents', pass.residence_doc_path),
    getSignedUrl('documents', pass.enrollment_doc_path)
  ])

  return {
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
      photo_url: photoUrl,
      id_doc_url: idDocUrl,
      residence_doc_url: residenceDocUrl,
      enrollment_doc_url: enrollmentDocUrl
    }
  }
})

