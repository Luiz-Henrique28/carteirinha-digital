import { timingSafeEqual } from 'node:crypto'

const RETENTION_DAYS = 210 // 180 dias do semestre + 30 dias de margem
const BATCH_SIZE = 100

function isValidSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * GET/POST /api/internal/cleanup-pdfs
 *
 * Rotina periódica (GitHub Actions / Vercel Cron) para:
 * 1) Manter o Supabase Free ativo durante períodos sem aulas (ping em app_settings);
 * 2) Remover PDFs do bucket `documents` pertencentes a semestres encerrados
 *    (semester != active_semester) criados há mais de 210 dias (`created_at`).
 *
 * Preserva 100% do histórico em `semester_passes`, `profiles`, `presencas` e a foto 3x4 (`avatars`).
 * Suporta `?dryRun=true` para simular sem apagar nenhum arquivo.
 */
export default defineEventHandler(async (event) => {
  if (event.method !== 'GET' && event.method !== 'POST') {
    throw createError({ statusCode: 405, statusMessage: 'Método não permitido' })
  }

  const config = useRuntimeConfig()
  const expectedSecret = config.cronSecret || process.env.CRON_SECRET || ''
  if (!expectedSecret) {
    throw createError({ statusCode: 503, statusMessage: 'CRON_SECRET não configurado' })
  }

  const authHeader = getHeader(event, 'authorization') ?? ''
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!provided || !isValidSecret(provided, expectedSecret)) {
    throw createError({ statusCode: 401, statusMessage: 'Não autorizado' })
  }

  const query = getQuery(event)
  const dryRun = query.dryRun === 'true' || query.dryRun === '1'

  const sb = useServiceClient()
  const activeSemester = await getActiveSemester()
  const cutoffIso = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString()

  const { data: rows, error } = await sb
    .from('semester_passes')
    .select('id, semester, created_at, id_doc_path, residence_doc_path, enrollment_doc_path')
    .neq('semester', activeSemester)
    .lt('created_at', cutoffIso)
    .or('id_doc_path.neq.,residence_doc_path.neq.,enrollment_doc_path.neq.')

  if (error) {
    throw createError({ statusCode: 500, statusMessage: `Erro ao consultar solicitações antigas: ${error.message}` })
  }

  const candidates = rows ?? []
  const allPaths = candidates.flatMap((r) =>
    [r.id_doc_path, r.residence_doc_path, r.enrollment_doc_path].filter((p): p is string => Boolean(p && p.trim()))
  )

  if (dryRun || candidates.length === 0) {
    return {
      ok: true,
      dryRun,
      activeSemester,
      retentionDays: RETENTION_DAYS,
      cutoffDate: cutoffIso,
      passesEligible: candidates.length,
      filesEligible: allPaths.length,
      passesCleaned: 0,
      filesRemoved: 0
    }
  }

  let passesCleaned = 0
  let filesRemoved = 0

  // Processa em lotes para respeitar limites da API do Supabase Storage e só limpar no banco após remover do Storage.
  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE)
    const batchPaths = batch.flatMap((r) =>
      [r.id_doc_path, r.residence_doc_path, r.enrollment_doc_path].filter((p): p is string => Boolean(p && p.trim()))
    )

    if (batchPaths.length > 0) {
      const { error: removeErr } = await sb.storage.from('documents').remove(batchPaths)
      if (removeErr) {
        throw createError({
          statusCode: 500,
          statusMessage: `Erro ao remover arquivos do Storage: ${removeErr.message}`
        })
      }
      filesRemoved += batchPaths.length
    }

    const batchIds = batch.map((r) => r.id)
    const { error: updateErr } = await sb
      .from('semester_passes')
      .update({
        id_doc_path: '',
        residence_doc_path: '',
        enrollment_doc_path: ''
      })
      .in('id', batchIds)

    if (updateErr) {
      throw createError({
        statusCode: 500,
        statusMessage: `Arquivos removidos, mas falhou ao limpar caminhos no banco: ${updateErr.message}`
      })
    }

    passesCleaned += batch.length
  }

  return {
    ok: true,
    dryRun: false,
    activeSemester,
    retentionDays: RETENTION_DAYS,
    cutoffDate: cutoffIso,
    passesCleaned,
    filesRemoved
  }
})
