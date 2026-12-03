<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '~/composables/useTheme'

defineProps<{ showLabel?: boolean }>()
const { isDark, toggleTheme } = useTheme()
</script>

<template>
  <button
    type="button"
    class="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-page hover:text-ink"
    :class="showLabel ? 'min-h-10 w-full justify-start px-3 text-sm font-semibold' : 'h-9 w-9'"
    :aria-label="isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
    :title="isDark ? 'Modo claro' : 'Modo escuro'"
    @click="toggleTheme"
  >
    <Sun v-if="isDark" :size="17" aria-hidden="true" />
    <Moon v-else :size="17" aria-hidden="true" />
    <span v-if="showLabel">{{ isDark ? 'Modo claro' : 'Modo escuro' }}</span>
  </button>
</template>
