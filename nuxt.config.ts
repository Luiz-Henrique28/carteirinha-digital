// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // SPA: a sessão vive em cookies HttpOnly e o relógio/offline dependem do cliente.
  // O servidor Nitro continua servindo /api/*.
  ssr: false,
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: 'Carteirinha Digital - Ferreiros - PE',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#1e4fd0' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap'
        }
      ]
    }
  },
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
