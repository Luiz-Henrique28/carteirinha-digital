<script setup lang="ts">
import { CheckCircle2, Clock, XCircle, AlertTriangle } from 'lucide-vue-next'
import type { PassStatus } from '~/types/pass'

const props = defineProps<{ status: PassStatus }>()

const map = {
  PENDING: { label: 'Pendente', cls: 'bg-warn-light text-warn', icon: Clock },
  APPROVED: { label: 'Aprovada', cls: 'bg-ok-light text-ok', icon: CheckCircle2 },
  REJECTED: { label: 'Recusada', cls: 'bg-bad-light text-bad', icon: XCircle },
  NEEDS_CORRECTION: { label: 'Correção', cls: 'bg-orange-100 text-orange-700', icon: AlertTriangle }
} as const
const cfg = computed(() => map[props.status])
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold" :class="cfg.cls">
    <component :is="cfg.icon" :size="13" aria-hidden="true" /> {{ cfg.label }}
  </span>
</template>
