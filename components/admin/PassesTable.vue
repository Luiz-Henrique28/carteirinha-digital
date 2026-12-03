<script setup lang="ts">
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Eye } from 'lucide-vue-next'
import type { AdminPassItem, AdminPagination } from '~/types/admin'

const props = defineProps<{
  items: AdminPassItem[]
  pagination?: AdminPagination
}>()
const emit = defineEmits<{ 'update:page': [page: number] }>()

const page = computed(() => props.pagination?.page ?? 1)
const pages = computed(() => props.pagination?.totalPages ?? 1)
const total = computed(() => props.pagination?.total ?? props.items.length)

/** Gera sequência compacta de páginas com reticências: [1, '...', 4, 5, 6, '...', 32]. */
const pageNumbers = computed<(number | '...')[]>(() => {
  const cur = page.value
  const last = pages.value
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  const list: (number | '...')[] = [1]
  const start = Math.max(2, cur - 1)
  const end = Math.min(last - 1, cur + 1)
  if (start > 2) list.push('...')
  for (let i = start; i <= end; i++) list.push(i)
  if (end < last - 1) list.push('...')
  list.push(last)
  return list
})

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
          <tr v-for="p in items" :key="p.id">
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
                class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-page hover:text-ink"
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
    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-ink-soft">
      <p>Exibindo {{ items.length }} de {{ total }}</p>
      <nav class="flex items-center gap-1" aria-label="Paginação">
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page disabled:opacity-40"
          :disabled="page <= 1"
          aria-label="Primeira página"
          title="Primeira página"
          @click="emit('update:page', 1)"
        >
          <ChevronsLeft :size="16" />
        </button>
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page disabled:opacity-40"
          :disabled="page <= 1"
          aria-label="Página anterior"
          title="Página anterior"
          @click="emit('update:page', page - 1)"
        >
          <ChevronLeft :size="16" />
        </button>

        <template v-for="(n, idx) in pageNumbers" :key="`${n}-${idx}`">
          <span v-if="n === '...'" class="hidden px-1.5 sm:inline" aria-hidden="true">...</span>
          <button
            v-else
            type="button"
            class="hidden h-9 min-w-9 items-center justify-center rounded-lg border px-2 font-semibold sm:inline-flex"
            :class="n === page ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink hover:bg-page'"
            :aria-current="n === page ? 'page' : undefined"
            @click="emit('update:page', n)"
          >
            {{ n }}
          </button>
        </template>

        <span class="px-2 sm:hidden" aria-live="polite">{{ page }} / {{ pages }}</span>

        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page disabled:opacity-40"
          :disabled="page >= pages"
          aria-label="Próxima página"
          title="Próxima página"
          @click="emit('update:page', page + 1)"
        >
          <ChevronRight :size="16" />
        </button>
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-page disabled:opacity-40"
          :disabled="page >= pages"
          aria-label="Última página"
          title="Última página"
          @click="emit('update:page', pages)"
        >
          <ChevronsRight :size="16" />
        </button>
      </nav>
    </div>
  </div>
</template>
