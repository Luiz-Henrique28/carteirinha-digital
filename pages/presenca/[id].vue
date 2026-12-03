<script setup lang="ts">
import { CheckCircle, Clock, AlertCircle, CalendarCheck, XCircle } from 'lucide-vue-next'

definePageMeta({ middleware: 'presenca-auth' })

const route = useRoute()
const auth = useAuth()
const listaId = computed(() => route.params.id as string)
const {
  data, loading, error,
  confirmando, confirmarError,
  cancelando, cancelarError,
  dentroDoPeriodo, jaConfirmou, jaCancelou,
  carregar, confirmar, cancelar
} = usePresenca(listaId)

onMounted(async () => {
  const user = auth.user.value ?? (await auth.fetchMe(true))
  if (!user) {
    await navigateTo(`/?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  await carregar()
})

const fmtDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  })

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Recife' })

async function handleConfirmar() {
  await confirmar()
}

async function handleCancelar() {
  await cancelar()
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-10">
    <div class="card w-full max-w-sm p-7">

      <AppLoadingState v-if="!auth.user.value || loading" :text="!auth.user.value ? 'Verificando sessão...' : 'Carregando lista...'" />
      <AppErrorState v-else-if="error && !data" :message="error.message" @retry="carregar" />

      <template v-else-if="data">
        <!-- Cabeçalho -->
        <div class="mb-6 flex items-center gap-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand">
            <CalendarCheck :size="24" aria-hidden="true" />
          </div>
          <div>
            <p class="eyebrow">Lista de Presença</p>
            <h1 class="text-lg font-extrabold capitalize">{{ fmtDate(data.lista.data_referencia) }}</h1>
          </div>
        </div>

        <!-- Período -->
        <div class="mb-6 rounded-xl bg-surface-alt p-4 text-sm">
          <p class="font-semibold text-ink">Período de confirmação</p>
          <p class="mt-1 text-ink-soft">
            <Clock :size="14" class="mr-1 inline" />
            {{ fmtTime(data.lista.abre_em) }} – {{ fmtTime(data.lista.encerra_em) }}
          </p>
        </div>

        <!-- Já confirmou -->
        <div v-if="jaConfirmou" class="space-y-4">
          <div class="rounded-xl bg-ok-light p-5 text-center">
            <CheckCircle :size="36" class="mx-auto mb-2 text-ok" />
            <p class="text-base font-extrabold text-ok">Presença confirmada!</p>
            <p class="mt-1 text-sm text-ok/80">
              Registrada às {{ fmtTime(data.minha_presenca!.confirmado_em) }}
            </p>
          </div>
          <p v-if="cancelarError" class="rounded-xl bg-bad-light px-4 py-3 text-sm text-bad">
            {{ cancelarError }}
          </p>
          <AppButton
            v-if="dentroDoPeriodo"
            variant="danger"
            block
            :loading="cancelando"
            @click="handleCancelar"
          >
            <XCircle :size="18" aria-hidden="true" />
            Cancelar presença
          </AppButton>
        </div>

        <!-- Fora do período -->
        <div v-else-if="!dentroDoPeriodo" class="rounded-xl bg-warn-light p-5 text-center">
          <AlertCircle :size="36" class="mx-auto mb-2 text-warn" />
          <p class="text-base font-extrabold text-warn">Fora do período</p>
          <p class="mt-1 text-sm text-warn/80">
            A confirmação só é possível durante o horário da lista.
          </p>
        </div>

        <!-- Pode confirmar -->
        <template v-else>
          <div v-if="jaCancelou" class="mb-4 rounded-xl bg-bad-light px-4 py-3 text-center text-sm text-bad">
            Presença cancelada às {{ fmtTime(data.minha_presenca!.cancelado_em!) }}.
          </div>
          <p v-if="confirmarError" class="mb-4 rounded-xl bg-bad-light px-4 py-3 text-sm text-bad">
            {{ confirmarError }}
          </p>
          <AppButton block :loading="confirmando" @click="handleConfirmar">
            <CheckCircle :size="18" aria-hidden="true" />
            Confirmar presença
          </AppButton>
        </template>
      </template>

    </div>
  </div>
</template>
