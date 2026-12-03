<script setup lang="ts">
import { Calendar, Palette } from 'lucide-vue-next'
import type { AppSettings } from '~/types/pass'

const props = defineProps<{ settings: AppSettings; saving: boolean; error?: string }>()
const emit = defineEmits<{ save: [values: AppSettings] }>()

const PRESETS = [
  { name: 'Azul', value: '#1e4fd0' },
  { name: 'Verde', value: '#16815e' },
  { name: 'Roxo', value: '#6d3fd0' },
  { name: 'Laranja', value: '#d9650f' },
  { name: 'Verde-petróleo', value: '#0f766e' }
]

const semester = ref(props.settings.active_semester)
const color = ref(props.settings.theme_color)
const hex = ref(props.settings.theme_color)
const semesterError = ref('')
const colorError = ref('')

watch(
  () => props.settings,
  (s) => {
    semester.value = s.active_semester
    color.value = s.theme_color
    hex.value = s.theme_color
  }
)

function setColor(v: string) {
  color.value = v
  hex.value = v
}
function onHex(v: string) {
  hex.value = v
  if (/^#[0-9a-fA-F]{6}$/.test(v)) color.value = v
}

function submit() {
  semesterError.value = /^\d{4}\.[12]$/.test(semester.value) ? '' : 'Use o formato AAAA.1 ou AAAA.2 (ex.: 2027.1).'
  colorError.value = /^#[0-9a-fA-F]{6}$/.test(hex.value) ? '' : 'Use uma cor hexadecimal válida (ex.: #1e4fd0).'
  if (semesterError.value || colorError.value) return
  emit('save', { active_semester: semester.value, theme_color: hex.value })
}

const base = computed(() => ensureReadableBase(color.value))
</script>

<template>
  <form class="card space-y-8 p-6" novalidate @submit.prevent="submit">
    <section>
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-light text-brand" aria-hidden="true"><Calendar :size="20" /></span>
        <div>
          <h2 class="text-base font-extrabold">Semestre vigente</h2>
          <p class="text-sm text-ink-soft">Este valor será usado automaticamente em todas as novas solicitações.</p>
        </div>
      </div>
      <div class="mt-4 max-w-xs"><AppInput v-model="semester" label="Semestre" placeholder="2027.1" :maxlength="6" :error="semesterError" /></div>
      <p class="mt-3 rounded-xl bg-warn-light p-3 text-sm text-warn">
        Alterar o semestre abrirá o fluxo de renovação para alunos com carteirinha anterior.
      </p>
    </section>

    <section>
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-light text-brand" aria-hidden="true"><Palette :size="20" /></span>
        <div>
          <h2 class="text-base font-extrabold">Cor da carteirinha</h2>
          <p class="text-sm text-ink-soft">Mudar a cor a cada semestre ajuda a conferir rapidamente carteirinhas antigas.</p>
        </div>
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Cores predefinidas">
        <button
          v-for="p in PRESETS"
          :key="p.value"
          type="button"
          class="flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold"
          :class="color.toLowerCase() === p.value ? 'border-brand bg-brand-light' : 'border-line bg-surface'"
          :aria-pressed="color.toLowerCase() === p.value"
          @click="setColor(p.value)"
        >
          <span class="h-4 w-4 rounded-full" :style="{ background: p.value }" aria-hidden="true" /> {{ p.name }}
        </button>
      </div>
      <div class="mt-4 flex items-end gap-3">
        <div>
          <label for="color-picker" class="mb-1.5 block text-xs font-semibold text-ink-soft">Personalizada</label>
          <input id="color-picker" type="color" :value="color" class="h-12 w-16 cursor-pointer rounded-xl border border-line bg-surface p-1" @input="setColor(($event.target as HTMLInputElement).value)" />
        </div>
        <div class="w-40"><AppInput :model-value="hex" label="Hexadecimal" :maxlength="7" :error="colorError" @update:model-value="onHex" /></div>
      </div>

      <div
        class="mt-5 max-w-sm rounded-[22px] p-5 text-white shadow-lg"
        :style="{ background: `linear-gradient(160deg, ${base}, ${shade(base, 0.35)})` }"
        aria-label="Prévia da carteirinha"
      >
        <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">Carteirinha Digital Estudantil</p>
        <p class="mt-1 font-display text-2xl font-extrabold">{{ semester || '----.-' }}</p>
        <p class="mt-6 text-xs text-white/80">Prévia da cor temática</p>
      </div>
    </section>

    <p v-if="error" role="alert" class="rounded-xl bg-bad-light p-3 text-sm text-bad">{{ error }}</p>
    <AppButton type="submit" :loading="saving">Salvar configurações</AppButton>
  </form>
</template>
