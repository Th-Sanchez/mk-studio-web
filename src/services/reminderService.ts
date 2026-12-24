import type { PagedResponse } from '../types/anamnesis'
import { apiRequest } from './api'

export type ReminderType =
  | 'SESSION_D1'
  | 'PAYMENT_DUE_D2'
  | 'PAYMENT_OVERDUE_D3'
  | 'CHURN_RISK_ALERT'

export type ReminderChannel = 'WHATSAPP' | 'EMAIL' | 'INTERNAL'
export type ReminderDispatchStatus = 'SENT' | 'SKIPPED_OPT_OUT' | 'FAILED'

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  SESSION_D1: 'Sessão (D-1)',
  PAYMENT_DUE_D2: 'Vencimento Pix (D-2)',
  PAYMENT_OVERDUE_D3: 'Atraso Pix (D+3)',
  CHURN_RISK_ALERT: 'Risco de evasão',
}

export const REMINDER_STATUS_LABELS: Record<ReminderDispatchStatus, string> = {
  SENT: 'Enviado',
  SKIPPED_OPT_OUT: 'Pulado (Opt-out LGPD)',
  FAILED: 'Falha',
}

export const REMINDER_CHANNEL_LABELS: Record<ReminderChannel, string> = {
  WHATSAPP: 'WhatsApp',
  EMAIL: 'E-mail',
  INTERNAL: 'Alerta interno',
}

export interface ReminderDispatchItem {
  id: string
  studentId: string
  studentFullName: string
  reminderType: ReminderType
  channel: ReminderChannel
  recipient: string
  referenceDate: string
  referenceEntityId: string | null
  status: ReminderDispatchStatus
  messagePreview: string | null
  errorMessage: string | null
  dispatchedAt: string
}

export interface ChurnRiskStudent {
  studentId: string
  fullName: string
  phone: string
  lastCompletedSessionDate: string | null
  daysWithoutAttendance: number
  hasUpcomingSession: boolean
  communicationsOptIn: boolean
}

export interface ReminderRunSummary {
  dryRun: boolean
  referenceDate: string
  sentCount: number
  skippedOptOutCount: number
  skippedDuplicateCount: number
  failedCount: number
  churnRiskCount: number
}

export function fetchReminderDispatches(params: {
  type?: ReminderType | ''
  status?: ReminderDispatchStatus | ''
  page?: number
  size?: number
} = {}): Promise<PagedResponse<ReminderDispatchItem>> {
  const query = new URLSearchParams()
  if (params.type) query.set('type', params.type)
  if (params.status) query.set('status', params.status)
  query.set('page', String(params.page ?? 0))
  query.set('size', String(params.size ?? 20))
  return apiRequest<PagedResponse<ReminderDispatchItem>>(
    `/admin/reminders/dispatches?${query.toString()}`,
    {},
    true,
  )
}

export function fetchChurnRiskStudents(days?: number): Promise<ChurnRiskStudent[]> {
  const suffix = days ? `?days=${days}` : ''
  return apiRequest<ChurnRiskStudent[]>(`/admin/reminders/churn-risk${suffix}`, {}, true)
}

export function runReminders(dryRun: boolean): Promise<ReminderRunSummary> {
  return apiRequest<ReminderRunSummary>(
    `/admin/reminders/run?dryRun=${dryRun ? 'true' : 'false'}`,
    { method: 'POST' },
    true,
  )
}
