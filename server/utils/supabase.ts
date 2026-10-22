import { createClient } from '@supabase/supabase-js'

const noSession = { auth: { persistSession: false, autoRefreshToken: false } }

function getConfig() {
  const config = useRuntimeConfig()
  if (!config.supabaseUrl || !config.supabaseAnonKey || !config.supabaseServiceKey) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase não configurado (.env)' })
  }
  return config
}

/** Cliente com service role. Ignora o RLS. Usar SOMENTE no servidor. */
export function useServiceClient() {
  const c = getConfig()
  return createClient(c.supabaseUrl, c.supabaseServiceKey, noSession)
}

/** Cliente anon para operações de auth (login, refresh, validar token). */
export function useAnonClient() {
  const c = getConfig()
  return createClient(c.supabaseUrl, c.supabaseAnonKey, noSession)
}
