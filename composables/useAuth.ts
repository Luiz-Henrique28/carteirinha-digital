import type { AuthUser, MeResponse } from '~/types/auth'

export function useAuth() {
  const user = useState<AuthUser | null>('auth-user', () => null)
  const loaded = useState<boolean>('auth-loaded', () => false)
  const sessionExpired = useState<boolean>('auth-expired', () => false)
  const networkError = useState<boolean>('auth-network-error', () => false)

  async function fetchMe(force = false): Promise<AuthUser | null> {
    if (loaded.value && !force) return user.value
    networkError.value = false
    try {
      const res = await $fetch<MeResponse>('/api/auth/me')
      user.value = res.user
    } catch (e) {
      const apiErr = toApiError(e)
      networkError.value = apiErr.network
      user.value = null
    }
    loaded.value = true
    return user.value
  }

  function setUser(u: AuthUser | null) {
    user.value = u
    loaded.value = true
    networkError.value = false
    if (u) sessionExpired.value = false
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      await useOfflineCard().clear()
      user.value = null
      loaded.value = true
      networkError.value = false
      await navigateTo('/')
    }
  }

  return { user, loaded, sessionExpired, networkError, fetchMe, setUser, logout }
}
