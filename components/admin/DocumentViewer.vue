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

    <!-- Mantém os 3 iframes montados para carregar em paralelo e trocar de aba sem re-download -->
    <template v-for="t in tabs" :key="t.key">
      <iframe
        v-if="t.url"
        v-show="active === t.key"
        :src="t.url"
        :title="`Documento: ${t.label}`"
        class="min-h-[460px] w-full flex-1"
      />
      <div
        v-else
        v-show="active === t.key"
        class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-ink-soft"
      >
        <FileText :size="28" aria-hidden="true" />
        <p class="text-sm">Documento indisponível.</p>
      </div>
    </template>
  </section>
</template>
