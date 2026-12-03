import type {
  PresencaStatusResponse,
  ConfirmarPresencaResponse,
  CancelarPresencaResponse,
  AdminPresencaListResponse,
  AdminPresencaAlunosResponse,
  ListaPresenca
} from '~/types/presenca'
import type { ApiError } from '~/composables/useApi'

// ─── Aluno ────────────────────────────────────────────────────────────────────

export function usePresenca(listaId: Ref<string> | string) {
  const id = isRef(listaId) ? listaId : ref(listaId)

  const data = ref<PresencaStatusResponse | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const confirmando = ref(false)
  const confirmarError = ref<string | null>(null)
  const cancelando = ref(false)
  const cancelarError = ref<string | null>(null)

  async function carregar() {
    loading.value = true
    error.value = null
    try {
      data.value = await api<PresencaStatusResponse>(`/api/presenca/${id.value}`)
    } catch (e) {
      error.value = e as ApiError
    } finally {
      loading.value = false
    }
  }

  async function confirmar(): Promise<ConfirmarPresencaResponse | null> {
    confirmando.value = true
    confirmarError.value = null
    cancelarError.value = null
    try {
      const res = await api<ConfirmarPresencaResponse>(`/api/presenca/${id.value}/confirmar`, {
        method: 'POST'
      })
      if (data.value && res.confirmado) {
        data.value.minha_presenca = {
          id: res.id!,
          lista_id: res.lista_id!,
          aluno_id: res.aluno_id!,
          confirmado_em: res.confirmado_em!,
          cancelado_em: null
        }
      }
      return res
    } catch (e) {
      const err = e as ApiError
      confirmarError.value = err.message
      return null
    } finally {
      confirmando.value = false
    }
  }

  async function cancelar(): Promise<CancelarPresencaResponse | null> {
    cancelando.value = true
    cancelarError.value = null
    confirmarError.value = null
    try {
      const res = await api<CancelarPresencaResponse>(`/api/presenca/${id.value}/cancelar`, {
        method: 'POST'
      })
      if (data.value && res.cancelado) {
        data.value.minha_presenca = {
          id: res.id!,
          lista_id: res.lista_id!,
          aluno_id: res.aluno_id!,
          confirmado_em: res.confirmado_em!,
          cancelado_em: res.cancelado_em!
        }
      }
      return res
    } catch (e) {
      const err = e as ApiError
      cancelarError.value = err.message
      return null
    } finally {
      cancelando.value = false
    }
  }

  /** true se agora está dentro da janela de abertura */
  const dentroDoPeriodo = computed(() => {
    if (!data.value) return false
    const agora = new Date().getTime()
    const abre = new Date(data.value.lista.abre_em).getTime()
    const encerra = new Date(data.value.lista.encerra_em).getTime()
    return agora >= abre && agora < encerra
  })

  const jaConfirmou = computed(
    () => !!data.value?.minha_presenca && !data.value.minha_presenca.cancelado_em
  )
  const jaCancelou = computed(() => !!data.value?.minha_presenca?.cancelado_em)

  return {
    data, loading, error,
    confirmando, confirmarError,
    cancelando, cancelarError,
    dentroDoPeriodo, jaConfirmou, jaCancelou,
    carregar, confirmar, cancelar
  }
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export function usePresencaAdmin() {
  const listas = ref<AdminPresencaListResponse['items']>([])
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const criando = ref(false)
  const criarError = ref<string | null>(null)
  const atualizandoId = ref<string | null>(null)
  const atualizarError = ref<string | null>(null)
  const excluindoId = ref<string | null>(null)
  const excluirError = ref<string | null>(null)

  async function carregarListas() {
    loading.value = true
    error.value = null
    try {
      const res = await api<AdminPresencaListResponse>('/api/admin/presenca')
      listas.value = res.items
    } catch (e) {
      error.value = e as ApiError
    } finally {
      loading.value = false
    }
  }

  async function criarLista(payload: {
    data_referencia: string
    abre_em: string
    encerra_em: string
  }): Promise<ListaPresenca | null> {
    criando.value = true
    criarError.value = null
    try {
      const res = await api<{ lista: ListaPresenca }>('/api/admin/presenca', {
        method: 'POST',
        body: payload
      })
      listas.value.unshift({ ...res.lista, total_confirmados: 0 })
      return res.lista
    } catch (e) {
      criarError.value = (e as ApiError).message
      return null
    } finally {
      criando.value = false
    }
  }

  async function atualizarLista(
    listaId: string,
    payload: { abre_em: string; encerra_em: string }
  ): Promise<ListaPresenca | null> {
    atualizandoId.value = listaId
    atualizarError.value = null
    try {
      const res = await api<{ lista: ListaPresenca }>(`/api/admin/presenca/${listaId}`, {
        method: 'PATCH',
        body: payload
      })
      const idx = listas.value.findIndex((l) => l.id === listaId)
      if (idx !== -1) {
        listas.value[idx] = { ...res.lista, total_confirmados: listas.value[idx]!.total_confirmados }
      }
      return res.lista
    } catch (e) {
      atualizarError.value = (e as ApiError).message
      return null
    } finally {
      atualizandoId.value = null
    }
  }

  async function excluirLista(listaId: string): Promise<boolean> {
    excluindoId.value = listaId
    excluirError.value = null
    try {
      await api(`/api/admin/presenca/${listaId}`, { method: 'DELETE' })
      listas.value = listas.value.filter((l) => l.id !== listaId)
      return true
    } catch (e) {
      excluirError.value = (e as ApiError).message
      return false
    } finally {
      excluindoId.value = null
    }
  }

  async function carregarAlunos(listaId: string): Promise<AdminPresencaAlunosResponse | null> {
    try {
      return await api<AdminPresencaAlunosResponse>(`/api/admin/presenca/${listaId}/alunos`)
    } catch {
      return null
    }
  }

  /** URL pública do link de presença */
  function linkPresenca(listaId: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/presenca/${listaId}`
    }
    return `/presenca/${listaId}`
  }

  return {
    listas, loading, error,
    criando, criarError,
    atualizandoId, atualizarError,
    excluindoId, excluirError,
    carregarListas, criarLista, atualizarLista, excluirLista, carregarAlunos, linkPresenca
  }
}
