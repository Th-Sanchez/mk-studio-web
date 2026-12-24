import type { PagedResponse } from '../types/anamnesis'
import { apiRequest } from './api'

export type AuditAction =
  | 'STUDENT_VIEWED'
  | 'STUDENT_PDF_EXPORTED'
  | 'STUDENT_DATA_EXPORTED'
  | 'STUDENT_UPDATED'
  | 'ASSESSMENT_UPDATED'
  | 'REASSESSMENT_CREATED'
  | 'STUDENT_STATUS_UPDATED'
  | 'STUDENT_DELETED'
  | 'STUDENT_RETENTION_PURGED'
  | 'TRAINING_NOTE_CREATED'
  | 'TRAINING_NOTE_UPDATED'
  | 'TRAINING_NOTE_DELETED'
  | 'SESSION_CREATED'
  | 'SESSION_UPDATED'
  | 'SESSION_ATTENDANCE_UPDATED'
  | 'SESSION_DELETED'
  | 'PAYMENT_CREATED'
  | 'PAYMENT_UPDATED'
  | 'PAYMENT_MARKED_PAID'
  | 'PAYMENT_CANCELED'
  | 'PAYMENT_DELETED'
  | 'WORKOUT_PLAN_CREATED'
  | 'WORKOUT_PLAN_UPDATED'
  | 'WORKOUT_PLAN_DELETED'
  | 'WORKOUT_LOAD_LOGGED'
  | 'EVOLUTION_PHOTO_UPLOADED'
  | 'EVOLUTION_PHOTO_VIEWED'
  | 'EVOLUTION_PHOTO_DELETED'
  | 'STUDENT_PORTAL_OTP_REQUESTED'
  | 'STUDENT_PORTAL_LOGIN_SUCCEEDED'
  | 'STUDENT_PORTAL_LOGIN_FAILED'
  | 'STUDENT_PORTAL_LOGOUT'
  | 'STUDENT_WORKOUT_COMPLETED'
  | 'STUDENT_SESSION_CHANGE_REQUESTED'
  | 'PAYMENT_PIX_ISSUED'
  | 'COMMUNICATIONS_OPT_IN_UPDATED'
  | 'SESSION_PACKAGE_CREATED'
  | 'SESSION_PACKAGE_CANCELED'
  | 'SESSION_CREDIT_CONSUMED'
  | 'SESSION_CREDIT_REFUNDED'
  | 'SESSION_MAKEUP_GRANTED'
  | 'SESSION_CREDIT_ADJUSTED'

export const AUDIT_ACTIONS: AuditAction[] = [
  'STUDENT_VIEWED',
  'STUDENT_PDF_EXPORTED',
  'STUDENT_DATA_EXPORTED',
  'STUDENT_UPDATED',
  'ASSESSMENT_UPDATED',
  'REASSESSMENT_CREATED',
  'STUDENT_STATUS_UPDATED',
  'STUDENT_DELETED',
  'STUDENT_RETENTION_PURGED',
  'TRAINING_NOTE_CREATED',
  'TRAINING_NOTE_UPDATED',
  'TRAINING_NOTE_DELETED',
  'SESSION_CREATED',
  'SESSION_UPDATED',
  'SESSION_ATTENDANCE_UPDATED',
  'SESSION_DELETED',
  'PAYMENT_CREATED',
  'PAYMENT_UPDATED',
  'PAYMENT_MARKED_PAID',
  'PAYMENT_CANCELED',
  'PAYMENT_DELETED',
  'WORKOUT_PLAN_CREATED',
  'WORKOUT_PLAN_UPDATED',
  'WORKOUT_PLAN_DELETED',
  'WORKOUT_LOAD_LOGGED',
  'EVOLUTION_PHOTO_UPLOADED',
  'EVOLUTION_PHOTO_VIEWED',
  'EVOLUTION_PHOTO_DELETED',
  'STUDENT_PORTAL_OTP_REQUESTED',
  'STUDENT_PORTAL_LOGIN_SUCCEEDED',
  'STUDENT_PORTAL_LOGIN_FAILED',
  'STUDENT_PORTAL_LOGOUT',
  'STUDENT_WORKOUT_COMPLETED',
  'STUDENT_SESSION_CHANGE_REQUESTED',
  'PAYMENT_PIX_ISSUED',
  'COMMUNICATIONS_OPT_IN_UPDATED',
  'SESSION_PACKAGE_CREATED',
  'SESSION_PACKAGE_CANCELED',
  'SESSION_CREDIT_CONSUMED',
  'SESSION_CREDIT_REFUNDED',
  'SESSION_MAKEUP_GRANTED',
  'SESSION_CREDIT_ADJUSTED',
]

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  STUDENT_VIEWED: 'Ficha visualizada',
  STUDENT_PDF_EXPORTED: 'PDF exportado',
  STUDENT_DATA_EXPORTED: 'Dados exportados (JSON)',
  STUDENT_UPDATED: 'Dados cadastrais atualizados',
  ASSESSMENT_UPDATED: 'Avaliação atualizada',
  REASSESSMENT_CREATED: 'Reavaliação registrada',
  STUDENT_STATUS_UPDATED: 'Status do aluno alterado',
  STUDENT_DELETED: 'Aluno excluído',
  STUDENT_RETENTION_PURGED: 'Expurgo por retenção LGPD',
  TRAINING_NOTE_CREATED: 'Nota de treino criada',
  TRAINING_NOTE_UPDATED: 'Nota de treino atualizada',
  TRAINING_NOTE_DELETED: 'Nota de treino excluída',
  SESSION_CREATED: 'Sessão agendada',
  SESSION_UPDATED: 'Sessão atualizada',
  SESSION_ATTENDANCE_UPDATED: 'Presença atualizada',
  SESSION_DELETED: 'Sessão excluída',
  PAYMENT_CREATED: 'Cobrança criada',
  PAYMENT_UPDATED: 'Cobrança atualizada',
  PAYMENT_MARKED_PAID: 'Cobrança paga',
  PAYMENT_CANCELED: 'Cobrança cancelada',
  PAYMENT_DELETED: 'Cobrança excluída',
  WORKOUT_PLAN_CREATED: 'Ficha de treino criada',
  WORKOUT_PLAN_UPDATED: 'Ficha de treino atualizada',
  WORKOUT_PLAN_DELETED: 'Ficha de treino excluída',
  WORKOUT_LOAD_LOGGED: 'Carga registrada',
  EVOLUTION_PHOTO_UPLOADED: 'Foto de evolução enviada',
  EVOLUTION_PHOTO_VIEWED: 'Foto de evolução visualizada',
  EVOLUTION_PHOTO_DELETED: 'Foto de evolução excluída',
  STUDENT_PORTAL_OTP_REQUESTED: 'Código OTP do portal solicitado',
  STUDENT_PORTAL_LOGIN_SUCCEEDED: 'Login no Portal do Aluno',
  STUDENT_PORTAL_LOGIN_FAILED: 'Falha de login no Portal do Aluno',
  STUDENT_PORTAL_LOGOUT: 'Logout no Portal do Aluno',
  STUDENT_WORKOUT_COMPLETED: 'Treino concluído pelo aluno',
  STUDENT_SESSION_CHANGE_REQUESTED: 'Solicitação de falta/remarcação',
  PAYMENT_PIX_ISSUED: 'QR Code Pix gerado',
  COMMUNICATIONS_OPT_IN_UPDATED: 'Preferência de lembretes (LGPD)',
  SESSION_PACKAGE_CREATED: 'Pacote de aulas criado',
  SESSION_PACKAGE_CANCELED: 'Pacote de aulas cancelado',
  SESSION_CREDIT_CONSUMED: 'Crédito de aula consumido',
  SESSION_CREDIT_REFUNDED: 'Crédito de aula estornado',
  SESSION_MAKEUP_GRANTED: 'Crédito de reposição concedido',
  SESSION_CREDIT_ADJUSTED: 'Ajuste manual de créditos',
}

export interface AuditLogItem {
  id: string
  action: AuditAction
  studentId: string
  anamnesisId: string | null
  actorUserId: string | null
  actorEmail: string
  actorName: string
  actorIp: string | null
  details: string | null
  createdAt: string
}

export interface ListAuditLogsParams {
  studentId?: string
  action?: AuditAction | ''
  page?: number
  size?: number
}

export interface RetentionCandidate {
  studentId: string
  fullName: string
  inactivatedAt: string
  daysInactive: number
}

export interface RetentionPreview {
  inactiveDays: number
  autoPurgeEnabled: boolean
  batchSize: number
  cutoffDate: string
  eligibleCount: number
  candidates: RetentionCandidate[]
}

export interface RetentionExecutionResult {
  dryRun: boolean
  inactiveDays: number
  cutoffDate: string
  eligibleCount: number
  purgedCount: number
  purgedStudentIds: string[]
  executedAt: string
}

export function fetchAuditLogs(
  params: ListAuditLogsParams = {},
): Promise<PagedResponse<AuditLogItem>> {
  const query = new URLSearchParams()
  if (params.studentId && params.studentId.trim()) {
    query.set('studentId', params.studentId.trim())
  }
  if (params.action) {
    query.set('action', params.action)
  }
  query.set('page', String(params.page ?? 0))
  query.set('size', String(params.size ?? 20))

  return apiRequest<PagedResponse<AuditLogItem>>(`/admin/audit-logs?${query.toString()}`, {}, true)
}

export function fetchRetentionPreview(): Promise<RetentionPreview> {
  return apiRequest<RetentionPreview>('/admin/retention/preview', {}, true)
}

export function executeDataRetention(dryRun: boolean): Promise<RetentionExecutionResult> {
  const flag = dryRun ? 'true' : 'false'
  return apiRequest<RetentionExecutionResult>(
    `/admin/retention/execute?dryRun=${flag}`,
    { method: 'POST' },
    true,
  )
}
