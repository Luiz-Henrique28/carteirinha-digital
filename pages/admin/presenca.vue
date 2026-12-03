<script setup lang="ts">
import { Plus, Copy, Users, Check, CalendarClock, Trash2, Pencil, ChevronDown, ChevronRight } from 'lucide-vue-next'
import type { AdminPresencaAlunosResponse, ListaPresencaComContagem } from '~/types/presenca'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const {
  listas, loading, error,
  criando, criarError,
  atualizandoId, atualizarError,
  excluindoId, excluirError,
  carregarListas, criarLista, atualizarLista, excluirLista, carregarAlunos, linkPresenca
} = usePresencaAdmin()

onMounted(carregarListas)

// ── Relógio reativo para status Aberta / Fechada / Agendada ──
const agoraMs = ref(Date.now())
let clockTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  clockTimer = setInterval(() => {
    agoraMs.value = Date.now()
  }, 15_000)
})
onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer)
})

function statusLista(lista: { abre_em: string; encerra_em: string }) {
  const abre = new Date(lista.abre_em).getTime()
  const encerra = new Date(lista.encerra_em).getTime()
  if (agoraMs.value < abre) return { label: 'Agendada', cls: 'bg-warn-light text-warn' }
  if (agoraMs.value < encerra) return { label: 'Aberta', cls: 'bg-ok-light text-ok' }
  return { label: 'Fechada', cls: 'bg-bad-light text-bad' }
}

function toRecifeInput(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
    .format(new Date(iso))
    .replace(' ', 'T')
}

// ── Formulário de nova lista ──
const showForm = ref(false)
const formData = ref({ data_referencia: '', abre_em: '', encerra_em: '' })

function hojeLocal() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Recife' })
}

function toRecifeIso(localValue: string): string {
  // <input type="datetime-local"> retorna YYYY-MM-DDTHH:mm
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localValue)) {
    return `${localValue}:00-03:00`
  }
  return localValue
}

function resetForm() {
  const hoje = hojeLocal()
  formData.value = {
    data_referencia: hoje,
    abre_em: `${hoje}T06:00`,
    encerra_em: `${hoje}T08:00`
  }
}

function abrirForm() {
  resetForm()
  showForm.value = true
}

async function submeter() {
  const lista = await criarLista({
    data_referencia: formData.value.data_referencia,
    abre_em: toRecifeIso(formData.value.abre_em),
    encerra_em: toRecifeIso(formData.value.encerra_em)
  })
  if (lista) showForm.value = false
}

// ── Copiar link ──
const copiadoId = ref<string | null>(null)
async function copiarLink(id: string) {
  try {
    await navigator.clipboard.writeText(linkPresenca(id))
    copiadoId.value = id
    setTimeout(() => { copiadoId.value = null }, 2000)
  } catch {}
}

// ── Editar horários da lista ──
const editandoId = ref<string | null>(null)
const editForm = ref({ abre_em: '', encerra_em: '' })

function abrirEdicao(lista: ListaPresencaComContagem) {
  atualizarError.value = null
  editandoId.value = lista.id
  editForm.value = {
    abre_em: toRecifeInput(lista.abre_em),
    encerra_em: toRecifeInput(lista.encerra_em)
  }
}

async function salvarEdicao(id: string) {
  const updated = await atualizarLista(id, {
    abre_em: toRecifeIso(editForm.value.abre_em),
    encerra_em: toRecifeIso(editForm.value.encerra_em)
  })
  if (updated) {
    editandoId.value = null
    if (listaAtiva.value?.id === id) {
      listaAtiva.value = { ...listaAtiva.value, abre_em: updated.abre_em, encerra_em: updated.encerra_em }
    }
  }
}

// ── Excluir lista ──
const confirmarExclusaoId = ref<string | null>(null)

async function confirmarExclusao(id: string) {
  const ok = await excluirLista(id)
  if (ok) {
    confirmarExclusaoId.value = null
    if (listaAtiva.value?.id === id) {
      listaAtiva.value = null
      detalhes.value = null
    }
  }
}

// ── Ver alunos por faculdade ──
const detalhes = ref<AdminPresencaAlunosResponse | null>(null)
const detalhesLoading = ref(false)
const listaAtiva = ref<ListaPresencaComContagem | null>(null)
const aguardandoAbertos = ref<Record<string, boolean>>({})
const abaAtiva = ref<'confirmados' | 'cancelados'>('confirmados')

async function verAlunos(lista: ListaPresencaComContagem) {
  listaAtiva.value = lista
  aguardandoAbertos.value = {}
  abaAtiva.value = 'confirmados'
  detalhesLoading.value = true
  detalhes.value = await carregarAlunos(lista.id)
  detalhesLoading.value = false
}

function toggleAguardando(institution: string) {
  aguardandoAbertos.value[institution] = !aguardandoAbertos.value[institution]
}

const fmtDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC'
  })

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Recife' })
</script>

<template>
  <div class="space-y-6">
    <!-- Cabeçalho -->
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="eyebrow">Transporte</p>
        <h1 class="mt-1 text-2xl font-extrabold">Listas de Presença</h1>
        <p class="mt-1 text-sm text-ink-soft">Crie a lista do dia e compartilhe o link com os alunos.</p>
      </div>
      <AppButton @click="abrirForm">
        <Plus :size="18" aria-hidden="true" /> Nova lista
      </AppButton>
    </div>

    <!-- Formulário nova lista -->
    <div v-if="showForm" class="card p-6 space-y-4">
      <h2 class="font-bold text-lg">Nova lista</h2>
      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="label">Data</label>
          <input v-model="formData.data_referencia" type="date" class="input" />
        </div>
        <div>
          <label class="label">Abre em</label>
          <input v-model="formData.abre_em" type="datetime-local" class="input" />
        </div>
        <div>
          <label class="label">Encerra em</label>
          <input v-model="formData.encerra_em" type="datetime-local" class="input" />
        </div>
      </div>
      <p v-if="criarError" class="text-sm text-bad">{{ criarError }}</p>
      <div class="flex gap-3">
        <AppButton :loading="criando" @click="submeter">Criar lista</AppButton>
        <AppButton variant="secondary" @click="showForm = false">Cancelar</AppButton>
      </div>
    </div>

    <!-- Listagem -->
    <AppLoadingState v-if="loading" text="Carregando listas..." />
    <AppErrorState v-else-if="error && !listas.length" :message="error.message" @retry="carregarListas" />
    <AppEmptyState
      v-else-if="!listas.length"
      title="Nenhuma lista criada"
      text="Crie a lista diária e compartilhe o link com os alunos."
    />

    <div v-else class="space-y-3">
      <p v-if="excluirError" role="alert" class="rounded-xl bg-bad-light p-3 text-sm text-bad">{{ excluirError }}</p>
      <div
        v-for="lista in listas"
        :key="lista.id"
        class="card p-4 space-y-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-light text-brand">
              <CalendarClock :size="20" />
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <p class="font-bold capitalize">{{ fmtDate(lista.data_referencia) }}</p>
                <span
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  :class="statusLista(lista).cls"
                >
                  {{ statusLista(lista).label }}
                </span>
              </div>
              <p class="text-sm text-ink-soft">
                {{ fmtTime(lista.abre_em) }} – {{ fmtTime(lista.encerra_em) }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1 rounded-full bg-ok-light px-3 py-1 text-sm font-semibold text-ok">
              <Users :size="14" /> {{ lista.total_confirmados }}
            </span>
            <AppButton variant="secondary" size="sm" @click="verAlunos(lista)">
              <Users :size="15" /> Ver alunos
            </AppButton>
            <AppButton variant="secondary" size="sm" @click="copiarLink(lista.id)">
              <Check v-if="copiadoId === lista.id" :size="15" class="text-ok" />
              <Copy v-else :size="15" />
              {{ copiadoId === lista.id ? 'Copiado!' : 'Copiar link' }}
            </AppButton>
            <AppButton
              variant="secondary"
              size="sm"
              aria-label="Editar horário"
              title="Editar horário"
              @click="editandoId === lista.id ? (editandoId = null) : abrirEdicao(lista)"
            >
              <Pencil :size="15" />
            </AppButton>
            <template v-if="confirmarExclusaoId === lista.id">
              <AppButton
                variant="secondary"
                size="sm"
                class="!border-bad !text-bad hover:!bg-bad-light"
                :loading="excluindoId === lista.id"
                @click="confirmarExclusao(lista.id)"
              >
                Confirmar
              </AppButton>
              <AppButton
                variant="secondary"
                size="sm"
                :disabled="excluindoId === lista.id"
                @click="confirmarExclusaoId = null"
              >
                Cancelar
              </AppButton>
            </template>
            <AppButton
              v-else
              variant="secondary"
              size="sm"
              class="text-bad hover:!bg-bad-light"
              aria-label="Excluir lista"
              title="Excluir lista"
              @click="confirmarExclusaoId = lista.id"
            >
              <Trash2 :size="15" />
            </AppButton>
          </div>
        </div>

        <!-- Edição inline de horário -->
        <div v-if="editandoId === lista.id" class="border-t border-line pt-3 space-y-3">
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">Abre em</label>
              <input v-model="editForm.abre_em" type="datetime-local" class="input" />
            </div>
            <div>
              <label class="label">Encerra em</label>
              <input v-model="editForm.encerra_em" type="datetime-local" class="input" />
            </div>
          </div>
          <p v-if="atualizarError" class="text-sm text-bad">{{ atualizarError }}</p>
          <div class="flex gap-2">
            <AppButton size="sm" :loading="atualizandoId === lista.id" @click="salvarEdicao(lista.id)">
              Salvar horário
            </AppButton>
            <AppButton variant="secondary" size="sm" :disabled="atualizandoId === lista.id" @click="editandoId = null">
              Cancelar
            </AppButton>
          </div>
        </div>
      </div>
    </div>

    <!-- Painel de alunos agrupados por faculdade -->
    <div v-if="listaAtiva" class="card p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="font-bold text-lg">
            Presenças — {{ fmtDate(listaAtiva.data_referencia) }}
          </h2>
          <p v-if="detalhes" class="text-sm text-ink-soft">
            {{ detalhes.total_confirmados }} de {{ detalhes.total_previstos }} alunos previstos confirmados
            <template v-if="detalhes.total_cancelados > 0">
              · {{ detalhes.total_cancelados }} cancelado{{ detalhes.total_cancelados !== 1 ? 's' : '' }}
            </template>
            · Semestre {{ detalhes.semestre_vigente }}
          </p>
        </div>
        <button class="text-sm text-ink-soft hover:text-ink" @click="listaAtiva = null; detalhes = null">
          Fechar
        </button>
      </div>

      <!-- Abas: Confirmados / Cancelados -->
      <div v-if="detalhes" class="flex flex-wrap gap-2 border-b border-line pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="abaAtiva === 'confirmados'"
          class="min-h-9 rounded-xl px-4 text-sm font-semibold transition"
          :class="abaAtiva === 'confirmados' ? 'bg-brand text-white' : 'border border-line bg-surface text-ink-soft hover:bg-page'"
          @click="abaAtiva = 'confirmados'"
        >
          Confirmados ({{ detalhes.total_confirmados }})
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="abaAtiva === 'cancelados'"
          class="min-h-9 rounded-xl px-4 text-sm font-semibold transition"
          :class="abaAtiva === 'cancelados' ? 'bg-brand text-white' : 'border border-line bg-surface text-ink-soft hover:bg-page'"
          @click="abaAtiva = 'cancelados'"
        >
          Cancelados ({{ detalhes.total_cancelados }})
        </button>
      </div>

      <AppLoadingState v-if="detalhesLoading" text="Carregando alunos..." />
      <AppEmptyState
        v-else-if="!detalhes?.faculdades.length"
        title="Nenhum aluno previsto"
        text="Não há alunos com carteirinha aprovada neste semestre para este dia da semana."
      />
      <template v-else>
        <!-- Aba Confirmados -->
        <div v-if="abaAtiva === 'confirmados'" class="space-y-6">
          <div
            v-for="grupo in detalhes.faculdades"
            :key="grupo.institution"
            class="rounded-xl border border-line p-4"
          >
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
              <h3 class="font-bold text-base">{{ grupo.institution }}</h3>
              <span class="text-sm font-semibold text-ink-soft">
                {{ grupo.total_confirmados }} de {{ grupo.total_previstos }} confirmados
              </span>
            </div>

            <!-- Apenas confirmados -->
            <p v-if="!grupo.alunos.some((a) => a.confirmada)" class="py-2 text-sm text-ink-soft">
              Nenhum aluno confirmou presença ainda.
            </p>
            <div v-else class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b text-left text-ink-soft">
                    <th class="pb-2 pr-4 font-semibold">Aluno</th>
                    <th class="pb-2 pr-4 font-semibold">Status</th>
                    <th class="pb-2 font-semibold">Horário</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="aluno in grupo.alunos.filter((a) => a.confirmada)"
                    :key="aluno.aluno_id"
                    class="border-b last:border-0"
                  >
                    <td class="py-2 pr-4 font-medium">{{ aluno.full_name }}</td>
                    <td class="py-2 pr-4">
                      <span class="inline-flex rounded-full bg-ok-light px-2.5 py-0.5 text-xs font-semibold text-ok">
                        Confirmada
                      </span>
                    </td>
                    <td class="py-2 text-ink-soft">
                      {{ fmtTime(aluno.confirmado_em!) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Lista oculta de aguardando -->
            <div
              v-if="grupo.alunos.some((a) => !a.confirmada && !a.cancelada)"
              class="mt-3 border-t border-line pt-3"
            >
              <button
                type="button"
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-ink"
                @click="toggleAguardando(grupo.institution)"
              >
                <ChevronDown v-if="aguardandoAbertos[grupo.institution]" :size="14" />
                <ChevronRight v-else :size="14" />
                {{ aguardandoAbertos[grupo.institution] ? 'Ocultar aguardando' : 'Ver aguardando' }}
                ({{ grupo.alunos.filter((a) => !a.confirmada && !a.cancelada).length }})
              </button>

              <ul v-if="aguardandoAbertos[grupo.institution]" class="mt-2 space-y-1 text-sm text-ink-soft">
                <li
                  v-for="aluno in grupo.alunos.filter((a) => !a.confirmada && !a.cancelada)"
                  :key="aluno.aluno_id"
                  class="flex items-center justify-between rounded-lg bg-surface-alt px-3 py-1.5"
                >
                  <span class="font-medium text-ink">{{ aluno.full_name }}</span>
                  <span class="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink-soft">
                    Aguardando
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Aba Cancelados -->
        <div v-else class="space-y-6">
          <AppEmptyState
            v-if="detalhes.total_cancelados === 0"
            title="Nenhum cancelamento"
            text="Nenhum aluno cancelou a presença nesta lista."
          />
          <template v-else>
            <div
              v-for="grupo in detalhes.faculdades.filter((g) => g.total_cancelados > 0)"
              :key="grupo.institution"
              class="rounded-xl border border-line p-4"
            >
              <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <h3 class="font-bold text-base">{{ grupo.institution }}</h3>
                <span class="text-sm font-semibold text-bad">
                  {{ grupo.total_cancelados }} cancelado{{ grupo.total_cancelados !== 1 ? 's' : '' }}
                </span>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b text-left text-ink-soft">
                      <th class="pb-2 pr-4 font-semibold">Aluno</th>
                      <th class="pb-2 pr-4 font-semibold">Status</th>
                      <th class="pb-2 font-semibold">Cancelado em</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="aluno in grupo.alunos.filter((a) => a.cancelada)"
                      :key="aluno.aluno_id"
                      class="border-b last:border-0"
                    >
                      <td class="py-2 pr-4 font-medium">{{ aluno.full_name }}</td>
                      <td class="py-2 pr-4">
                        <span class="inline-flex rounded-full bg-bad-light px-2.5 py-0.5 text-xs font-semibold text-bad">
                          Cancelada
                        </span>
                      </td>
                      <td class="py-2 text-ink-soft">
                        {{ fmtTime(aluno.cancelado_em!) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>
