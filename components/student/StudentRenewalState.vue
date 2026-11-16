<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'

defineProps<{ semester: string }>()
</script>

<template>
  <div class="mx-auto w-full max-w-[470px] space-y-4 px-4 pb-10">
    <section class="card p-6">
      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand" aria-hidden="true"><RefreshCw :size="24" /></div>
      <p class="eyebrow mt-5">Novo semestre</p>
      <h1 class="mt-2 text-2xl font-extrabold">Renovação {{ semester }} disponível</h1>
      <p class="mt-2 text-sm text-ink-soft">
        Um novo semestre foi aberto. Envie seus dados e documentos atualizados para emitir a carteirinha de {{ semester }}.
      </p>
      <AppButton to="/aluno/renovar" block class="mt-5">Solicitar renovação</AppButton>
    </section>
  </div>
</template>
