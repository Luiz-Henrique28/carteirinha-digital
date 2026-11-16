<script setup lang="ts">
/** Atalhos de navegação para revisar as telas. Existe apenas em desenvolvimento. */
const show = import.meta.dev
const open = ref(false)

const links = [
  { to: '/', label: 'Entrada (CPF)' },
  { to: '/login', label: 'Login' },
  { to: '/cadastro', label: 'Cadastro' },
  { to: '/aluno', label: 'Aluno · painel' },
  { to: '/aluno/corrigir', label: 'Aluno · reenvio' },
  { to: '/aluno/renovar', label: 'Aluno · renovação' },
  { to: '/admin', label: 'Admin · fila' },
  { to: '/admin/configuracoes', label: 'Admin · configurações' }
]
</script>

<template>
  <div v-if="show" class="fixed bottom-20 right-3 z-40 text-xs">
    <button type="button" class="rounded-full bg-ink px-3 py-2 font-bold text-white shadow-lg" :aria-expanded="open" @click="open = !open">
      DEV
    </button>
    <ul v-if="open" class="card absolute bottom-11 right-0 w-48 space-y-0.5 p-2">
      <li v-for="l in links" :key="l.to">
        <NuxtLink :to="l.to" class="block rounded-lg px-2 py-1.5 font-semibold hover:bg-page" @click="open = false">{{ l.label }}</NuxtLink>
      </li>
    </ul>
  </div>
</template>
