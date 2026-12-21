<script setup lang="ts">
import { WifiOff } from 'lucide-vue-next'
import type { CurrentPassResponse } from '~/types/pass'

const props = defineProps<{ data: CurrentPassResponse }>()

const { offlineReady, isOfflineFallback, syncedAt, checkAvailability } = useOfflineCard()
const { refresh } = useCurrentPass()

const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)
const showOfflineBanner = computed(() => isOfflineFallback.value || !isOnline.value)

function handleOffline() {
  isOnline.value = false
}

function handleOnline() {
  isOnline.value = true
  void refresh()
}

onMounted(() => {
  void checkAvailability(props.data.pass?.semester)
  window.addEventListener('offline', handleOffline)
  window.addEventListener('online', handleOnline)
})

onBeforeUnmount(() => {
  window.removeEventListener('offline', handleOffline)
  window.removeEventListener('online', handleOnline)
})
</script>

<template>
  <div class="mx-auto w-full max-w-[430px] space-y-4 px-4 pb-10">
    <div>
      <p class="eyebrow">Carteirinha ativa</p>
      <h1 class="mt-1 text-2xl font-extrabold">Olá, {{ firstName(data.profile.full_name) }}</h1>
    </div>

    <div
      v-if="showOfflineBanner"
      role="status"
      aria-live="polite"
      class="flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn-light p-3.5 text-xs text-warn"
    >
      <WifiOff :size="16" class="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p class="font-bold">Sem conexão com a internet</p>
        <p class="mt-0.5">
          A validação usa os dados salvos no dispositivo<template v-if="syncedAt"> (sincronizados em {{ formatDateTime(syncedAt) }})</template>.
        </p>
      </div>
    </div>

    <DigitalStudentCard :profile="data.profile" :pass="data.pass!" :settings="data.settings" />

    <p v-if="offlineReady && !showOfflineBanner" class="text-center text-xs text-ink-soft">
      Esta carteirinha está disponível mesmo sem internet.
    </p>
  </div>
</template>
