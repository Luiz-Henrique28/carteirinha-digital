<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

defineProps<{
  modelValue: string
  label: string
  error?: string
  hint?: string
  disabled?: boolean
  placeholder?: string
  autocomplete?: string
}>()
defineEmits<{ 'update:modelValue': [value: string] }>()

const visible = ref(false)
</script>

<template>
  <AppInput
    :model-value="modelValue"
    :label="label"
    :type="visible ? 'text' : 'password'"
    :error="error"
    :hint="hint"
    :disabled="disabled"
    :placeholder="placeholder"
    :autocomplete="autocomplete"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template #suffix>
      <button
        v-if="!disabled"
        type="button"
        class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-page"
        :aria-label="visible ? 'Ocultar senha' : 'Mostrar senha'"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        <EyeOff v-if="visible" :size="18" />
        <Eye v-else :size="18" />
      </button>
    </template>
  </AppInput>
</template>
