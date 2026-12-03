<script setup lang="ts">
import { ArrowLeft, KeyRound, Check } from 'lucide-vue-next'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'auth', middleware: 'guest' })

const route = useRoute()
const entry = useEntryFlow()

if (!entry.cpf.value) {
  const r = safeInternalRedirect(route.query.redirect) || safeInternalRedirect(entry.redirectTo.value)
  await navigateTo(r ? `/?redirect=${encodeURIComponent(r)}` : '/')
}

const phone = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const error = ref('')
const phoneError = ref('')
const passError = ref('')
const confirmError = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  phoneError.value = ''
  passError.value = ''
  confirmError.value = ''

  const phoneDigits = onlyDigits(phone.value)
  if (phoneDigits.length < 8) {
    phoneError.value = 'Digite o telefone cadastrado.'
    return
  }
  if (newPassword.value.length < 8) {
    passError.value = 'A nova senha deve ter no mínimo 8 caracteres.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    confirmError.value = 'As senhas não coincidem.'
    return
  }

  loading.value = true
  try {
    await api('/api/auth/reset-password', {
      method: 'POST',
      body: {
        cpf: entry.cpf.value,
        phone: phoneDigits,
        new_password: newPassword.value
      }
    })
    await navigateTo('/login?reset=1')
  } catch (e) {
    const err = e as ApiError
    error.value =
      err.status === 429
        ? 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
        : err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card p-7 sm:p-8">
    <NuxtLink to="/login" class="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
      <ArrowLeft :size="16" aria-hidden="true" /> Voltar para o login
    </NuxtLink>
    <div class="mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand" aria-hidden="true">
      <KeyRound :size="24" />
    </div>
    <p class="eyebrow mt-5">Recuperar acesso</p>
    <h1 class="mt-2 text-2xl font-extrabold">Redefinir senha</h1>
    <p class="mt-2 text-sm text-ink-soft">
      Confirme o telefone cadastrado no seu perfil para criar uma nova senha.
    </p>

    <form class="mt-6 space-y-4" novalidate @submit.prevent="submit">
      <AppInput
        v-model="phone"
        label="Telefone cadastrado"
        type="tel"
        inputmode="tel"
        autocomplete="tel"
        placeholder="(00) 00000-0000"
        :mask="maskPhone"
        :maxlength="15"
        :error="phoneError"
      />
      <AppPasswordInput
        v-model="newPassword"
        label="Nova senha"
        autocomplete="new-password"
        hint="Mínimo de 8 caracteres"
        :error="passError"
      />
      <AppPasswordInput
        v-model="confirmPassword"
        label="Confirmar nova senha"
        autocomplete="new-password"
        :error="confirmError"
      />

      <p v-if="error" role="alert" class="rounded-xl bg-bad-light p-3 text-sm font-medium text-bad">
        {{ error }}
      </p>

      <AppButton type="submit" block :loading="loading">
        <Check :size="18" aria-hidden="true" /> Redefinir senha
      </AppButton>
    </form>
  </div>
</template>
