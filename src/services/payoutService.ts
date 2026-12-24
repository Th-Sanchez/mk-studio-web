import { apiRequest, apiRequestBlob, type BlobResponse } from './api'
import type { UserRole } from './authService'
import type { TeamUser } from './userService'

export type PayoutModel = 'NONE' | 'FIXED_PER_SESSION' | 'PERCENTAGE'
export type PayoutClosingStatus = 'CLOSED' | 'PAID'

export const PAYOUT_MODEL_LABELS: Record<PayoutModel, string> = {
  NONE: 'Sem regra de repasse',
  FIXED_PER_SESSION: 'Valor fixo por sessão',
  PERCENTAGE: 'Percentual de comissão',
}

export const PAYOUT_CLOSING_STATUS_LABELS: Record<PayoutClosingStatus, string> = {
  CLOSED: 'Fechado',
  PAID: 'Pago',
}

export interface PayoutSessionItem {
  sessionId: string
  sessionDate: string
  startTime: string
  endTime: string
  studentId: string
  studentFullName: string
  attributedRevenueCents: number
  payoutCents: number
}

export interface PayoutClosingItem {
  id: string
  instructorId: string
  instructorName: string
  referenceMonth: string
  payoutModel: PayoutModel
  payoutFixedCents: number | null
  payoutPercentage: number | null
  completedSessionsCount: number
  baseRevenueCents: number
  totalPayoutCents: number
  status: PayoutClosingStatus
  notes: string | null
  closedByName: string | null
  closedByEmail: string | null
  closedAt: string
  paidAt: string | null
  paidByName: string | null
}

export interface InstructorPayoutSummary {
  instructorId: string
  instructorName: string
  instructorEmail: string
  role: UserRole
  active: boolean
  payoutModel: PayoutModel
  payoutFixedCents: number | null
  payoutPercentage: number | null
  completedSessionsCount: number
  ignoredSessionsCount: number
  baseRevenueCents: number
  totalPayoutCents: number
  closing: PayoutClosingItem | null
  sessions: PayoutSessionItem[]
}

export interface MonthlyPayoutOverview {
  referenceMonth: string
  totalCompletedSessions: number
  totalPayoutCents: number
  closedCount: number
  paidCount: number
  instructors: InstructorPayoutSummary[]
}

export interface UpdatePayoutRulePayload {
  payoutModel: PayoutModel
  payoutFixedCents?: number | null
  payoutPercentage?: number | null
}

export interface ClosePayoutPayload {
  instructorId: string
  referenceMonth: string
  notes?: string | null
}

export function fetchMonthlyPayouts(month?: string): Promise<MonthlyPayoutOverview> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : ''
  return apiRequest<MonthlyPayoutOverview>(`/admin/payouts/monthly${qs}`, {}, true)
}

export function updateInstructorPayoutRule(
  instructorId: string,
  payload: UpdatePayoutRulePayload,
): Promise<TeamUser> {
  return apiRequest<TeamUser>(
    `/admin/payouts/instructors/${encodeURIComponent(instructorId)}/rule`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function closeInstructorPayout(payload: ClosePayoutPayload): Promise<PayoutClosingItem> {
  return apiRequest<PayoutClosingItem>(
    '/admin/payouts/closings',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function markPayoutClosingPaid(closingId: string): Promise<PayoutClosingItem> {
  return apiRequest<PayoutClosingItem>(
    `/admin/payouts/closings/${encodeURIComponent(closingId)}/pay`,
    { method: 'PATCH' },
    true,
  )
}

export function reopenPayoutClosing(closingId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/payouts/closings/${encodeURIComponent(closingId)}`,
    { method: 'DELETE' },
    true,
  )
}

export function exportInstructorPayoutCsv(
  instructorId: string,
  month?: string,
): Promise<BlobResponse> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : ''
  return apiRequestBlob(
    `/admin/payouts/instructors/${encodeURIComponent(instructorId)}/export.csv${qs}`,
    {},
    true,
  )
}

export function exportInstructorPayoutPdf(
  instructorId: string,
  month?: string,
): Promise<BlobResponse> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : ''
  return apiRequestBlob(
    `/admin/payouts/instructors/${encodeURIComponent(instructorId)}/export.pdf${qs}`,
    {},
    true,
  )
}
