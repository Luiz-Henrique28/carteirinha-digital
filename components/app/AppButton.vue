<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost'
    loading?: boolean
    disabled?: boolean
    block?: boolean
    type?: 'button' | 'submit'
    to?: string
  }>(),
  { variant: 'primary', loading: false, disabled: false, block: false, type: 'button' }
)

const styles: Record<string, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-line bg-surface text-ink hover:bg-page',
  danger: 'bg-bad text-white hover:bg-[#a82d2d]',
  success: 'bg-ok text-white hover:bg-[#126a4d]',
  ghost: 'text-brand hover:bg-brand-light'
}
const classes = computed(() => [
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
  styles[props.variant],
  props.block ? 'w-full' : ''
])
</script>

<template>
  <NuxtLink v-if="to && !disabled" :to="to" :class="classes"><slot /></NuxtLink>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading" :aria-busy="loading">
    <Loader2 v-if="loading" class="animate-spin" :size="18" aria-hidden="true" />
    <slot />
  </button>
</template>
