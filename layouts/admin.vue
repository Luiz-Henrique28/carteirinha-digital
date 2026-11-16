<template>
  <div class="min-h-screen bg-page">
    <AdminSidebar />
    <main class="px-4 py-6 lg:ml-[235px] lg:px-8 lg:py-8">
      <div class="mx-auto max-w-[1100px]">
        <slot />
      </div>
    </main>
    <PrototypeSwitcher />
  </div>
</template>
