<script setup lang="ts">
import { ArrowLeft, ArrowRight, CheckCircle, User } from 'lucide-vue-next'
import type { LoginResponse } from '~/types/auth'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ layout: 'auth', middleware: 'guest' })

const route = useRoute()
const entry = useEntryFlow()
const auth = useAuth()

// Sem CPF informado na entrada, volta para o início preservando o redirect se houver.
if (!entry.cpf.value) {
  const r = safeInternalRedirect(route.query.redirect) || safeInternalRedirect(entry.redirectTo.value)
  await navigateTo(r ? `/?redirect=${encodeURIComponent(r)}` : '/')
}

const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  if (!password.value) {
    error.value = 'Digite sua senha.'
    return
  }
  loading.value = true
  try {
    const res = await api<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: { cpf: entry.cpf.value, password: password.value }
    })
    auth.setUser(res.user)
    await auth.fetchMe(true)
    const redirect = safeInternalRedirect(entry.redirectTo.value) || safeInternalRedirect(route.query.redirect)
    entry.clear()
    await navigateTo(redirect ?? (res.user.role === 'ADMIN' ? '/admin' : '/aluno'))
  } catch (e) {
    const err = e as ApiError
    error.value =
      err.status === 429
        ? 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
        : err.status === 401
          ? 'CPF ou senha incorretos.'
          : err.message
  } finally {
    loading.value = false
  }
}

function changeCpf() {
  entry.clear()
  return navigateTo('/')
}
</script>

<template>
  <div class="card p-7 sm:p-8">
    <NuxtLink to="/" class="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink" @click.prevent="changeCpf">
      <ArrowLeft :size="16" aria-hidden="true" /> Voltar
    </NuxtLink>
    <div class="mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand" aria-hidden="true">
      <User :size="24" />
    </div>
    <p class="eyebrow mt-5">CPF encontrado</p>
    <h1 class="mt-2 text-2xl font-extrabold">Olá, {{ entry.firstName.value || 'aluno' }}!</h1>
    <p class="mt-2 text-sm text-ink-soft">Digite sua senha para acessar a sua carteirinha.</p>

    <div
      v-if="route.query.reset === '1'"
      role="status"
      class="mt-4 flex items-center gap-2 rounded-xl bg-ok-light p-3 text-sm font-medium text-ok"
    >
      <CheckCircle :size="18" class="shrink-0" aria-hidden="true" />
      Senha redefinida com sucesso! Digite sua nova senha para entrar.
    </div>

    <form class="mt-6 space-y-5" novalidate @submit.prevent="submit">
      <div class="space-y-2">
        <AppPasswordInput v-model="password" label="Senha" autocomplete="current-password" :error="error" />
        <div class="flex justify-end">
          <NuxtLink to="/esqueci-senha" class="text-xs font-semibold text-brand hover:underline">
            Esqueci minha senha
          </NuxtLink>
        </div>
      </div>
      <AppButton type="submit" block :loading="loading">
        Entrar <ArrowRight :size="18" aria-hidden="true" />
      </AppButton>
    </form>

    <button type="button" class="mt-5 w-full text-center text-sm font-semibold text-brand hover:underline" @click="changeCpf">
      Não é você? Trocar de CPF
    </button>
  </div>
</template>
