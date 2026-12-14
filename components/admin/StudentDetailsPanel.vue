<script setup lang="ts">
import { FileText, User } from 'lucide-vue-next'
import type { AdminPassDetail } from '~/types/admin'

defineProps<{ detail: AdminPassDetail }>()

const files = ['Foto 3x4', 'RG / documento', 'Comprovante de residência', 'Declaração de matrícula']
</script>

<template>
  <section class="card space-y-4 p-5" aria-label="Dados do aluno">
    <div class="flex items-center gap-4">
      <div class="flex h-28 w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-page text-ink-soft">
        <img v-if="detail.documents.photo_url" :src="detail.documents.photo_url" alt="Foto 3x4 do aluno" class="h-full w-full object-cover" />
        <User v-else :size="28" aria-hidden="true" />
      </div>
      <div>
        <h2 class="font-display text-lg font-extrabold leading-tight">{{ detail.profile.full_name }}</h2>
        <p class="text-sm text-ink-soft">CPF {{ maskCpf(detail.profile.cpf) }}</p>
        <p class="text-sm text-ink-soft">{{ maskPhone(detail.profile.phone) }}</p>
      </div>
    </div>
    <dl class="space-y-3 text-sm">
      <div><dt class="text-xs font-semibold text-ink-soft">Semestre</dt><dd class="font-semibold">{{ detail.pass.semester }}</dd></div>
      <div><dt class="text-xs font-semibold text-ink-soft">Instituição</dt><dd class="font-semibold">{{ detail.pass.institution }}</dd></div>
      <div><dt class="text-xs font-semibold text-ink-soft">Curso</dt><dd class="font-semibold">{{ detail.pass.course }}</dd></div>
      <div>
        <dt class="text-xs font-semibold text-ink-soft">Dias solicitados</dt>
        <dd class="font-semibold">{{ DAY_OPTIONS.filter((d) => detail.pass.days_of_week.includes(d.value)).map((d) => d.short).join(', ') }}</dd>
      </div>
      <div v-if="detail.pass.admin_feedback">
        <dt class="text-xs font-semibold text-ink-soft">Último feedback</dt>
        <dd class="rounded-lg bg-bad-light p-2 text-[#7a1f1f] dark:text-red-100">{{ detail.pass.admin_feedback }}</dd>
      </div>
    </dl>
    <div>
      <p class="mb-2 text-xs font-semibold text-ink-soft">Arquivos enviados</p>
      <ul class="space-y-1.5 text-sm">
        <li v-for="f in files" :key="f" class="flex items-center gap-2 rounded-lg bg-page px-3 py-2">
          <FileText :size="16" class="text-ink-soft" aria-hidden="true" /> {{ f }}
        </li>
      </ul>
    </div>
  </section>
</template>
