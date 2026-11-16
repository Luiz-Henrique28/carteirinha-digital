<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'
import type { AdminSettingsResponse } from '~/types/admin'
import type { AppSettings } from '~/types/pass'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const settings = ref<AppSettings | null>(null)
const loading = ref(false)
const loadError = ref<ApiError | null>(null)
const saving = ref(false)
const saveError = ref('')
const saved = ref(false)

async function load() {
  loading.value = true
  loadError.value = null
  try {
    settings.value = (await api<AdminSettingsResponse>('/api/admin/settings')).settings
  } catch (e) {
    loadError.value = e as ApiError
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function save(values: AppSettings) {
  saving.value = true
  saveError.value = ''
  saved.value = false
  try {
    const res = await api<AdminSettingsResponse>('/api/admin/settings', { method: 'PATCH', body: values })
    settings.value = res.settings
    saved.value = true
  } catch (e) {
    saveError.value = (e as ApiError).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="max-w-3xl space-y-6">
    <div>
      <p class="eyebrow">Administração</p>
      <h1 class="mt-1 text-2xl font-extrabold">Configurações do sistema</h1>
      <p class="mt-1 text-sm text-ink-soft">Defina o semestre vigente e a aparência da carteirinha.</p>
    </div>

    <AppLoadingState v-if="loading && !settings" />
    <AppErrorState v-else-if="loadError && !settings" :message="loadError.message" @retry="load" />
    <template v-else-if="settings">
      <p v-if="saved" role="status" aria-live="polite" class="flex items-center gap-2 rounded-xl bg-ok-light p-3 text-sm font-semibold text-ok">
        <CheckCircle2 :size="18" aria-hidden="true" /> Configurações salvas
      </p>
      <SystemSettingsForm :settings="settings" :saving="saving" :error="saveError" @save="save" />
    </template>
  </div>
</template>
