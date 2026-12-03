import type { Day } from '~/shared/limits'

export interface ListaPresenca {
  id: string
  data_referencia: string   // 'YYYY-MM-DD'
  abre_em: string           // ISO timestamptz
  encerra_em: string        // ISO timestamptz
  criado_por: string
  criado_em: string
}

export interface ListaPresencaComContagem extends ListaPresenca {
  total_confirmados: number
  total_cancelados?: number
}

export interface Presenca {
  id: string
  lista_id: string
  aluno_id: string
  confirmado_em: string
  cancelado_em?: string | null
}

/** Resposta de GET /api/presenca/[id] (aluno) */
export interface PresencaStatusResponse {
  lista: ListaPresenca
  minha_presenca: Presenca | null
  /** Horário atual do servidor (America/Recife) para exibição */
  agora_servidor: string
}

/** Resposta de POST /api/presenca/[id]/confirmar */
export interface ConfirmarPresencaResponse {
  confirmado: boolean
  ja_confirmado?: boolean
  motivo?: string
  id?: string
  lista_id?: string
  aluno_id?: string
  confirmado_em?: string
}

/** Resposta de POST /api/presenca/[id]/cancelar */
export interface CancelarPresencaResponse {
  cancelado: boolean
  motivo?: string
  id?: string
  lista_id?: string
  aluno_id?: string
  confirmado_em?: string
  cancelado_em?: string
}

/** Resposta de GET /api/admin/presenca */
export interface AdminPresencaListResponse {
  items: ListaPresencaComContagem[]
}

export interface AdminPresencaAlunoItem {
  aluno_id: string
  full_name: string
  cpf: string
  confirmada: boolean
  confirmado_em: string | null
  cancelada: boolean
  cancelado_em: string | null
}

export interface AdminPresencaFaculdadeGrupo {
  institution: string
  total_previstos: number
  total_confirmados: number
  total_cancelados: number
  alunos: AdminPresencaAlunoItem[]
}

/** Resposta de GET /api/admin/presenca/[id]/alunos */
export interface AdminPresencaAlunosResponse {
  lista: ListaPresenca
  semestre_vigente: string
  dia_semana: Day
  total_previstos: number
  total_confirmados: number
  total_cancelados: number
  faculdades: AdminPresencaFaculdadeGrupo[]
}
