<script setup lang="ts">
import { CalendarCheck, ListChecks, LogOut, Settings } from 'lucide-vue-next'

const auth = useAuth()
const route = useRoute()
const name = computed(() => auth.user.value?.full_name || 'Administrador')

const links = [
  { to: '/admin', label: 'Triagem', icon: ListChecks },
  { to: '/admin/presenca', label: 'Presenças', icon: CalendarCheck },
  { to: '/admin/configuracoes', label: 'Configurações', icon: Settings }
]
const isActive = (to: string) => (to === '/admin' ? route.path === '/admin' || route.path.startsWith('/admin/revisao') : route.path === to)
</script>

<template>
  <div>
    <!-- Desktop -->
    <aside class="fixed inset-y-0 left-0 hidden w-[235px] flex-col border-r border-line bg-surface p-4 lg:flex">
      <AppBrand compact class="px-2 py-2" />
      <nav class="mt-8 space-y-1" aria-label="Navegação do painel">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold"
          :class="isActive(l.to) ? 'bg-brand-light text-brand' : 'text-ink-soft hover:bg-page'"
          :aria-current="isActive(l.to) ? 'page' : undefined"
        >
          <component :is="l.icon" :size="18" aria-hidden="true" /> {{ l.label }}
        </NuxtLink>
      </nav>
      <div class="mt-auto space-y-3 border-t border-line pt-4">
        <ThemeToggle show-label />
        <div class="flex items-center gap-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-sm font-bold text-brand" aria-hidden="true">
            {{ initials(name) }}
          </span>
          <div class="min-w-0 flex-1 leading-tight">
            <p class="truncate text-sm font-semibold">{{ name }}</p>
            <p class="text-xs text-ink-soft">Administrador</p>
          </div>
          <button type="button" class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-page" aria-label="Sair" title="Sair" @click="auth.logout()">
            <LogOut :size="18" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Mobile / tablet -->
    <header class="border-b border-line bg-surface lg:hidden">
      <div class="flex items-center justify-between px-4 py-3">
        <AppBrand compact />
        <div class="flex items-center gap-2">
          <ThemeToggle />
          <button type="button" class="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink-soft" aria-label="Sair" @click="auth.logout()">
            <LogOut :size="18" />
          </button>
        </div>
      </div>
      <nav class="flex gap-1 px-3 pb-2" aria-label="Navegação do painel">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold"
          :class="isActive(l.to) ? 'bg-brand-light text-brand' : 'text-ink-soft'"
        >
          <component :is="l.icon" :size="16" aria-hidden="true" /> {{ l.label }}
        </NuxtLink>
      </nav>
    </header>
  </div>
</template>
