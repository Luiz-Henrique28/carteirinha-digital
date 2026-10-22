import type { H3Event } from 'h3'

/**
 * Rate limit simples em memória, por IP.
 * Na Vercel cada instância serverless tem sua própria memória, então o limite
 * é "por instância": freia abuso casual. Para algo rígido, usar armazenamento
 * compartilhado.
 */
const hits = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(event: H3Event, key: string, limit: number, windowMs: number) {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  const id = `${key}:${ip}`
  const now = Date.now()
  const entry = hits.get(id)

  if (!entry || entry.resetAt < now) {
    hits.set(id, { count: 1, resetAt: now + windowMs })
    return
  }

  entry.count++
  if (entry.count > limit) {
    setResponseHeader(event, 'Retry-After', Math.ceil((entry.resetAt - now) / 1000))
    throw createError({ statusCode: 429, statusMessage: 'Muitas tentativas. Aguarde e tente novamente.' })
  }
}
