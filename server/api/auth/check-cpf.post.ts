import { z } from 'zod'
import { isValidCpf, normalizeCpf } from '../../../shared/cpf'

const schema = z.object({ cpf: z.string().refine(isValidCpf, 'CPF inválido') })

export default defineEventHandler(async (event) => {
  rateLimit(event, 'check-cpf', 20, 10 * 60_000)

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) throw createError({ statusCode: 422, statusMessage: 'CPF inválido' })

  const { data } = await useServiceClient()
    .from('profiles')
    .select('full_name')
    .eq('cpf', normalizeCpf(parsed.data.cpf))
    .maybeSingle()

  return data
    ? { exists: true, firstName: data.full_name.trim().split(/\s+/)[0] }
    : { exists: false }
})
