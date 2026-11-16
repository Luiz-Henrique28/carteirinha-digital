export type Role = 'STUDENT' | 'ADMIN'

export interface AuthUser {
  id: string
  role: Role
  full_name?: string
}

export interface CheckCpfResponse {
  exists: boolean
  firstName?: string
}

export interface LoginResponse {
  user: { id: string; role: Role }
}

export interface MeResponse {
  user: AuthUser
}
