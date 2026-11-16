<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next'

withDefaults(defineProps<{ message: string; title?: string }>(), { title: 'Algo deu errado' })
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-bad-light text-bad"><AlertCircle :size="22" /></div>
    <p class="font-display font-bold">{{ title }}</p>
    <p class="max-w-sm text-sm text-ink-soft">{{ message }}</p>
    <AppButton variant="secondary" @click="$emit('retry')">Tentar novamente</AppButton>
  </div>
</template>
