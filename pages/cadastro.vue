<script setup lang="ts">
import type { LoginResponse } from '~/types/auth'
import type { ApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'guest' })

const entry = useEntryFlow()
const auth = useAuth()

// Cadastro só existe a partir de um CPF novo informado na entrada.
if (!entry.cpf.value) await navigateTo('/')

const loading = ref(false)
const error = ref('')

async function submit(fd: FormData) {
  error.value = ''
  loading.value = true
  try {
    // O semestre nunca é enviado: o servidor usa o semestre vigente.
    const res = await api<{ user: LoginResponse['user']; session: boolean }>('/api/auth/register', {
      method: 'POST',
      body: fd
    })
    if (res.session) {
      auth.setUser(res.user)
      await auth.fetchMe(true)
      const redirect = safeInternalRedirect(entry.redirectTo.value)
      entry.clear()
      await navigateTo(redirect ?? '/aluno')
    } else {
      entry.firstName.value = ''
      await navigateTo('/login')
    }
  } catch (e) {
    error.value = (e as ApiError).message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <AppFormHeader badge="Cadastro" />
    <div class="mx-auto w-full max-w-[860px] px-4 pb-6 pt-2">
      <p class="eyebrow">Primeiro acesso</p>
      <h1 class="mt-2 text-[26px] font-extrabold">Solicite sua carteirinha</h1>
      <p class="mt-2 text-sm text-ink-soft">
        Identificamos que este CPF ainda não possui cadastro. Preencha os dados abaixo para enviar sua solicitação.
      </p>
    </div>
    <StudentApplicationForm
      mode="register"
      :cpf="entry.cpf.value"
      :loading="loading"
      :error="error"
      submit-label="Finalizar cadastro e solicitar"
      footer-text="Seus dados e documentos são enviados com segurança."
      @submit="submit"
    />
  </div>
</template>
