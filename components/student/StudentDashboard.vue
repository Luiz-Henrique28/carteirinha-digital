<script setup lang="ts">
const { data, loading, error, refresh } = useCurrentPass()
const { markFresh } = useAutoRefreshOnReturn(async () => {
  await refresh()
})

async function init() {
  await refresh()
  markFresh()
}

onMounted(init)
</script>

<template>
  <div>
    <StudentHeader />
    <AppLoadingState v-if="!data && loading" text="Carregando sua carteirinha..." />
    <AppErrorState v-else-if="error && !data" :message="error.message" @retry="refresh" />
    <template v-else-if="data">
      <StudentApprovedState v-if="data.status === 'APPROVED'" :data="data" />
      <StudentPendingState v-else-if="data.status === 'PENDING'" :data="data" />
      <StudentRejectedState v-else-if="data.status === 'REJECTED'" :data="data" />
      <StudentRenewalState v-else-if="data.status === 'NOT_REQUESTED'" :semester="data.settings.active_semester" />
      <AppErrorState v-else title="Situação não reconhecida" message="Entre em contato com a equipe responsável." @retry="refresh" />
    </template>
  </div>
</template>
