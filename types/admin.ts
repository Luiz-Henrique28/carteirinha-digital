import type { AppSettings, Day, PassStatus } from './pass'

export type StatusFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'

export interface AdminProfileSummary {
  id: string
  full_name: string
  cpf: string
  phone: string
  photo_path?: string | null
  photo_url?: string | null
}

export interface AdminPassItem {
  id: string
  semester: string
  institution: string
  course: string
  days_of_week: Day[]
  status: PassStatus
  admin_feedback: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
  profiles: AdminProfileSummary
}

export interface AdminCounts {
  pending: number
  approved: number
  rejected: number
  total: number
}

export interface AdminPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface AdminListResponse {
  semester: string
  active_semester?: string
  semesters?: string[]
  counts: AdminCounts
  pagination?: AdminPagination
  items: AdminPassItem[]
}

export interface AdminPassDetail {
  active_semester?: string
  pass: {
    id: string
    semester: string
    institution: string
    course: string
    days_of_week: Day[]
    status: PassStatus
    admin_feedback: string | null
    reviewed_by: string | null
    reviewed_at: string | null
    created_at: string
    updated_at: string
  }
  profile: { id: string; full_name: string; cpf: string; phone: string }
  documents: {
    photo_url: string | null
    id_doc_url: string | null
    residence_doc_url: string | null
    enrollment_doc_url: string | null
  }
}

export interface AdminSettingsResponse {
  settings: AppSettings
}
