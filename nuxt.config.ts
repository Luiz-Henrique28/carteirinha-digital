// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@nuxtjs/supabase'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // Auth é feita pelas rotas /api/auth/* com cookies HttpOnly próprios (RN01),
  // portanto desativamos o redirect automático do módulo.
  supabase: {
    redirect: false,
    useSsrCookies: false
  },
  runtimeConfig: {
    supabaseServiceKey: '', // NUXT_SUPABASE_SERVICE_KEY (nunca expor ao cliente)
    public: {
      timezone: 'America/Sao_Paulo'
    }
  }
})
