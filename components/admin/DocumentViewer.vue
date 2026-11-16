<script setup lang="ts">
import { FileText } from 'lucide-vue-next'
import type { AdminPassDetail } from '~/types/admin'

const props = defineProps<{ documents: AdminPassDetail['documents'] }>()

const tabs = computed(() => [
  { key: 'rg', label: 'RG', url: props.documents.id_doc_url },
  { key: 'res', label: 'Residência', url: props.documents.residence_doc_url },
  { key: 'mat', label: 'Matrícula', url: props.documents.enrollment_doc_url }
])
const active = ref('rg')
const current = computed(() => tabs.value.find((t) => t.key === active.value))
</script>

<template>
  <section class="card flex min-h-[520px] flex-col overflow-hidden" aria-label="Visualizador de documentos">
    <div class="flex gap-1 border-b border-line p-2" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        role="tab"
        :aria-selected="active === t.key"
        class="min-h-10 rounded-lg px-4 text-sm font-semibold"
        :class="active === t.key ? 'bg-brand-light text-brand' : 'text-ink-soft hover:bg-page'"
        @click="active = t.key"
      >
        {{ t.label }}
      </button>
    </div>
    <iframe v-if="current?.url" :key="current.key" :src="current.url" :title="`Documento: ${current.label}`" class="min-h-[460px] w-full flex-1" />
    <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-ink-soft">
      <FileText :size="28" aria-hidden="true" />
      <p class="text-sm">Documento indisponível.</p>
    </div>
  </section>
</template>
