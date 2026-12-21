<script setup lang="ts">
import { Check, WifiOff } from 'lucide-vue-next'
import type { CurrentPassResponse } from '~/types/pass'

const props = defineProps<{ data: CurrentPassResponse }>()

const { offlineReady, isOfflineFallback, syncedAt, checkAvailability } = useOfflineCard()

onMounted(() => {
  void checkAvailability(props.data.pass?.semester)
})
</script>

<template>
  <div class="mx-auto w-full max-w-[430px] space-y-4 px-4 pb-10">
    <div class="flex items-end justify-between gap-2">
      <div>
        <p class="eyebrow">Carteirinha ativa</p>
        <h1 class="mt-1 text-2xl font-extrabold">Olá, {{ firstName(data.profile.full_name) }}</h1>
      </div>
      <span
        v-if="offlineReady"
        class="inline-flex items-center gap-1 rounded-full bg-ok-light px-2.5 py-1 text-xs font-bold text-ok"
      >
        <Check :size="13" aria-hidden="true" /> Salva offline
      </span>
    </div>

    <div
      v-if="isOfflineFallback"
      role="status"
      aria-live="polite"
      class="flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn-light p-3.5 text-xs text-warn"
    >
      <WifiOff :size="16" class="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p class="font-bold">Sem conexão com a internet</p>
        <p class="mt-0.5">
          A validação usa os dados salvos no dispositivo (sincronizados em {{ formatDateTime(syncedAt) }}).
        </p>
      </div>
    </div>

    <DigitalStudentCard :profile="data.profile" :pass="data.pass!" :settings="data.settings" />

    <p v-if="offlineReady && !isOfflineFallback" class="text-center text-xs text-ink-soft">
      Esta carteirinha está disponível mesmo sem internet.
    </p>
  </div>
</template>
