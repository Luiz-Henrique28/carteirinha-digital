import { z } from 'zod'
import { cpfToEmail, isValidCpf } from '../../../shared/cpf'

const schema = z.object({
  cpf: z.string().refine(isValidCpf, 'CPF inválido'),
  password: z.string().min(1).max(128)
})

export default defineEventHandler(async (event) => {
  rateLimit(event, 'login', 10, 10 * 60_000)

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) throw createError({ statusCode: 422, statusMessage: 'Dados inválidos' })

  const { data, error } = await useAnonClient().auth.signInWithPassword({
    email: cpfToEmail(parsed.data.cpf),
    password: parsed.data.password
  })
  // Mensagem única: não revela se o CPF existe.
  if (error || !data.session) throw createError({ statusCode: 401, statusMessage: 'CPF ou senha incorretos' })

  const { data: profile } = await useServiceClient()
    .from('profiles')
    .select('id, role')
    .eq('id', data.user.id)
    .maybeSingle()
  if (!profile) throw createError({ statusCode: 401, statusMessage: 'CPF ou senha incorretos' })

  setSessionCookies(event, data.session)
  return { user: { id: profile.id, role: profile.role } }
})
