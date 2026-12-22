// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@vite-pwa/nuxt'],
  components: [{ path: '~/components', pathPrefix: false }],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // SPA: a sessão vive em cookies HttpOnly e o relógio/offline dependem do cliente.
  // O servidor Nitro continua servindo /api/*.
  ssr: false,
  nitro: {
    prerender: {
      // Gera o shell HTML estático em / para o Service Worker (navigateFallback) funcionar offline.
      routes: ['/']
    }
  },
  experimental: {
    appManifest: false
  },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: 'Carteirinha Digital - Ferreiros - PE',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#1e4fd0' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Carteirinha' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap'
        },
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }
      ]
    }
  },
  pwa: {
    registerType: 'autoUpdate',
    registerWebManifestInRouteRules: true,
    manifest: {
      name: 'Carteirinha Digital — Ferreiros - PE',
      short_name: 'Carteirinha',
      description: 'Carteirinha Digital Estudantil da Prefeitura de Ferreiros - PE',
      theme_color: '#1e4fd0',
      background_color: '#f5f7fa',
      display: 'standalone',
      lang: 'pt-BR',
      start_url: '/aluno',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
      ]
    },
    generateSW: {
      navigateFallback: '/',
      // Nunca cachear rotas /api/* ou URLs assinadas no Service Worker para não vazar sessão/documentos.
      navigateFallbackDenylist: [/^\/api\//],
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}']
    },
    devOptions: {
      enabled: false
    }
  },
  // Toda comunicação com o Supabase acontece no servidor (rotas /api/*).
  // O navegador só conhece os cookies HttpOnly da sessão (RN01).
  runtimeConfig: {
    supabaseUrl: '', // NUXT_SUPABASE_URL
    supabaseAnonKey: '', // NUXT_SUPABASE_ANON_KEY
    supabaseServiceKey: '', // NUXT_SUPABASE_SERVICE_KEY (nunca expor ao cliente)
    cronSecret: '', // NUXT_CRON_SECRET (ou CRON_SECRET na Vercel)
    public: {
      timezone: 'America/Sao_Paulo'
    }
  }
})
