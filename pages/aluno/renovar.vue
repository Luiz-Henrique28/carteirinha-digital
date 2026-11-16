<script setup lang="ts">
import type { ApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'student' })

const { data, loading, error: loadError, refresh } = useCurrentPass()
const submitting = ref(false)
const error = ref('')

onMounted(async () => {
  await refresh()
  if (data.value && data.value.status !== 'NOT_REQUESTED') await navigateTo('/aluno')
})

async function submit(fd: FormData) {
  error.value = ''
  submitting.value = true
  try {
    // O semestre vem sempre do servidor (app_settings), nunca do navegador.
    await api('/api/passes', { method: 'POST', body: fd })
    await refresh()
    await navigateTo('/aluno')
  } catch (e) {
    error.value = (e as ApiError).message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <AppFormHeader badge="Renovação" back-to="/aluno" />
    <AppLoadingState v-if="!data && loading" />
    <AppErrorState v-else-if="loadError && !data" :message="loadError.message" @retry="refresh" />
    <template v-else-if="data">
      <div class="mx-auto w-full max-w-[860px] px-4 pb-6 pt-2">
        <p class="eyebrow">Renovação · {{ data.settings.active_semester }}</p>
        <h1 class="mt-2 text-[26px] font-extrabold">Confirme os dados do novo semestre</h1>
        <p class="mt-2 text-sm text-ink-soft">
          Sua foto será mantida. Informe seus dados escolares atuais e envie novamente os documentos do semestre.
        </p>
      </div>
      <StudentApplicationForm
        mode="renew"
        :loading="submitting"
        :error="error"
        submit-label="Enviar renovação"
        footer-text="Seus documentos são enviados com segurança."
        @submit="submit"
      />
    </template>
  </div>
</template>
