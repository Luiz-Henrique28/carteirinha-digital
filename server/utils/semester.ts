/**
 * RN08: o semestre vigente é definido globalmente na tabela app_settings.
 * Nenhuma rota aceita o semestre vindo do cliente.
 */
interface AppSettings {
  active_semester: string
  theme_color: string
}

let cache: { value: AppSettings; expiresAt: number } | null = null
let semestersCache: { value: string[]; expiresAt: number } | null = null

export async function getAppSettings(): Promise<AppSettings> {
  if (cache && cache.expiresAt > Date.now()) return cache.value

  const { data, error } = await useServiceClient()
    .from('app_settings')
    .select('active_semester, theme_color')
    .single()

  if (error || !data) {
    console.error('[getAppSettings] erro ao buscar app_settings:', error?.message || error)
    throw createError({ statusCode: 500, statusMessage: error?.message || 'Configuração de semestre ausente' })
  }

  cache = { value: data, expiresAt: Date.now() + 60_000 }
  return data
}

export async function getActiveSemester(): Promise<string> {
  return (await getAppSettings()).active_semester
}

export function invalidateSettingsCache() {
  cache = null
  semestersCache = null
}

export function invalidateSemestersCache() {
  semestersCache = null
}

/** Lista semestres com solicitações + semestre vigente (cache de 60s). */
export async function getAvailableSemesters(activeSemester: string): Promise<string[]> {
  if (semestersCache && semestersCache.expiresAt > Date.now() && semestersCache.value.includes(activeSemester)) {
    return semestersCache.value
  }
  const { data: semRows } = await useServiceClient().from('semester_passes').select('semester')
  const list = [...new Set([activeSemester, ...(semRows ?? []).map((r) => r.semester)])].sort((a, b) =>
    b.localeCompare(a)
  )
  semestersCache = { value: list, expiresAt: Date.now() + 60_000 }
  return list
}
