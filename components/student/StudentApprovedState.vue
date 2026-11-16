<script setup lang="ts">
import type { CurrentPassResponse } from '~/types/pass'

const props = defineProps<{ data: CurrentPassResponse }>()
</script>

<template>
  <div class="mx-auto w-full max-w-[430px] space-y-4 px-4 pb-10">
    <div>
      <p class="eyebrow">Carteirinha ativa</p>
      <h1 class="mt-1 text-2xl font-extrabold">Olá, {{ firstName(data.profile.full_name) }}</h1>
    </div>
    <DigitalStudentCard :profile="data.profile" :pass="data.pass!" :settings="data.settings" />
  </div>
</template>
