import { apiRequest, clearAccessToken, setAccessToken } from './api'

const USER_STORAGE_KEY = 'mk_studio_admin_user'

export type UserRole = 'ADMIN' | 'INSTRUCTOR'

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  INSTRUCTOR: 'Instrutor',
}

export interface AuthenticatedUser {
  id: string
  name: string
  email: string
  role: UserRole | string
}

export function isInstructorUser(user?: Pick<AuthenticatedUser, 'role'> | null): boolean {
  return user?.role === 'INSTRUCTOR'
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: AuthenticatedUser
}

export interface AuthMessageResponse {
  message: string
}

export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  const response = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  setAccessToken(response.accessToken)
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user))
  return response
}

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>(
    '/auth/change-password',
    {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    true,
  )
}

export function requestPasswordReset(email: string): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function confirmPasswordReset(
  token: string,
  newPassword: string,
): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}

export function logoutAdmin(): void {
  clearAccessToken()
  localStorage.removeItem(USER_STORAGE_KEY)
}

export function getStoredAdminUser(): AuthenticatedUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthenticatedUser) : null
  } catch {
    return null
  }
}
