<script setup lang="ts">
import { ArrowRight, ShieldCheck, AlertCircle } from 'lucide-vue-next'
import { isValidCpf } from '../shared/cpf'
import type { CheckCpfResponse } from '~/types/auth'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'auth', middleware: 'guest' })

const route = useRoute()
const entry = useEntryFlow()
const auth = useAuth()
const cpf = ref(entry.cpf.value)
const error = ref('')
const loading = ref(false)

const queryRedirect = safeInternalRedirect(route.query.redirect)
if (queryRedirect) entry.redirectTo.value = queryRedirect

async function submit() {
  error.value = ''
  const digits = onlyDigits(cpf.value)
  if (digits.length !== 11) {
    error.value = 'Digite os 11 dígitos do CPF.'
    return
  }
  if (!isValidCpf(digits)) {
    error.value = 'CPF inválido. Confira os números digitados.'
    return
  }
  loading.value = true
  try {
    const res = await api<CheckCpfResponse>('/api/auth/check-cpf', { method: 'POST', body: { cpf: digits } })
    entry.cpf.value = digits
    auth.sessionExpired.value = false
    if (res.exists) {
      entry.firstName.value = res.firstName ?? ''
      await navigateTo('/login')
    } else {
      entry.firstName.value = ''
      await navigateTo('/cadastro')
    }
  } catch (e) {
    error.value = (e as ApiError).message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card p-7 sm:p-8">
    <AppBrand />
    <div
      v-if="auth.sessionExpired.value"
      role="alert"
      class="mt-5 flex items-start gap-2 rounded-xl bg-warn-light p-3 text-sm text-warn"
    >
      <AlertCircle :size="18" class="mt-0.5 shrink-0" aria-hidden="true" />
      Sua sessão expirou. Digite seu CPF para entrar novamente.
    </div>
    <p class="eyebrow mt-7">Carteirinha Digital</p>
    <h1 class="mt-2 text-[26px] font-extrabold leading-tight">Seu transporte estudantil, mais simples.</h1>
    <p class="mt-2 text-sm text-ink-soft">Digite seu CPF para entrar ou fazer sua primeira solicitação.</p>

    <form class="mt-6 space-y-5" novalidate @submit.prevent="submit">
      <AppInput
        v-model="cpf"
        label="CPF"
        inputmode="numeric"
        autocomplete="off"
        placeholder="000.000.000-00"
        :mask="maskCpf"
        :maxlength="14"
        :error="error"
      />
      <AppButton type="submit" block :loading="loading">
        Continuar <ArrowRight :size="18" aria-hidden="true" />
      </AppButton>
    </form>

    <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-ink-soft">
      <ShieldCheck :size="14" aria-hidden="true" /> Seus dados são enviados com segurança.
    </p>
  </div>
</template>
