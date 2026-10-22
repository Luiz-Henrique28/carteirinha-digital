import { z } from 'zod'
import { cpfToEmail, isValidCpf, normalizeCpf } from '../../../shared/cpf'
import { DAYS } from '../../../shared/limits'

const schema = z.object({
  cpf: z.string().refine(isValidCpf, 'CPF inválido'),
  password: z.string().min(8, 'Senha: mínimo de 8 caracteres').max(128),
  full_name: z.string().trim().min(3).max(150),
  phone: z.string().trim().min(8).max(20),
  institution: z.string().trim().min(2).max(120),
  course: z.string().trim().min(2).max(120),
  days_of_week: z
    .array(z.enum(DAYS))
    .min(1, 'Selecione ao menos um dia')
    .transform((d) => [...new Set(d)])
})

/** Cadastro + 1ª solicitação em uma única chamada multipart (RN02). */
export default defineEventHandler(async (event) => {
  rateLimit(event, 'register', 5, 60 * 60_000)

  const parts = await readMultipartFormData(event)
  if (!parts) throw createError({ statusCode: 422, statusMessage: 'Envie o formulário como multipart/form-data' })

  const field = (name: string) => parts.find((p) => p.name === name && !p.filename)?.data.toString('utf8')
  const file = (name: string) => parts.find((p) => p.name === name && p.filename)

  let days: unknown
  try {
    days = JSON.parse(field('days_of_week') ?? '[]')
  } catch {
    days = []
  }

  const parsed = schema.safeParse({
    cpf: field('cpf'),
    password: field('password'),
    full_name: field('full_name'),
    phone: field('phone'),
    institution: field('institution'),
    course: field('course'),
    days_of_week: days
  })
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados inválidos',
      data: { issues: parsed.error.issues }
    })
  }
  const input = parsed.data
  const cpf = normalizeCpf(input.cpf)

  // Valida todos os arquivos ANTES de criar qualquer coisa.
  const photo = validatePhoto(file('photo'))
  const idDoc = validatePdf(file('id_doc'), 'RG')
  const residenceDoc = validatePdf(file('residence_doc'), 'Comprovante de residência')
  const enrollmentDoc = validatePdf(file('enrollment_doc'), 'Declaração de matrícula')

  const sb = useServiceClient()

  const { data: existing } = await sb.from('profiles').select('id').eq('cpf', cpf).maybeSingle()
  if (existing) throw createError({ statusCode: 409, statusMessage: 'CPF já cadastrado' })

  const semester = await getActiveSemester()

  // 1) Usuário no Supabase Auth (e-mail interno derivado do CPF, já confirmado).
  const { data: created, error: createErr } = await sb.auth.admin.createUser({
    email: cpfToEmail(cpf),
    password: input.password,
    email_confirm: true
  })
  if (createErr || !created.user) {
    const dup = createErr?.message?.toLowerCase().includes('already')
    throw createError({
      statusCode: dup ? 409 : 500,
      statusMessage: dup ? 'CPF já cadastrado' : 'Não foi possível criar a conta'
    })
  }
  const uid = created.user.id

  const photoPath = `${uid}/photo.${photo.ext}`
  const idPath = `${uid}/${semester}/rg.pdf`
  const residencePath = `${uid}/${semester}/residencia.pdf`
  const enrollmentPath = `${uid}/${semester}/matricula.pdf`
  const uploaded: { bucket: string; path: string }[] = []

  // Se qualquer etapa falhar, desfaz tudo (arquivos + usuário; o perfil cai em cascata).
  const rollback = async () => {
    for (const { bucket, path } of uploaded) await sb.storage.from(bucket).remove([path])
    await sb.auth.admin.deleteUser(uid)
  }

  try {
    const uploads = [
      { bucket: 'avatars', path: photoPath, f: photo },
      { bucket: 'documents', path: idPath, f: idDoc },
      { bucket: 'documents', path: residencePath, f: residenceDoc },
      { bucket: 'documents', path: enrollmentPath, f: enrollmentDoc }
    ]
    for (const u of uploads) {
      const { error } = await sb.storage.from(u.bucket).upload(u.path, u.f.data, {
        contentType: u.f.contentType,
        upsert: false
      })
      if (error) throw new Error(`upload ${u.path}: ${error.message}`)
      uploaded.push({ bucket: u.bucket, path: u.path })
    }

    const { error: profileErr } = await sb.from('profiles').insert({
      id: uid,
      full_name: input.full_name,
      cpf,
      phone: input.phone,
      photo_path: photoPath
    })
    if (profileErr) {
      if (profileErr.code === '23505') {
        await rollback()
        throw createError({ statusCode: 409, statusMessage: 'CPF já cadastrado' })
      }
      throw new Error(`profile: ${profileErr.message}`)
    }

    const { error: passErr } = await sb.from('semester_passes').insert({
      user_id: uid,
      semester,
      institution: input.institution,
      course: input.course,
      days_of_week: input.days_of_week,
      id_doc_path: idPath,
      residence_doc_path: residencePath,
      enrollment_doc_path: enrollmentPath
    })
    if (passErr) throw new Error(`pass: ${passErr.message}`)
  } catch (e: any) {
    if (e?.statusCode) throw e
    console.error('[register] falhou, desfazendo:', e?.message)
    await rollback()
    throw createError({ statusCode: 500, statusMessage: 'Não foi possível concluir o cadastro' })
  }

  // 2) Sessão: login imediato com a senha recém-criada.
  const { data: login, error: loginErr } = await useAnonClient().auth.signInWithPassword({
    email: cpfToEmail(cpf),
    password: input.password
  })
  if (loginErr || !login.session) {
    // Cadastro concluído; o aluno só precisará entrar manualmente.
    setResponseStatus(event, 201)
    return { user: { id: uid, role: 'STUDENT' }, session: false }
  }

  setSessionCookies(event, login.session)
  setResponseStatus(event, 201)
  return { user: { id: uid, role: 'STUDENT' }, session: true }
})
