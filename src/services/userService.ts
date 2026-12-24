import { apiRequest } from './api'
import type { UserRole } from './authService'

export interface TeamUser {
  id: string
  name: string
  email: string
  role: UserRole
  active: boolean
  createdAt: string
  payoutModel?: 'NONE' | 'FIXED_PER_SESSION' | 'PERCENTAGE'
  payoutFixedCents?: number | null
  payoutPercentage?: number | null
}

export interface CreateTeamUserPayload {
  name: string
  email: string
  password: string
  role: UserRole
}

export interface UpdateTeamUserPayload {
  role?: UserRole
  active?: boolean
}

export function listTeamUsers(): Promise<TeamUser[]> {
  return apiRequest<TeamUser[]>('/admin/users', {}, true)
}

export function createTeamUser(payload: CreateTeamUserPayload): Promise<TeamUser> {
  return apiRequest<TeamUser>(
    '/admin/users',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateTeamUser(
  id: string,
  payload: UpdateTeamUserPayload,
): Promise<TeamUser> {
  return apiRequest<TeamUser>(
    `/admin/users/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    true,
  )
}
