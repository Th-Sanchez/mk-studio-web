import { apiRequest } from './api'

export type TrainingSessionStatus =
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'MISSED'
  | 'CANCELED'

export const TRAINING_SESSION_STATUS_LABELS: Record<TrainingSessionStatus, string> = {
  SCHEDULED: 'Agendada',
  COMPLETED: 'Presente',
  MISSED: 'Falta',
  CANCELED: 'Cancelada',
}

export interface TrainingSessionItem {
  id: string
  studentId: string
  studentFullName: string
  studentPhone: string
  instructorId: string | null
  instructorName: string | null
  sessionDate: string
  startTime: string
  endTime: string
  status: TrainingSessionStatus
  notes: string | null
  checkedInAt: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
}

export interface StudentAttendanceSummary {
  scheduledCount: number
  completedCount: number
  missedCount: number
  canceledCount: number
  attendanceRatePercent: number
  sessions: TrainingSessionItem[]
}

export interface CreateTrainingSessionPayload {
  studentId: string
  instructorId?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  notes?: string | null
}

export interface UpdateTrainingSessionPayload {
  instructorId?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  notes?: string | null
}

export interface UpdateAttendancePayload {
  status: TrainingSessionStatus
  notes?: string | null
}

export interface ListSessionsParams {
  from?: string
  to?: string
  studentId?: string
  status?: TrainingSessionStatus
}

export function listTrainingSessions(
  params: ListSessionsParams = {},
): Promise<TrainingSessionItem[]> {
  const searchParams = new URLSearchParams()
  if (params.from) searchParams.set('from', params.from)
  if (params.to) searchParams.set('to', params.to)
  if (params.studentId) searchParams.set('studentId', params.studentId)
  if (params.status) searchParams.set('status', params.status)
  const query = searchParams.toString()
  return apiRequest<TrainingSessionItem[]>(
    query ? `/api/admin/sessions?${query}` : '/api/admin/sessions',
    {},
    true,
  )
}

export function fetchStudentAttendance(
  studentId: string,
): Promise<StudentAttendanceSummary> {
  return apiRequest<StudentAttendanceSummary>(
    `/api/admin/sessions/students/${studentId}`,
    {},
    true,
  )
}

export function createTrainingSession(
  payload: CreateTrainingSessionPayload,
): Promise<TrainingSessionItem> {
  return apiRequest<TrainingSessionItem>(
    '/api/admin/sessions',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateTrainingSession(
  sessionId: string,
  payload: UpdateTrainingSessionPayload,
): Promise<TrainingSessionItem> {
  return apiRequest<TrainingSessionItem>(
    `/api/admin/sessions/${sessionId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateSessionAttendance(
  sessionId: string,
  payload: UpdateAttendancePayload,
): Promise<TrainingSessionItem> {
  return apiRequest<TrainingSessionItem>(
    `/api/admin/sessions/${sessionId}/attendance`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function deleteTrainingSession(sessionId: string): Promise<void> {
  return apiRequest<void>(
    `/api/admin/sessions/${sessionId}`,
    { method: 'DELETE' },
    true,
  )
}
