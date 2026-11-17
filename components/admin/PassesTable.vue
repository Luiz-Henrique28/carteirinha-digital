<script setup lang="ts">
import { ChevronLeft, ChevronRight, Eye } from 'lucide-vue-next'
import type { AdminPassItem } from '~/types/admin'

const props = defineProps<{ items: AdminPassItem[] }>()

const PAGE_SIZE = 10
const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(props.items.length / PAGE_SIZE)))
const visible = computed(() => props.items.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

// Qualquer mudança no resultado volta para a primeira página.
watch(
  () => props.items,
  () => (page.value = 1)
)

const dayText = (days: string[]) =>
  DAY_OPTIONS.filter((d) => days.includes(d.value))
    .map((d) => d.short)
    .join(', ')
</script>

<template>
  <div class="card overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[820px] text-left text-sm">
        <caption class="sr-only">Solicitações de carteirinha</caption>
        <thead class="bg-page text-xs font-bold uppercase tracking-wide text-ink-soft">
          <tr>
            <th scope="col" class="px-4 py-3">Enviado em</th>
            <th scope="col" class="px-4 py-3">Aluno</th>
            <th scope="col" class="px-4 py-3">CPF</th>
            <th scope="col" class="px-4 py-3">Instituição / curso</th>
            <th scope="col" class="px-4 py-3">Dias</th>
            <th scope="col" class="px-4 py-3">Status</th>
            <th scope="col" class="px-4 py-3"><span class="sr-only">Ação</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="p in visible" :key="p.id">
            <td class="whitespace-nowrap px-4 py-3 text-ink-soft">{{ formatDateTime(p.created_at) }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <img v-if="p.profiles.photo_url" :src="p.profiles.photo_url" :alt="`Foto de ${p.profiles.full_name}`" class="h-9 w-9 rounded-full object-cover" />
                <span v-else class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand" aria-hidden="true">
                  {{ initials(p.profiles.full_name) }}
                </span>
                <span class="font-semibold">{{ p.profiles.full_name }}</span>
              </div>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-ink-soft">{{ maskCpf(p.profiles.cpf) }}</td>
            <td class="px-4 py-3">
              <p class="font-semibold">{{ p.institution }}</p>
              <p class="text-xs text-ink-soft">{{ p.course }}</p>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-ink-soft">{{ dayText(p.days_of_week) }}</td>
            <td class="px-4 py-3"><AppStatusBadge :status="p.status" /></td>
            <td class="px-4 py-3 text-right">
              <AppButton v-if="p.status === 'PENDING'" :to="`/admin/revisao/${p.id}`" class="!min-h-10">
                Revisar
              </AppButton>
              <NuxtLink
                v-else
                :to="`/admin/revisao/${p.id}`"
                class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-soft transition hover:bg-page hover:text-ink"
                aria-label="Ver detalhes"
                title="Ver detalhes"
              >
                <Eye :size="18" aria-hidden="true" />
              </NuxtLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-soft">
      <p>Exibindo {{ visible.length }} de {{ items.length }}</p>
      <div class="flex items-center gap-2">
        <button type="button" class="flex h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40" :disabled="page <= 1" aria-label="Página anterior" @click="page--">
          <ChevronLeft :size="16" />
        </button>
        <span aria-live="polite">Página {{ page }} de {{ pages }}</span>
        <button type="button" class="flex h-9 w-9 items-center justify-center rounded-lg border border-line disabled:opacity-40" :disabled="page >= pages" aria-label="Próxima página" @click="page++">
          <ChevronRight :size="16" />
        </button>
      </div>
    </div>
  </div>
</template>
