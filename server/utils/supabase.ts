import { createClient } from '@supabase/supabase-js'

/** Cliente com service role — usar SOMENTE no servidor. */
export function useServiceClient() {
  const config = useRuntimeConfig()
  const url = process.env.SUPABASE_URL
  if (!url || !config.supabaseServiceKey) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase não configurado' })
  }
  return createClient(url, config.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}
