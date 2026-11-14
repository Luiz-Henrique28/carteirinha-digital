import { z } from 'zod'
import { DAYS } from '../../../shared/limits'
import { validatePdf, validatePhoto } from '../../utils/files'
import { getActiveSemester } from '../../utils/semester'

const schema = z.object({
  institution: z.string().trim().min(2, 'Instituição: mínimo de 2 caracteres').max(120),
  course: z.string().trim().min(2, 'Curso: mínimo de 2 caracteres').max(120),
  days_of_week: z
    .array(z.enum(DAYS))
    .min(1, 'Selecione ao menos um dia de aula')
    .transform((d) => [...new Set(d)])
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(event, 'submit-pass', 5, 60 * 60_000)

  const parts = await readMultipartFormData(event)
  if (!parts) {
    throw createError({ statusCode: 422, statusMessage: 'Envie o formulário como multipart/form-data' })
  }

  const field = (name: string) => parts.find((p) => p.name === name && !p.filename)?.data.toString('utf8')
  const file = (name: string) => parts.find((p) => p.name === name && p.filename)

  let days: unknown
  try {
    days = JSON.parse(field('days_of_week') ?? '[]')
  } catch {
    days = []
  }

  const parsed = schema.safeParse({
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
  const sb = useServiceClient()
  const semester = await getActiveSemester()

  // Verifica se já existe passe no semestre vigente
  const { data: existingPass } = await sb
    .from('semester_passes')
    .select('id, status, id_doc_path')
    .eq('user_id', user.id)
    .eq('semester', semester)
    .maybeSingle()

  if (existingPass?.status === 'PENDING') {
    throw createError({ statusCode: 409, statusMessage: 'Você já possui uma solicitação em análise para este semestre' })
  }
  if (existingPass?.status === 'APPROVED') {
    throw createError({ statusCode: 409, statusMessage: 'Sua carteirinha para este semestre já está aprovada' })
  }

  // Validação dos documentos
  const idDocPart = file('id_doc')
  const residenceDocPart = file('residence_doc')
  const enrollmentDocPart = file('enrollment_doc')
  const photoPart = file('photo')

  // Se não tem RG prévio do semestre e não enviou agora, é obrigatório
  if (!idDocPart && !existingPass?.id_doc_path) {
    throw createError({ statusCode: 422, statusMessage: 'RG: arquivo obrigatório' })
  }

  const idDoc = idDocPart ? validatePdf(idDocPart, 'RG') : null
  const residenceDoc = validatePdf(residenceDocPart, 'Comprovante de residência')
  const enrollmentDoc = validatePdf(enrollmentDocPart, 'Declaração de matrícula')
  const photo = photoPart ? validatePhoto(photoPart) : null

  const uid = user.id
  const residencePath = `${uid}/${semester}/residencia.pdf`
  const enrollmentPath = `${uid}/${semester}/matricula.pdf`
  const idPath = idDoc ? `${uid}/${semester}/rg.pdf` : existingPass!.id_doc_path
  const photoPath = photo ? `${uid}/photo.${photo.ext}` : null

  const uploaded: { bucket: string; path: string }[] = []

  const rollback = async () => {
    for (const { bucket, path } of uploaded) {
      await sb.storage.from(bucket).remove([path])
    }
  }

  try {
    // 1. Upload dos arquivos
    const uploads = [
      { bucket: 'documents', path: residencePath, f: residenceDoc },
      { bucket: 'documents', path: enrollmentPath, f: enrollmentDoc }
    ]
    if (idDoc) {
      uploads.push({ bucket: 'documents', path: idPath, f: idDoc })
    }
    if (photo && photoPath) {
      uploads.push({ bucket: 'avatars', path: photoPath, f: photo })
    }

    for (const u of uploads) {
      const { error } = await sb.storage.from(u.bucket).upload(u.path, u.f.data, {
        contentType: u.f.contentType,
        upsert: true
      })
      if (error) throw new Error(`Falha no upload de ${u.path}: ${error.message}`)
      uploaded.push({ bucket: u.bucket, path: u.path })
    }

    // 2. Se enviou nova foto, atualiza no perfil
    if (photoPath) {
      const { error: profileErr } = await sb
        .from('profiles')
        .update({ photo_path: photoPath })
        .eq('id', uid)

      if (profileErr) throw new Error(`Falha ao atualizar foto de perfil: ${profileErr.message}`)
    }

    // 3. Insere novo passe ou atualiza o passe reprovado (reenvio)
    if (existingPass) {
      const { error: updateErr } = await sb
        .from('semester_passes')
        .update({
          institution: input.institution,
          course: input.course,
          days_of_week: input.days_of_week,
          id_doc_path: idPath,
          residence_doc_path: residencePath,
          enrollment_doc_path: enrollmentPath,
          status: 'PENDING',
          admin_feedback: null,
          rejected_fields: null,
          reviewed_by: null,
          reviewed_at: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingPass.id)

      if (updateErr) throw new Error(`Falha ao atualizar solicitação: ${updateErr.message}`)
    } else {
      const { error: insertErr } = await sb
        .from('semester_passes')
        .insert({
          user_id: uid,
          semester,
          institution: input.institution,
          course: input.course,
          days_of_week: input.days_of_week,
          id_doc_path: idPath,
          residence_doc_path: residencePath,
          enrollment_doc_path: enrollmentPath,
          status: 'PENDING'
        })

      if (insertErr) throw new Error(`Falha ao criar solicitação: ${insertErr.message}`)
    }
  } catch (err: any) {
    if (err?.statusCode) throw err
    console.error('[submit-pass] erro, desfazendo uploads:', err?.message)
    await rollback()
    throw createError({ statusCode: 500, statusMessage: 'Não foi possível processar a solicitação' })
  }

  setResponseStatus(event, 201)
  return {
    success: true,
    message: existingPass ? 'Solicitação reenviada para análise com sucesso' : 'Solicitação enviada com sucesso',
    semester
  }
})

