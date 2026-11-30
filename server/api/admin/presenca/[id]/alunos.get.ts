import type { Day } from '../../../../shared/limits'

const UTC_DAY_TO_CODE: readonly Day[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function diaDaSemana(dataReferencia: string): Day {
  const d = new Date(`${dataReferencia}T12:00:00Z`)
  return UTC_DAY_TO_CODE[d.getUTCDay()]!
}

/**
 * GET /api/admin/presenca/[id]/alunos
 * Retorna alunos previstos (aprovados no semestre vigente com o dia cadastrado)
 * cruzados com as confirmações da lista e agrupados por faculdade.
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
      .select('aluno_id, confirmado_em')
      .eq('lista_id', id)
  ])

  if (ee) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar alunos elegíveis' })
  if (pe) throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar presenças' })

  const confirmadosMap = new Map<string, string>()
  for (const p of presencas ?? []) {
    confirmadosMap.set(p.aluno_id, p.confirmado_em)
  }

  const grupos = new Map<
    string,
    {
      institution: string
      total_previstos: number
      total_confirmados: number
      alunos: Array<{
        aluno_id: string
        full_name: string
        cpf: string
        confirmada: boolean
        confirmado_em: string | null
      }>
    }
  >()

  let totalConfirmados = 0
  let totalPrevistos = 0

  for (const row of elegiveis ?? []) {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
    if (!profile) continue

    const institution = (row.institution || '').trim() || 'Sem instituição'
    const confirmadoEm = confirmadosMap.get(row.user_id) ?? null
    const confirmada = confirmadoEm !== null

    if (!grupos.has(institution)) {
      grupos.set(institution, {
        institution,
        total_previstos: 0,
        total_confirmados: 0,
        alunos: []
      })
    }

    const grupo = grupos.get(institution)!
    grupo.total_previstos += 1
    totalPrevistos += 1
    if (confirmada) {
      grupo.total_confirmados += 1
      totalConfirmados += 1
    }

    grupo.alunos.push({
      aluno_id: profile.id,
      full_name: profile.full_name,
      cpf: profile.cpf,
      confirmada,
      confirmado_em: confirmadoEm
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
    faculdades
  }
})
