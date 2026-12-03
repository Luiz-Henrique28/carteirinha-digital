import type { Day } from '../../../../shared/limits'

const UTC_DAY_TO_CODE: readonly Day[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function diaDaSemana(dataReferencia: string): Day {
  const d = new Date(`${dataReferencia}T12:00:00Z`)
  return UTC_DAY_TO_CODE[d.getUTCDay()]!
}

/**
 * GET /api/admin/presenca/[id]/alunos
 * Retorna alunos previstos (aprovados no semestre vigente com o dia cadastrado)
 * cruzados com as confirmações e cancelamentos da lista, agrupados por faculdade.
 */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const sb = useServiceClient()

  const { data: lista, error: le } = await sb
    .from('listas_presenca')
    .select('id, data_referencia, abre_em, encerra_em, criado_por, criado_em')
    .eq('id', id)
    .maybeSingle()

  if (le || !lista) throw createError({ statusCode: 404, statusMessage: 'Lista não encontrada' })

  const activeSemester = await getActiveSemester()
  const diaSemana = diaDaSemana(lista.data_referencia)

  const [{ data: elegiveis, error: ee }, { data: presencas, error: pe }] = await Promise.all([
    sb
      .from('semester_passes')
      .select('user_id, institution, profiles!user_id (id, full_name, cpf)')
      .eq('semester', activeSemester)
      .eq('status', 'APPROVED')
      .contains('days_of_week', [diaSemana]),
    sb
      .from('presencas')
      .select('aluno_id, confirmado_em, cancelado_em')
      .eq('lista_id', id)
  ])

  if (ee) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar alunos elegíveis' })
  if (pe) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar presenças' })

  const presencasMap = new Map<string, { confirmado_em: string; cancelado_em: string | null }>()
  for (const p of presencas ?? []) {
    presencasMap.set(p.aluno_id, {
      confirmado_em: p.confirmado_em,
      cancelado_em: p.cancelado_em ?? null
    })
  }

  const grupos = new Map<
    string,
    {
      institution: string
      total_previstos: number
      total_confirmados: number
      total_cancelados: number
      alunos: Array<{
        aluno_id: string
        full_name: string
        cpf: string
        confirmada: boolean
        confirmado_em: string | null
        cancelada: boolean
        cancelado_em: string | null
      }>
    }
  >()

  let totalConfirmados = 0
  let totalCancelados = 0
  let totalPrevistos = 0

  for (const row of elegiveis ?? []) {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
    if (!profile) continue

    const institution = (row.institution || '').trim() || 'Sem instituição'
    const reg = presencasMap.get(row.user_id) ?? null
    const cancelada = !!reg?.cancelado_em
    const confirmada = !!reg && !reg.cancelado_em

    if (!grupos.has(institution)) {
      grupos.set(institution, {
        institution,
        total_previstos: 0,
        total_confirmados: 0,
        total_cancelados: 0,
        alunos: []
      })
    }

    const grupo = grupos.get(institution)!
    grupo.total_previstos += 1
    totalPrevistos += 1
    if (confirmada) {
      grupo.total_confirmados += 1
      totalConfirmados += 1
    } else if (cancelada) {
      grupo.total_cancelados += 1
      totalCancelados += 1
    }

    grupo.alunos.push({
      aluno_id: profile.id,
      full_name: profile.full_name,
      cpf: profile.cpf,
      confirmada,
      confirmado_em: reg?.confirmado_em ?? null,
      cancelada,
      cancelado_em: reg?.cancelado_em ?? null
    })
  }

  const faculdades = [...grupos.values()]
    .sort((a, b) => a.institution.localeCompare(b.institution, 'pt-BR'))
    .map((g) => ({
      ...g,
      alunos: g.alunos.sort((a, b) => a.full_name.localeCompare(b.full_name, 'pt-BR'))
    }))

  return {
    lista,
    semestre_vigente: activeSemester,
    dia_semana: diaSemana,
    total_previstos: totalPrevistos,
    total_confirmados: totalConfirmados,
    total_cancelados: totalCancelados,
    faculdades
  }
})
