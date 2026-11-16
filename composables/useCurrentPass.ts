import type { CurrentPassResponse } from '~/types/pass'
import type { ApiError } from '~/composables/useApi'

export function useCurrentPass() {
  const data = useState<CurrentPassResponse | null>('current-pass', () => null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const offline = useOfflineCard()

  async function refresh() {
    loading.value = true
    error.value = null
    try {
      const res = await api<CurrentPassResponse>('/api/passes/current')
      data.value = res
      if (res.status === 'APPROVED') {
        await offline.syncApproved(res)
      } else {
        await offline.clear()
      }
    } catch (e) {
      const apiErr = e as ApiError
      if (apiErr.network) {
        const cached = await offline.loadFallback()
        if (cached) {
          data.value = cached
          return
        }
      }
      error.value = apiErr
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, refresh }
}
