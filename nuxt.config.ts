// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // Toda comunicação com o Supabase acontece no servidor (rotas /api/*).
  // O navegador só conhece os cookies HttpOnly da sessão (RN01).
  runtimeConfig: {
    supabaseUrl: '', // NUXT_SUPABASE_URL
    supabaseAnonKey: '', // NUXT_SUPABASE_ANON_KEY
    supabaseServiceKey: '', // NUXT_SUPABASE_SERVICE_KEY (nunca expor ao cliente)
    public: {
      timezone: 'America/Sao_Paulo'
    }
  }
})
