<script setup lang="ts">
import type { AdminListResponse, StatusFilter } from '~/types/admin'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const status = ref<StatusFilter>('ALL')
const search = ref('')
const debounced = ref('')
const data = ref<AdminListResponse | null>(null)
const loading = ref(false)
const error = ref<ApiError | null>(null)

let timer: ReturnType<typeof setTimeout> | null = null
watch(search, (v) => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => (debounced.value = v.trim()), 350)
})
onBeforeUnmount(() => timer && clearTimeout(timer))

async function load() {
  loading.value = true
  error.value = null
  try {
    data.value = await api<AdminListResponse>('/api/admin/passes', {
      query: { status: status.value, ...(debounced.value ? { search: debounced.value } : {}) }
    })
  } catch (e) {
    error.value = e as ApiError
  } finally {
    loading.value = false
  }
}

watch([status, debounced], load)
onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="eyebrow">Semestre vigente · {{ data?.semester ?? '—' }}</p>
        <h1 class="mt-1 text-2xl font-extrabold">Fila de triagem</h1>
        <p class="mt-1 text-sm text-ink-soft">Revise e acompanhe as solicitações de carteirinha.</p>
      </div>
      <AppButton to="/admin/configuracoes" variant="secondary">Configurar semestre</AppButton>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <AdminMetricCard label="Pendentes" :value="data?.counts.pending ?? 0" tone="warn" />
      <AdminMetricCard label="Aprovadas" :value="data?.counts.approved ?? 0" tone="ok" />
      <AdminMetricCard label="Reprovadas" :value="data?.counts.rejected ?? 0" tone="bad" />
      <AdminMetricCard label="Total no semestre" :value="data?.counts.total ?? 0" tone="neutral" />
    </div>

    <PassFilters v-model:search="search" v-model:status="status" />

    <AppLoadingState v-if="loading && !data" text="Carregando solicitações..." />
    <AppErrorState v-else-if="error && !data" :message="error.message" @retry="load" />
    <template v-else-if="data">
      <p v-if="error" role="alert" class="rounded-xl bg-bad-light p-3 text-sm text-bad">{{ error.message }}</p>
      <AppEmptyState
        v-if="data.items.length === 0"
        :title="debounced ? 'Nenhum resultado para a busca' : 'Nenhuma solicitação neste filtro'"
        :text="debounced ? 'Confira o nome ou CPF digitado.' : 'Quando houver solicitações, elas aparecerão aqui.'"
      />
      <div v-else :class="loading ? 'opacity-60 transition' : ''"><PassesTable :items="data.items" /></div>
    </template>
  </div>
</template>
