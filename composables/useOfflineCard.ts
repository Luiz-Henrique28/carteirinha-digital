import type { CurrentPassResponse } from '~/types/pass'

const STORAGE_KEY = 'cd_offline_card_v1'
const AVATAR_CACHE = 'cd-avatar-v1'
const AVATAR_REQ = '/__offline_avatar__'

interface OfflineCardPayload {
  syncedAt: string
  hasPhoto: boolean
  data: CurrentPassResponse
}

async function isSwActive(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false
  if (navigator.serviceWorker.controller) return true
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    return Boolean(reg?.active)
  } catch {
    return false
  }
}

async function cacheAvatar(photoUrl: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false
  try {
    const res = await fetch(photoUrl, { mode: 'cors' })
    if (!res.ok) return false
    const cache = await caches.open(AVATAR_CACHE)
    await cache.put(AVATAR_REQ, res.clone())
    return true
  } catch {
    return false
  }
}

async function readCachedAvatarUrl(): Promise<string | null> {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(AVATAR_CACHE)
    const match = await cache.match(AVATAR_REQ)
    if (!match) return null
    const blob = await match.blob()
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}

async function hasCachedAvatar(): Promise<boolean> {
  if (typeof caches === 'undefined') return false
  try {
    const cache = await caches.open(AVATAR_CACHE)
    return Boolean(await cache.match(AVATAR_REQ))
  } catch {
    return false
  }
}

export function useOfflineCard() {
  const offlineReady = useState<boolean>('offline-card-ready', () => false)
  const isOfflineFallback = useState<boolean>('offline-card-fallback', () => false)
  const syncedAt = useState<string | null>('offline-card-synced-at', () => null)

  /**
   * Salva apenas os dados mínimos da carteirinha aprovada e a foto 3x4.
   * Nunca grava tokens, cookies ou PDFs sensíveis.
   */
  async function syncApproved(payload: CurrentPassResponse) {
    if (typeof window === 'undefined' || payload.status !== 'APPROVED' || !payload.pass) {
      await clear()
      return
    }

    const hadPhotoUrl = Boolean(payload.profile.photo_url)
    const photoStored = payload.profile.photo_url ? await cacheAvatar(payload.profile.photo_url) : false

    const safePayload: OfflineCardPayload = {
      syncedAt: new Date().toISOString(),
      hasPhoto: hadPhotoUrl,
      data: {
        settings: { ...payload.settings },
        profile: {
          id: payload.profile.id,
          full_name: payload.profile.full_name,
          cpf: payload.profile.cpf,
          phone: payload.profile.phone,
          photo_url: null
        },
        pass: { ...payload.pass },
        status: 'APPROVED'
      }
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safePayload))
      syncedAt.value = safePayload.syncedAt
      isOfflineFallback.value = false
      const assetsOk = !hadPhotoUrl || photoStored
      const swOk = await isSwActive()
      offlineReady.value = swOk && assetsOk

      // Na primeira visita o Service Worker pode ainda estar instalando: atualiza assim que ativar.
      if (!swOk && assetsOk && 'serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => {
            if (reg?.active) offlineReady.value = true
          })
          .catch(() => {})
      }
    } catch {
      offlineReady.value = false
    }
  }

  /** Carrega a última carteirinha aprovada salva no dispositivo (somente em falha de rede). */
  async function loadFallback(): Promise<CurrentPassResponse | null> {
    if (typeof window === 'undefined') return null
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as OfflineCardPayload
      if (
        parsed.data?.status !== 'APPROVED' ||
        !parsed.data.pass ||
        parsed.data.pass.semester !== parsed.data.settings.active_semester
      ) {
        return null
      }

      const cachedPhotoUrl = parsed.hasPhoto ? await readCachedAvatarUrl() : null
      if (parsed.hasPhoto && !cachedPhotoUrl) return null

      const swOk = await isSwActive()
      syncedAt.value = parsed.syncedAt
      isOfflineFallback.value = true
      offlineReady.value = swOk

      return {
        ...parsed.data,
        profile: {
          ...parsed.data.profile,
          photo_url: cachedPhotoUrl
        }
      }
    } catch {
      return null
    }
  }

  /** Verifica se há carteirinha aprovada pronta para exibição offline. */
  async function checkAvailability(expectedSemester?: string): Promise<boolean> {
    if (typeof window === 'undefined') return false
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        offlineReady.value = false
        return false
      }
      const parsed = JSON.parse(raw) as OfflineCardPayload
      if (
        parsed.data?.status !== 'APPROVED' ||
        !parsed.data.pass ||
        (expectedSemester && parsed.data.pass.semester !== expectedSemester)
      ) {
        offlineReady.value = false
        return false
      }
      const photoOk = !parsed.hasPhoto || (await hasCachedAvatar())
      const swOk = await isSwActive()
      syncedAt.value = parsed.syncedAt
      offlineReady.value = swOk && photoOk
      return offlineReady.value
    } catch {
      offlineReady.value = false
      return false
    }
  }

  async function clear() {
    offlineReady.value = false
    isOfflineFallback.value = false
    syncedAt.value = null
    if (typeof window === 'undefined') return
    localStorage.removeItem(STORAGE_KEY)
    if (typeof caches !== 'undefined') {
      await caches.delete(AVATAR_CACHE).catch(() => {})
    }
  }

  return {
    offlineReady,
    isOfflineFallback,
    syncedAt,
    syncApproved,
    loadFallback,
    checkAvailability,
    clear
  }
}
