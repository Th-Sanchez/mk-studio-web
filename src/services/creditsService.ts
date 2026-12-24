import { apiRequest } from './api'

export type SessionPackageStatus = 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'CANCELED'
export type CreditBucket = 'PACKAGE' | 'MAKEUP'
export type CreditTransactionType =
  | 'PACKAGE_PURCHASE'
  | 'PACKAGE_CANCELED'
  | 'SESSION_CONSUMED'
  | 'SESSION_REFUND'
  | 'MAKEUP_GRANTED'
  | 'MAKEUP_REVERSED'
  | 'MANUAL_CREDIT'
  | 'MANUAL_DEBIT'

export const PACKAGE_STATUS_LABELS: Record<SessionPackageStatus, string> = {
  ACTIVE: 'Ativo',
  EXHAUSTED: 'Esgotado',
  EXPIRED: 'Expirado',
  CANCELED: 'Cancelado',
}

export const CREDIT_TX_TYPE_LABELS: Record<CreditTransactionType, string> = {
  PACKAGE_PURCHASE: 'Pacote contratado',
  PACKAGE_CANCELED: 'Pacote cancelado',
  SESSION_CONSUMED: 'Aula concluída',
  SESSION_REFUND: 'Estorno de aula',
  MAKEUP_GRANTED: 'Reposição concedida',
  MAKEUP_REVERSED: 'Reposição estornada',
  MANUAL_CREDIT: 'Ajuste manual (+)',
  MANUAL_DEBIT: 'Ajuste manual (-)',
}

export interface SessionPackageItem {
  id: string
  studentId: string
  name: string
  totalCredits: number
  remainingCredits: number
  usedCredits: number
  priceCents: number | null
  expiresAt: string | null
  status: SessionPackageStatus
  notes: string | null
  createdByName: string | null
  createdAt: string
}

export interface CreditTransactionItem {
  id: string
  studentId: string
  packageId: string | null
  packageName: string | null
  sessionId: string | null
  bucket: CreditBucket
  transactionType: CreditTransactionType
  delta: number
  balanceAfter: number
  reason: string | null
  createdByName: string | null
  createdAt: string
}

export interface StudentCreditsSummary {
  studentId: string
  packageCreditsRemaining: number
  makeupCreditsRemaining: number
  totalAvailableCredits: number
  activePackagesCount: number
  cancellationNoticeHours: number
  packages: SessionPackageItem[]
  transactions: CreditTransactionItem[]
}

export interface CreateSessionPackagePayload {
  name: string
  totalCredits: number
  priceCents?: number | null
  expiresAt?: string | null
  notes?: string | null
}

export interface AdjustCreditsPayload {
  delta: number
  reason: string
}

export function fetchStudentCredits(studentId: string): Promise<StudentCreditsSummary> {
  return apiRequest<StudentCreditsSummary>(
    `/admin/students/${encodeURIComponent(studentId)}/credits`,
    {},
    true,
  )
}

export function createStudentPackage(
  studentId: string,
  payload: CreateSessionPackagePayload,
): Promise<SessionPackageItem> {
  return apiRequest<SessionPackageItem>(
    `/admin/students/${encodeURIComponent(studentId)}/packages`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function cancelStudentPackage(
  studentId: string,
  packageId: string,
): Promise<SessionPackageItem> {
  return apiRequest<SessionPackageItem>(
    `/admin/students/${encodeURIComponent(studentId)}/packages/${encodeURIComponent(packageId)}/cancel`,
    { method: 'PATCH' },
    true,
  )
}

export function adjustStudentCredits(
  studentId: string,
  payload: AdjustCreditsPayload,
): Promise<StudentCreditsSummary> {
  return apiRequest<StudentCreditsSummary>(
    `/admin/students/${encodeURIComponent(studentId)}/credits/adjust`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}
