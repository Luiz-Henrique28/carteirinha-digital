<script setup lang="ts">
import { LogOut } from 'lucide-vue-next'

const auth = useAuth()
const loggingOut = ref(false)

async function out() {
  loggingOut.value = true
  await auth.logout()
}
</script>

<template>
  <header class="mx-auto flex w-full max-w-[470px] items-center justify-between px-4 py-4">
    <AppBrand compact />
    <button
      type="button"
      class="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-soft hover:bg-page disabled:opacity-60"
      aria-label="Sair"
      title="Sair"
      :disabled="loggingOut"
      @click="out"
    >
      <LogOut :size="18" />
    </button>
  </header>
</template>
