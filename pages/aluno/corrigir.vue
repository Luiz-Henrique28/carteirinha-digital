<script setup lang="ts">
import type { ApiError } from '~/composables/useApi'
import type { ApplicationInitial } from '~/types/pass'

definePageMeta({ middleware: 'student' })

const { data, loading, error: loadError, refresh } = useCurrentPass()
const submitting = ref(false)
const error = ref('')

onMounted(async () => {
  await refresh()
  // Só quem foi recusado reenvia; qualquer outro estado volta ao painel.
  if (data.value && data.value.status !== 'REJECTED') await navigateTo('/aluno')
})

const initial = computed<ApplicationInitial | undefined>(() =>
  data.value?.pass
    ? {
        full_name: data.value.profile.full_name,
        phone: data.value.profile.phone,
        institution: data.value.pass.institution,
        course: data.value.pass.course,
        days: data.value.pass.days_of_week
      }
    : undefined
)

async function submit(fd: FormData) {
  error.value = ''
  submitting.value = true
  try {
    // Reenvio completo: o servidor volta a solicitação para PENDING.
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
    <AppFormHeader badge="Reenvio" back-to="/aluno" />
    <AppLoadingState v-if="!data && loading" />
    <AppErrorState v-else-if="loadError && !data" :message="loadError.message" @retry="refresh" />
    <template v-else-if="data?.pass && initial">
      <div class="mx-auto w-full max-w-[860px] space-y-4 px-4 pb-6 pt-2">
        <div>
          <p class="eyebrow !text-bad">Solicitação recusada</p>
          <h1 class="mt-2 text-[26px] font-extrabold">Revise sua solicitação completa</h1>
          <p class="mt-2 text-sm text-ink-soft">
            Seus dados anteriores já estão preenchidos. Confira todas as informações, substitua os arquivos necessários e envie novamente.
          </p>
        </div>
        <section class="rounded-2xl border border-bad/30 bg-bad-light p-4" aria-label="Motivo informado pela equipe">
          <h2 class="text-sm font-extrabold text-bad">Motivo informado pela equipe</h2>
          <p class="mt-1 whitespace-pre-line text-sm text-[#7a1f1f] dark:text-red-100">{{ data.pass.admin_feedback || 'Nenhum motivo foi informado.' }}</p>
        </section>
      </div>
      <StudentApplicationForm
        mode="resubmit"
        :cpf="data.profile.cpf"
        :initial="initial"
        :loading="submitting"
        :error="error"
        submit-label="Reenviar solicitação completa"
        footer-text="Revise todos os campos. O reenvio voltará para “Em análise”."
        @submit="submit"
      />
    </template>
  </div>
</template>
