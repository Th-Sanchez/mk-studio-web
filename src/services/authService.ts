import { apiRequest, clearLegacyAccessToken } from './api'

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

let sessionVerified = false

export function isSessionVerified(): boolean {
  return sessionVerified
}

/** Utilitário para isolar estado em memória entre testes unitários. */
export function resetSessionStateForTests(): void {
  sessionVerified = false
}

export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  const response = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  clearLegacyAccessToken()
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user))
  sessionVerified = true
  return response
}

export async function fetchCurrentSession(): Promise<AuthenticatedUser | null> {
  try {
    const user = await apiRequest<AuthenticatedUser>('/auth/me', {}, true)
    clearLegacyAccessToken()
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    sessionVerified = true
    return user
  } catch {
    clearLocalSession()
    return null
  }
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

export function clearLocalSession(): void {
  sessionVerified = false
  clearLegacyAccessToken()
  localStorage.removeItem(USER_STORAGE_KEY)
}

export async function logoutAdmin(): Promise<void> {
  clearLocalSession()
  try {
    await apiRequest<AuthMessageResponse>('/auth/logout', { method: 'POST' }, false)
  } catch {
    // Sessão local já limpa; falhas de rede no logout remoto não devem bloquear o usuário.
  }
}

export function getStoredAdminUser(): AuthenticatedUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthenticatedUser) : null
  } catch {
    return null
  }
}
