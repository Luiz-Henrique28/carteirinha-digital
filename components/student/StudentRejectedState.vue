<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { CurrentPassResponse } from '~/types/pass'

const props = defineProps<{ data: CurrentPassResponse }>()
const pass = computed(() => props.data.pass!)
</script>

<template>
  <div class="mx-auto w-full max-w-[470px] space-y-4 px-4 pb-10">
    <section class="card p-6">
      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-bad-light text-bad" aria-hidden="true"><X :size="24" /></div>
      <p class="eyebrow mt-5 !text-bad">Solicitação recusada</p>
      <h1 class="mt-2 text-2xl font-extrabold">Sua solicitação não foi aprovada</h1>
      <p class="mt-2 text-sm text-ink-soft">
        Leia o motivo informado pela equipe e revise o formulário completo antes de enviar uma nova solicitação.
      </p>
      <AppButton to="/aluno/corrigir" block class="mt-5">Revisar formulário e reenviar</AppButton>
    </section>

    <section class="card p-6">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="text-base font-extrabold">Motivo da recusa</h2>
        <span class="rounded-full bg-bad-light px-2.5 py-1 text-xs font-bold text-bad">Feedback da equipe</span>
      </div>
      <p class="whitespace-pre-line rounded-xl bg-bad-light p-4 text-sm text-[#7a1f1f] dark:text-red-100">
        {{ pass.admin_feedback || 'Nenhum motivo foi informado.' }}
      </p>
      <p class="mt-4 text-xs text-ink-soft">Solicitação enviada em: {{ formatDateTime(pass.created_at) }}</p>
    </section>
  </div>
</template>
