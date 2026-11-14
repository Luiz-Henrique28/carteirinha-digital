import { getAppSettings } from '../../utils/semester'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const sb = useServiceClient()
  const settings = await getAppSettings()

  const { data: profile } = await sb
    .from('profiles')
    .select('id, full_name, cpf, phone, photo_path, role')
    .eq('id', user.id)
    .single()

  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'Perfil de usuário não encontrado' })
  }

  const { data: pass } = await sb
    .from('semester_passes')
    .select('*')
    .eq('user_id', user.id)
    .eq('semester', settings.active_semester)
    .maybeSingle()

  if (!pass) {
    return {
      settings,
      profile: {
        id: profile.id,
        full_name: profile.full_name,
        cpf: profile.cpf,
        phone: profile.phone
      },
      pass: null,
      status: 'NOT_REQUESTED' as const
    }
  }

  let photoUrl: string | null = null
  let validToday = false

  if (pass.status === 'APPROVED') {
    if (profile.photo_path) {
      const { data: signed } = await sb.storage
        .from('avatars')
        .createSignedUrl(profile.photo_path, 60 * 60) // 1 hora
      photoUrl = signed?.signedUrl ?? null
    }

    const config = useRuntimeConfig()
    const tz = config.public?.timezone || 'America/Sao_Paulo'
    const formatter = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' })
    const currentDayCode = formatter.format(new Date()).toUpperCase()
    validToday = pass.days_of_week?.includes(currentDayCode) ?? false
  }

  return {
    settings,
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      cpf: profile.cpf,
      phone: profile.phone,
      photo_url: photoUrl
    },
    pass: {
      id: pass.id,
      semester: pass.semester,
      institution: pass.institution,
      course: pass.course,
      days_of_week: pass.days_of_week,
      status: pass.status,
      admin_feedback: pass.status === 'REJECTED' ? pass.admin_feedback : null,
      created_at: pass.created_at,
      reviewed_at: pass.reviewed_at
    },
    valid_today: pass.status === 'APPROVED' ? validToday : null,
    status: pass.status
  }
})

