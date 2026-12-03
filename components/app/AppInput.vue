<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    label: string
    type?: string
    error?: string
    hint?: string
    disabled?: boolean
    placeholder?: string
    maxlength?: number
    inputmode?: 'text' | 'numeric' | 'tel' | 'email'
    autocomplete?: string
    mask?: (v: string) => string
  }>(),
  { type: 'text', disabled: false }
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const id = useId()

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value
  emit('update:modelValue', props.mask ? props.mask(raw) : raw)
}
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-xs font-semibold text-ink-soft">{{ label }}</label>
    <div class="relative">
      <input
        :id="id"
        :value="modelValue"
        :type="type"
        :disabled="disabled"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :inputmode="inputmode"
        :autocomplete="autocomplete"
        :aria-invalid="!!error"
        :aria-describedby="error ? `${id}-err` : hint ? `${id}-hint` : undefined"
        class="h-12 w-full rounded-xl border bg-surface px-4 text-[15px] text-ink placeholder:text-ink-soft/60 disabled:bg-page disabled:text-ink-soft"
        :class="error ? 'border-bad' : 'border-line'"
        @input="onInput"
      />
      <div class="absolute inset-y-0 right-0 flex items-center pr-2"><slot name="suffix" /></div>
    </div>
    <p v-if="error" :id="`${id}-err`" role="alert" class="mt-1.5 text-xs font-medium text-bad">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="mt-1.5 text-xs text-ink-soft">{{ hint }}</p>
  </div>
</template>
