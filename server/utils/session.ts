import type { H3Event } from 'h3'

/**
 * RN01: sessão de 180 dias.
 * O access token do Supabase expira em ~1h, então guardamos também o refresh
 * token e renovamos no servidor quando o access expira. Ambos ficam em cookies
 * HttpOnly, invisíveis ao JavaScript do navegador.
 */
const ACCESS_COOKIE = 'cd_at'
const REFRESH_COOKIE = 'cd_rt'
const MAX_AGE = 60 * 60 * 24 * 180

const cookieOptions = () => ({
  httpOnly: true,
  secure: !import.meta.dev,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE
})

export function setSessionCookies(
  event: H3Event,
  session: { access_token: string; refresh_token: string }
) {
  setCookie(event, ACCESS_COOKIE, session.access_token, cookieOptions())
  setCookie(event, REFRESH_COOKIE, session.refresh_token, cookieOptions())
}

export function clearSessionCookies(event: H3Event) {
  deleteCookie(event, ACCESS_COOKIE, { path: '/' })
  deleteCookie(event, REFRESH_COOKIE, { path: '/' })
}

/** Retorna o id do usuário autenticado, renovando a sessão se preciso. */
export async function resolveSessionUserId(event: H3Event): Promise<string | null> {
  if (event.context.sessionUserId !== undefined) return event.context.sessionUserId

  const accessToken = getCookie(event, ACCESS_COOKIE)
  const refreshToken = getCookie(event, REFRESH_COOKIE)
  let userId: string | null = null

  if (accessToken || refreshToken) {
    const sb = useAnonClient()

    if (accessToken) {
      const { data, error } = await sb.auth.getUser(accessToken)
      if (!error && data.user) {
        userId = data.user.id
        event.context.accessToken = accessToken
      }
    }

    if (!userId && refreshToken) {
      const { data, error } = await sb.auth.refreshSession({ refresh_token: refreshToken })
      if (!error && data.session && data.user) {
        setSessionCookies(event, data.session)
        userId = data.user.id
        event.context.accessToken = data.session.access_token
      }
    }

    if (!userId) clearSessionCookies(event)
  }

  event.context.sessionUserId = userId
  return userId
}
