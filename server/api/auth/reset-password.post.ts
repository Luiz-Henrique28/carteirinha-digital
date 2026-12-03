import { z } from 'zod'
import { isValidCpf, normalizeCpf } from '../../../shared/cpf'

const schema = z.object({
  cpf: z.string().refine(isValidCpf, 'CPF inválido'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 8 && v.length <= 20, 'Telefone inválido'),
  new_password: z.string().min(8, 'Nova senha: mínimo de 8 caracteres').max(128)
})

/**
 * Redefinição de senha para alunos mediante confirmação do CPF + telefone cadastrado.
 * Contas ADMIN não podem usar redefinição pública por telefone.
 */
export default defineEventHandler(async (event) => {
  rateLimit(event, 'reset-password', 5, 15 * 60_000)

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'Dados inválidos'
    })
  }

  const cpf = normalizeCpf(parsed.data.cpf)
  const sb = useServiceClient()

  const { data: profile } = await sb
    .from('profiles')
    .select('id, phone, role')
    .eq('cpf', cpf)
    .maybeSingle()

  const registeredPhone = (profile?.phone ?? '').replace(/\D/g, '')
  if (!profile || profile.role === 'ADMIN' || !registeredPhone || registeredPhone !== parsed.data.phone) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Não foi possível confirmar os dados informados.'
    })
  }

  const { error } = await sb.auth.admin.updateUserById(profile.id, {
    password: parsed.data.new_password
  })
  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Não foi possível redefinir a senha.' })
  }

  return { ok: true }
})
