import type { CurrentPassResponse } from '~/types/pass'
import type { ApiError } from '~/composables/useApi'

export function useCurrentPass() {
  const data = useState<CurrentPassResponse | null>('current-pass', () => null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)

  async function refresh() {
    loading.value = true
    error.value = null
    try {
      data.value = await api<CurrentPassResponse>('/api/passes/current')
    } catch (e) {
      error.value = e as ApiError
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, refresh }
}
