import type { StudentStatus } from '../types/anamnesis'
import { apiRequest } from './api'
import type { AuthMessageResponse } from './authService'

const STUDENT_USER_STORAGE_KEY = 'mk_studio_student_portal_user'

export type StudentAuthChannel = 'WHATSAPP' | 'EMAIL'

export interface StudentPortalProfile {
  studentId: string
  fullName: string
  phone: string
  email: string | null
  status: StudentStatus
  planName: string | null
  monthlyFeeCents: number | null
  billingDueDay: number | null
  role: 'STUDENT'
}

export interface StudentLoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  student: StudentPortalProfile
}

let studentSessionVerified = false

export function isStudentSessionVerified(): boolean {
  return studentSessionVerified
}

export function resetStudentSessionStateForTests(): void {
  studentSessionVerified = false
}

export function requestStudentOtp(
  identifier: string,
  channel?: StudentAuthChannel,
): Promise<AuthMessageResponse> {
  return apiRequest<AuthMessageResponse>('/student/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ identifier, channel: channel ?? null }),
  })
}

export async function verifyStudentOtp(
  identifier: string,
  code: string,
): Promise<StudentLoginResponse> {
  const response = await apiRequest<StudentLoginResponse>('/student/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ identifier, code }),
  })
  persistStudentProfile(response.student)
  return response
}

export async function verifyStudentMagicLink(token: string): Promise<StudentLoginResponse> {
  const response = await apiRequest<StudentLoginResponse>('/student/auth/verify-magic-link', {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
  persistStudentProfile(response.student)
  return response
}

export async function fetchCurrentStudentSession(): Promise<StudentPortalProfile | null> {
  try {
    const student = await apiRequest<StudentPortalProfile>('/student/me', {}, true)
    if (student.role !== 'STUDENT') {
      clearLocalStudentSession()
      return null
    }
    persistStudentProfile(student)
    return student
  } catch {
    clearLocalStudentSession()
    return null
  }
}

export function clearLocalStudentSession(): void {
  studentSessionVerified = false
  localStorage.removeItem(STUDENT_USER_STORAGE_KEY)
}

export async function logoutStudent(): Promise<void> {
  clearLocalStudentSession()
  try {
    await apiRequest<AuthMessageResponse>('/student/auth/logout', { method: 'POST' }, false)
  } catch {
    // Sessão local já limpa; falhas de rede no logout remoto não devem bloquear o usuário.
  }
}

export function getStoredStudentProfile(): StudentPortalProfile | null {
  try {
    const raw = localStorage.getItem(STUDENT_USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as StudentPortalProfile) : null
  } catch {
    return null
  }
}

function persistStudentProfile(profile: StudentPortalProfile): void {
  localStorage.setItem(STUDENT_USER_STORAGE_KEY, JSON.stringify(profile))
  studentSessionVerified = true
}
