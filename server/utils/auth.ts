import type { H3Event } from 'h3'

export interface AuthUser {
  id: string
  role: 'STUDENT' | 'ADMIN'
}

/** Exige sessão válida e perfil existente. Lança 401 caso contrário. */
export async function requireUser(event: H3Event): Promise<AuthUser> {
  if (event.context.authUser) return event.context.authUser

  const userId = await resolveSessionUserId(event)
  if (!userId) throw createError({ statusCode: 401, statusMessage: 'Não autenticado' })

  const { data: profile } = await useServiceClient()
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .maybeSingle()

  if (!profile) {
    clearSessionCookies(event)
    throw createError({ statusCode: 401, statusMessage: 'Perfil não encontrado' })
  }

  event.context.authUser = profile as AuthUser
  return event.context.authUser
}

/** Exige role ADMIN. Lança 401/403. */
export async function requireAdmin(event: H3Event): Promise<AuthUser> {
  const user = await requireUser(event)
  if (user.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Acesso restrito' })
  return user
}
