<script setup lang="ts">
import { ArrowLeft, RefreshCw } from 'lucide-vue-next'
import type { AdminPassDetail } from '~/types/admin'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const route = useRoute()
const id = route.params.id as string

const detail = ref<AdminPassDetail | null>(null)
const loading = ref(false)
const error = ref<ApiError | null>(null)
const busy = ref(false)
const actionError = ref('')

async function load() {
  loading.value = true
  error.value = null
  try {
    detail.value = await api<AdminPassDetail>(`/api/admin/passes/${id}`)
  } catch (e) {
    error.value = e as ApiError
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function review(body: { status: 'APPROVED' | 'REJECTED'; admin_feedback?: string }) {
  busy.value = true
  actionError.value = ''
  try {
    // A rota implementada no backend é POST (não PATCH).
    await api(`/api/admin/passes/${id}/review`, { method: 'POST', body })
    await navigateTo('/admin')
  } catch (e) {
    actionError.value = (e as ApiError).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="space-y-5 pb-28">
    <NuxtLink to="/admin" class="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
      <ArrowLeft :size="16" aria-hidden="true" /> Voltar para a fila
    </NuxtLink>

    <AppLoadingState v-if="loading && !detail" text="Carregando solicitação..." />
    <AppErrorState v-else-if="error && !detail" :message="error.message" @retry="load" />
    <template v-else-if="detail">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold">Revisar solicitação</h1>
          <p class="mt-1 text-sm text-ink-soft">Recebida em {{ formatDateTime(detail.pass.created_at) }}</p>
        </div>
        <div class="flex items-center gap-3">
          <AppStatusBadge :status="detail.pass.status" />
          <button type="button" class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-semibold" @click="load">
            <RefreshCw :size="14" aria-hidden="true" /> Atualizar links
          </button>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-[360px_1fr]">
        <StudentDetailsPanel :detail="detail" />
        <DocumentViewer :documents="detail.documents" />
      </div>

      <ReviewActions
        :busy="busy"
        :error="actionError"
        @approve="review({ status: 'APPROVED' })"
        @reject="(feedback) => review({ status: 'REJECTED', admin_feedback: feedback })"
      />
    </template>
  </div>
</template>
