<script setup lang="ts">
import { Check, Lock, X } from 'lucide-vue-next'
import type { PassStatus } from '~/types/pass'

const props = defineProps<{
  busy: boolean
  status: PassStatus
  reviewedAt?: string | null
  isClosedSemester?: boolean
  error?: string
}>()
const emit = defineEmits<{ approve: []; reject: [feedback: string] }>()

const approveOpen = ref(false)
const rejectOpen = ref(false)
const feedback = ref('')
const feedbackError = ref('')

const canApprove = computed(() => !props.isClosedSemester && props.status !== 'APPROVED')
const canReject = computed(() => !props.isClosedSemester && props.status !== 'REJECTED')
const isRevoking = computed(() => props.status === 'APPROVED')

const helperText = computed(() => {
  if (props.isClosedSemester) return 'Semestre encerrado — esta solicitação está em modo somente leitura.'
  if (props.status === 'APPROVED') {
    return props.reviewedAt ? `Solicitação aprovada em ${formatDateTime(props.reviewedAt)}.` : 'Solicitação já aprovada.'
  }
  if (props.status === 'REJECTED') {
    return props.reviewedAt
      ? `Solicitação reprovada em ${formatDateTime(props.reviewedAt)}. Você pode aprová-la caso tenha sido um engano.`
      : 'Solicitação reprovada. Você pode aprová-la caso tenha sido um engano.'
  }
  return 'Confira todos os documentos antes de decidir.'
})

function confirmReject() {
  if (feedback.value.trim().length < 5) {
    feedbackError.value = 'Informe o motivo com pelo menos 5 caracteres.'
    return
  }
  feedbackError.value = ''
  emit('reject', feedback.value.trim())
}
function confirmApprove() {
  emit('approve')
}
defineExpose({
  closeAll: () => {
    approveOpen.value = false
    rejectOpen.value = false
  }
})
</script>

<template>
  <div class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 backdrop-blur lg:left-[235px]">
    <div class="mx-auto flex max-w-[1100px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <p class="flex items-center gap-1.5 text-xs text-ink-soft">
        <Lock v-if="isClosedSemester" :size="14" class="shrink-0" aria-hidden="true" />
        {{ helperText }}
      </p>
      <div v-if="canApprove || canReject" class="flex flex-col gap-2 sm:flex-row">
        <AppButton
          v-if="canReject"
          :variant="isRevoking ? 'danger' : 'secondary'"
          :disabled="busy"
          @click="rejectOpen = true"
        >
          <X :size="16" aria-hidden="true" />
          {{ isRevoking ? 'Revogar / reprovar carteirinha' : 'Reprovar / pedir correção' }}
        </AppButton>
        <AppButton v-if="canApprove" variant="success" :disabled="busy" @click="approveOpen = true">
          <Check :size="16" aria-hidden="true" /> Aprovar solicitação
        </AppButton>
      </div>
    </div>
  </div>

  <AppDialog :open="approveOpen" title="Aprovar solicitação?" description="O aluno passará a ter a carteirinha ativa neste semestre." @close="approveOpen = false">
    <p v-if="error" role="alert" class="mb-3 rounded-lg bg-bad-light p-2 text-sm text-bad">{{ error }}</p>
    <div class="flex justify-end gap-2">
      <AppButton variant="secondary" :disabled="busy" @click="approveOpen = false">Cancelar</AppButton>
      <AppButton variant="success" :loading="busy" @click="confirmApprove">Confirmar aprovação</AppButton>
    </div>
  </AppDialog>

  <AppDialog
    :open="rejectOpen"
    :title="isRevoking ? 'Revogar carteirinha' : 'Reprovar solicitação'"
    description="O aluno verá este motivo e receberá o formulário completo para reenviar."
    @close="rejectOpen = false"
  >
    <label for="feedback" class="sr-only">Motivo da reprovação</label>
    <textarea
      id="feedback"
      v-model="feedback"
      rows="4"
      maxlength="500"
      placeholder="Descreva aqui o motivo que o aluno verá..."
      class="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink placeholder:text-ink-soft"
      :aria-invalid="!!feedbackError"
    />
    <p v-if="feedbackError || error" role="alert" class="mt-1 text-xs font-medium text-bad">{{ feedbackError || error }}</p>
    <div class="mt-4 flex justify-end gap-2">
      <AppButton variant="secondary" :disabled="busy" @click="rejectOpen = false">Cancelar</AppButton>
      <AppButton variant="danger" :loading="busy" @click="confirmReject">
        {{ isRevoking ? 'Confirmar revogação' : 'Confirmar reprovação' }}
      </AppButton>
    </div>
  </AppDialog>
</template>
