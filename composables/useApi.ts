/**
 * Cliente HTTP único do frontend. Toda comunicação passa pelas rotas /api/*
 * do servidor Nitro; o navegador nunca fala com o Supabase.
 */
export interface ApiError {
  status: number
  message: string
  network: boolean
}

export function toApiError(e: unknown): ApiError {
  const err = e as { statusCode?: number; status?: number; statusMessage?: string; data?: { statusMessage?: string; message?: string }; message?: string }
  const status = err?.statusCode ?? err?.status ?? 0
  if (!status) {
    return { status: 0, network: true, message: 'Não foi possível conectar. Verifique sua internet e tente novamente.' }
  }
  const message =
    err.data?.statusMessage || err.data?.message || err.statusMessage || 'Ocorreu um erro inesperado.'
  return { status, network: false, message }
}

export async function api<T>(url: string, options: Parameters<typeof $fetch>[1] = {}): Promise<T> {
  try {
    return (await $fetch<T>(url, options)) as T
  } catch (e) {
    const apiErr = toApiError(e)
    // Sessão expirada em rotas protegidas: volta para a entrada preservando o destino seguro.
    if (apiErr.status === 401 && !url.startsWith('/api/auth/login') && !url.startsWith('/api/auth/check-cpf')) {
      const auth = useAuth()
      auth.user.value = null
      auth.sessionExpired.value = true
      const current = safeInternalRedirect(useRoute().fullPath)
      const target = current && current !== '/' ? `/?redirect=${encodeURIComponent(current)}` : '/'
      await navigateTo(target)
    }
    throw apiErr
  }
}
