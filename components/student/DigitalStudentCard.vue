<script setup lang="ts">
import { ShieldCheck, User } from 'lucide-vue-next'
import type { AppSettings, StudentPass, StudentProfile } from '~/types/pass'

const props = defineProps<{ profile: StudentProfile; pass: StudentPass; settings: AppSettings }>()

const clock = useBrasiliaClock()
const base = computed(() => ensureReadableBase(props.settings.theme_color))
const allowed = computed<boolean | null>(() => (clock.today.value ? props.pass.days_of_week.includes(clock.today.value) : null))
</script>

<template>
  <article
    class="relative overflow-hidden rounded-[22px] p-5 text-white shadow-xl"
    :style="{
      background: `linear-gradient(160deg, ${base}, ${shade(base, 0.35)})`,
      boxShadow: `0 18px 40px -12px ${base}99`
    }"
    aria-label="Carteirinha digital estudantil"
  >
    <span class="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full border-[28px] border-white/10" aria-hidden="true" />
    <span class="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full border-[24px] border-white/10" aria-hidden="true" />

    <div class="relative space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div class="leading-tight">
          <p class="text-sm font-bold">Prefeitura de Ferreiros - PE</p>
          <p class="text-xs text-white/75">Carteirinha Digital Estudantil</p>
        </div>
        <span class="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{{ pass.semester }}</span>
      </div>

      <div class="flex items-center gap-4">
        <div class="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-white/40 bg-white/15">
          <img v-if="profile.photo_url" :src="profile.photo_url" alt="Foto do estudante" class="h-full w-full object-cover" />
          <User v-else :size="28" aria-hidden="true" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">Estudante</p>
          <p class="font-display text-lg font-extrabold leading-tight">{{ profile.full_name }}</p>
          <p class="mt-1 text-xs text-white/80">CPF {{ hideCpf(profile.cpf) }}</p>
        </div>
      </div>

      <div class="space-y-1 text-sm">
        <p class="font-semibold">{{ pass.institution }}</p>
        <p class="text-white/80">{{ pass.course }}</p>
      </div>

      <AuthorizedDays :days="pass.days_of_week" :color="base" />

      <BoardingStatus :allowed="allowed" :weekday="clock.weekdayName.value" />

      <LiveClock :date-label="clock.dateLabel.value" :time="clock.time.value" :live="allowed === true" />

      <div class="flex items-center justify-between border-t border-white/20 pt-3 text-xs text-white/80">
        <span class="inline-flex items-center gap-1.5"><ShieldCheck :size="14" aria-hidden="true" /> Documento digital verificado</span>
        <span>{{ pass.semester }}</span>
      </div>
    </div>
  </article>
</template>
