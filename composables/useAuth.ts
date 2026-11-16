import type { AuthUser, MeResponse } from '~/types/auth'

export function useAuth() {
  const user = useState<AuthUser | null>('auth-user', () => null)
  const loaded = useState<boolean>('auth-loaded', () => false)
  const sessionExpired = useState<boolean>('auth-expired', () => false)

  async function fetchMe(force = false): Promise<AuthUser | null> {
    if (loaded.value && !force) return user.value
    try {
      const res = await $fetch<MeResponse>('/api/auth/me')
      user.value = res.user
    } catch {
      user.value = null
    }
    loaded.value = true
    return user.value
  }

  function setUser(u: AuthUser | null) {
    user.value = u
    loaded.value = true
    if (u) sessionExpired.value = false
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      await useOfflineCard().clear()
      user.value = null
      loaded.value = true
      await navigateTo('/')
    }
  }

  return { user, loaded, sessionExpired, fetchMe, setUser, logout }
}
