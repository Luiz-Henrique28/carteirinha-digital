<script setup lang="ts">
import { Camera, Check, FileText, Upload } from 'lucide-vue-next'
import type { FileKind } from '~/utils/format'

const props = defineProps<{
  modelValue: File | null
  label: string
  hint: string
  kind: FileKind
  /** Há um arquivo já enviado (reenvio/renovação). */
  existing?: boolean
  existingUrl?: string | null
  required?: boolean
  error?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [file: File | null] }>()

const id = useId()
const input = ref<HTMLInputElement | null>(null)
const localError = ref('')
const previewUrl = ref<string | null>(null)

const accept = computed(() => (props.kind === 'photo' ? 'image/jpeg,image/webp' : 'application/pdf'))
const shownError = computed(() => localError.value || props.error || '')

watch(
  () => props.modelValue,
  (file) => {
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = file && props.kind === 'photo' ? URL.createObjectURL(file) : null
  }
)
onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})

function pick() {
  input.value?.click()
}

function onChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  const err = validateFile(file, props.kind)
  localError.value = err ?? ''
  if (!err) emit('update:modelValue', file)
}
</script>

<template>
  <div>
    <p :id="`${id}-label`" class="mb-1.5 text-xs font-semibold text-ink-soft">{{ label }}</p>
    <input :id="id" ref="input" type="file" class="sr-only" :accept="accept" :aria-labelledby="`${id}-label`" @change="onChange" />
    <div
      class="flex items-center gap-3 rounded-xl border-2 border-dashed p-3"
      :class="shownError ? 'border-bad bg-bad-light' : modelValue || existing ? 'border-ok/40 bg-ok-light/40' : 'border-line bg-surface'"
    >
      <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-page text-ink-soft">
        <img v-if="previewUrl" :src="previewUrl" alt="Prévia da foto selecionada" class="h-full w-full object-cover" />
        <img v-else-if="kind === 'photo' && existingUrl && !modelValue" :src="existingUrl" alt="Foto atual" class="h-full w-full object-cover" />
        <Camera v-else-if="kind === 'photo'" :size="22" />
        <FileText v-else :size="22" />
      </div>
      <div class="min-w-0 flex-1">
        <p v-if="modelValue" class="flex items-center gap-1 truncate text-sm font-semibold text-ok">
          <Check :size="14" /> {{ modelValue.name }} · {{ readableSize(modelValue.size) }}
        </p>
        <p v-else-if="existing" class="flex items-center gap-1 text-sm font-semibold text-ok">
          <Check :size="14" /> Arquivo atual mantido
        </p>
        <p v-else class="text-sm font-semibold text-ink">Selecionar arquivo<span v-if="required" class="text-bad"> *</span></p>
        <p class="text-xs text-ink-soft">{{ hint }}</p>
        <a
          v-if="existing && existingUrl && kind === 'pdf' && !modelValue"
          :href="existingUrl"
          target="_blank"
          rel="noopener"
          class="text-xs font-semibold text-brand underline"
        >Visualizar atual</a>
      </div>
      <button
        type="button"
        class="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink hover:bg-page"
        @click="pick"
      >
        <Upload :size="14" /> {{ modelValue || existing ? 'Trocar' : 'Escolher' }}
      </button>
    </div>
    <p v-if="shownError" role="alert" class="mt-1.5 text-xs font-medium text-bad">{{ shownError }}</p>
  </div>
</template>
