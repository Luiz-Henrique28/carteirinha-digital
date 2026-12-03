<script setup lang="ts">
import { Check, ShieldCheck } from 'lucide-vue-next'
import type { ApplicationInitial, Day } from '~/types/pass'

const props = withDefaults(
  defineProps<{
    /** register: cadastro novo · resubmit: reenvio completo após recusa · renew: novo semestre */
    mode: 'register' | 'resubmit' | 'renew'
    cpf?: string
    initial?: ApplicationInitial
    loading?: boolean
    error?: string
    submitLabel: string
    footerText: string
  }>(),
  { loading: false, cpf: '' }
)
const emit = defineEmits<{ submit: [data: FormData] }>()

const isRegister = computed(() => props.mode === 'register')
const isRenew = computed(() => props.mode === 'renew')

const password = ref('')
const fullName = ref(props.initial?.full_name ?? '')
const phone = ref(maskPhone(props.initial?.phone ?? ''))
const institution = ref(props.initial?.institution ?? '')
const course = ref(props.initial?.course ?? '')
const days = ref<Day[]>([...(props.initial?.days ?? [])])
const photo = ref<File | null>(null)
const idDoc = ref<File | null>(null)
const residenceDoc = ref<File | null>(null)
const enrollmentDoc = ref<File | null>(null)
const errors = reactive<Record<string, string>>({})

function toggleDay(d: Day) {
  days.value = days.value.includes(d) ? days.value.filter((x) => x !== d) : [...days.value, d]
}

function validate(): boolean {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (isRegister.value) {
    if (password.value.length < 8) errors.password = 'A senha deve ter no mínimo 8 caracteres.'
    if (fullName.value.trim().length < 3) errors.fullName = 'Informe o nome completo.'
    if (onlyDigits(phone.value).length < 10) errors.phone = 'Informe um telefone válido com DDD.'
    if (!photo.value) errors.photo = 'Envie a foto 3x4.'
    if (!idDoc.value) errors.idDoc = 'Envie o RG em PDF.'
  }
  if (isRenew.value && !idDoc.value) errors.idDoc = 'Envie o RG em PDF para o novo semestre.'
  if (institution.value.trim().length < 2) errors.institution = 'Informe a instituição de ensino.'
  if (course.value.trim().length < 2) errors.course = 'Informe o curso.'
  if (days.value.length === 0) errors.days = 'Selecione ao menos um dia de aula.'
  if (!residenceDoc.value) errors.residenceDoc = 'Envie o comprovante de residência.'
  if (!enrollmentDoc.value) errors.enrollmentDoc = 'Envie a declaração de matrícula.'
  return Object.keys(errors).length === 0
}

function submit() {
  if (props.loading || !validate()) {
    nextTick(() => document.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: 'center' }))
    return
  }
  const fd = new FormData()
  if (isRegister.value) {
    fd.append('cpf', props.cpf)
    fd.append('password', password.value)
    fd.append('full_name', fullName.value.trim())
    fd.append('phone', phone.value)
  }
  fd.append('institution', institution.value.trim())
  fd.append('course', course.value.trim())
  fd.append('days_of_week', JSON.stringify(days.value))
  if (photo.value) fd.append('photo', photo.value)
  if (idDoc.value) fd.append('id_doc', idDoc.value)
  fd.append('residence_doc', residenceDoc.value!)
  fd.append('enrollment_doc', enrollmentDoc.value!)
  emit('submit', fd)
}
</script>

<template>
  <form class="mx-auto w-full max-w-[860px] px-4 pb-36" novalidate @submit.prevent="submit">
    <!-- 01 -->
    <section v-if="!isRenew" class="card mb-4 p-5 sm:p-6" aria-labelledby="sec-1">
      <p class="eyebrow">01</p>
      <h2 id="sec-1" class="mb-4 text-lg font-extrabold">Acesso e dados pessoais</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <AppInput :model-value="maskCpf(cpf)" label="CPF" disabled />
        <AppPasswordInput
          v-if="isRegister"
          v-model="password"
          label="Senha"
          autocomplete="new-password"
          hint="Mínimo de 8 caracteres."
          :error="errors.password"
        />
        <AppInput v-else :model-value="''" label="Senha" disabled placeholder="Senha cadastrada" />
        <div class="sm:col-span-2">
          <AppInput v-model="fullName" label="Nome completo" :maxlength="150" autocomplete="name" :disabled="!isRegister" :error="errors.fullName" />
        </div>
        <div class="sm:col-span-2">
          <AppInput
            v-model="phone"
            label="WhatsApp / telefone"
            inputmode="tel"
            autocomplete="tel"
            :mask="maskPhone"
            :maxlength="15"
            :disabled="!isRegister"
            :error="errors.phone"
          />
        </div>
      </div>
    </section>

    <!-- 02 -->
    <section class="card mb-4 p-5 sm:p-6" aria-labelledby="sec-2">
      <p class="eyebrow">{{ isRenew ? '01' : '02' }}</p>
      <h2 id="sec-2" class="mb-4 text-lg font-extrabold">Dados escolares</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <AppInput v-model="institution" label="Instituição de ensino" :maxlength="120" :error="errors.institution" />
        <AppInput v-model="course" label="Curso" :maxlength="120" :error="errors.course" />
      </div>
      <fieldset class="mt-5">
        <legend class="mb-2 text-xs font-semibold text-ink-soft">Dias de aula</legend>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="d in DAY_OPTIONS"
            :key="d.value"
            type="button"
            :aria-pressed="days.includes(d.value)"
            :aria-label="d.long"
            class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition"
            :class="days.includes(d.value) ? 'border-brand/40 bg-brand-light text-brand' : 'border-line bg-surface text-ink'"
            @click="toggleDay(d.value)"
          >
            <Check v-if="days.includes(d.value)" :size="14" aria-hidden="true" /> {{ d.short }}
          </button>
        </div>
        <p v-if="errors.days" role="alert" class="mt-1.5 text-xs font-medium text-bad">{{ errors.days }}</p>
      </fieldset>
    </section>

    <!-- 03 -->
    <section class="card mb-4 p-5 sm:p-6" aria-labelledby="sec-3">
      <p class="eyebrow">{{ isRenew ? '02' : '03' }}</p>
      <h2 id="sec-3" class="mb-1 text-lg font-extrabold">Documentação</h2>
      <p v-if="!isRegister" class="mb-4 text-sm text-ink-soft">
        <template v-if="isRenew">
          Sua foto atual será mantida (use “Trocar” se quiser atualizá-la). Envie novamente o RG, o comprovante de residência e a
          declaração de matrícula deste semestre.
        </template>
        <template v-else>
          Seu RG e sua foto anteriores serão mantidos, a menos que você use “Trocar”. Comprovante de residência e declaração de
          matrícula precisam ser enviados novamente.
        </template>
      </p>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <AppFileUpload
          v-model="photo"
          label="Foto 3x4"
          kind="photo"
          hint="Fundo branco, sem óculos ou boné · até 300 KB"
          :existing="!isRegister"
          :required="isRegister"
          :error="errors.photo"
        />
        <AppFileUpload
          v-model="idDoc"
          label="RG / documento com foto"
          kind="pdf"
          hint="PDF · até 1,2 MB"
          :existing="mode === 'resubmit'"
          :required="isRegister || isRenew"
          :error="errors.idDoc"
        />
        <AppFileUpload
          v-model="residenceDoc"
          label="Comprovante de residência"
          kind="pdf"
          hint="PDF recente · até 1,2 MB"
          required
          :error="errors.residenceDoc"
        />
        <AppFileUpload
          v-model="enrollmentDoc"
          label="Declaração de matrícula"
          kind="pdf"
          hint="PDF · até 1,2 MB"
          required
          :error="errors.enrollmentDoc"
        />
      </div>
    </section>

    <p v-if="error" role="alert" aria-live="assertive" class="mb-4 rounded-xl bg-bad-light p-3 text-sm font-medium text-bad">{{ error }}</p>

    <div class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 backdrop-blur">
      <div class="mx-auto flex max-w-[860px] flex-col items-stretch gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-1.5 text-xs text-ink-soft"><ShieldCheck :size="14" aria-hidden="true" /> {{ footerText }}</p>
        <AppButton type="submit" :loading="loading">{{ submitLabel }}</AppButton>
      </div>
    </div>
  </form>
</template>
