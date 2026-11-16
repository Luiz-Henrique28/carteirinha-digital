export type Day = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'
export type PassStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION'
export type CurrentStatus = PassStatus | 'NOT_REQUESTED'

export interface AppSettings {
  active_semester: string
  theme_color: string
}

export interface StudentProfile {
  id: string
  full_name: string
  cpf: string
  phone: string
  photo_url?: string | null
}

export interface StudentPass {
  id: string
  semester: string
  institution: string
  course: string
  days_of_week: Day[]
  status: PassStatus
  admin_feedback: string | null
  created_at: string
  reviewed_at: string | null
}

export interface CurrentPassResponse {
  settings: AppSettings
  profile: StudentProfile
  pass: StudentPass | null
  status: CurrentStatus
  valid_today?: boolean | null
}

/** Dados pré-preenchidos nos formulários de reenvio. */
export interface ApplicationInitial {
  full_name: string
  phone: string
  institution: string
  course: string
  days: Day[]
}
