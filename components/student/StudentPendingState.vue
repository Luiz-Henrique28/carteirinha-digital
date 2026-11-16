<script setup lang="ts">
import { Check, Clock } from 'lucide-vue-next'
import type { CurrentPassResponse } from '~/types/pass'

const props = defineProps<{ data: CurrentPassResponse }>()
const pass = computed(() => props.data.pass!)
const dayLabels = computed(() =>
  DAY_OPTIONS.filter((d) => pass.value.days_of_week.includes(d.value)).map((d) => d.short).join(', ')
)
</script>

<template>
  <div class="mx-auto w-full max-w-[470px] space-y-4 px-4 pb-10">
    <section class="card p-6">
      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-warn-light text-warn" aria-hidden="true"><Clock :size="24" /></div>
      <p class="eyebrow mt-5">Solicitação enviada</p>
      <h1 class="mt-2 text-2xl font-extrabold">Sua solicitação está em análise</h1>
      <p class="mt-2 text-sm text-ink-soft">
        Seus dados e documentos para o semestre {{ pass.semester }} foram enviados e estão aguardando validação pela nossa equipe.
      </p>
    </section>

    <section class="card p-6">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-base font-extrabold">Resumo enviado</h2>
        <span class="rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold text-brand">{{ pass.semester }}</span>
      </div>
      <dl class="space-y-3 text-sm">
        <div><dt class="text-xs font-semibold text-ink-soft">Instituição</dt><dd class="font-semibold">{{ pass.institution }}</dd></div>
        <div><dt class="text-xs font-semibold text-ink-soft">Curso</dt><dd class="font-semibold">{{ pass.course }}</dd></div>
        <div><dt class="text-xs font-semibold text-ink-soft">Dias de aula</dt><dd class="font-semibold">{{ dayLabels }}</dd></div>
      </dl>
    </section>

    <section class="card p-6" aria-label="Andamento da solicitação">
      <ol class="space-y-5">
        <li class="flex items-center gap-3">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-ok text-white"><Check :size="16" /></span>
          <span class="text-sm font-semibold">Solicitação enviada</span>
        </li>
        <li class="flex items-center gap-3" aria-current="step">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-warn-light"><span class="h-3 w-3 rounded-full bg-warn-dot" /></span>
          <span class="text-sm font-semibold">Análise dos documentos <span class="font-normal text-ink-soft">· em andamento</span></span>
        </li>
        <li class="flex items-center gap-3 text-ink-soft">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-page"><span class="h-3 w-3 rounded-full border-2 border-line" /></span>
          <span class="text-sm font-semibold">Resultado</span>
        </li>
      </ol>
    </section>
  </div>
</template>
