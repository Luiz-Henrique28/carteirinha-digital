<script setup lang="ts">
const props = defineProps<{ open: boolean; title: string; description?: string }>()
const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
const titleId = useId()
let opener: HTMLElement | null = null

const focusable = () =>
  Array.from(panel.value?.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') ?? []).filter(
    (el) => !el.hasAttribute('disabled')
  )

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      opener = document.activeElement as HTMLElement | null
      await nextTick()
      ;(focusable()[0] ?? panel.value)?.focus()
    } else {
      opener?.focus()
    }
  }
)

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    emit('close')
    return
  }
  if (e.key !== 'Tab') return
  const els = focusable()
  if (!els.length) return
  const first = els[0]!
  const last = els[els.length - 1]!
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center" @mousedown.self="emit('close')">
      <div
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        class="card w-full max-w-md p-6"
        @keydown="onKeydown"
      >
        <h2 :id="titleId" class="text-lg font-extrabold">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-sm text-ink-soft">{{ description }}</p>
        <div class="mt-4"><slot /></div>
      </div>
    </div>
  </Teleport>
</template>
