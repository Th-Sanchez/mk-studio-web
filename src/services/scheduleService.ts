import { apiRequest } from './api'

export type TrainingSessionStatus =
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'MISSED'
  | 'CANCELED'

export type DayOfWeekKey =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY'

export type SessionMutationScope = 'SINGLE' | 'FUTURE'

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
  recurrenceGroupId?: string | null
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

export interface CreateRecurringSessionsPayload {
  studentId: string
  instructorId?: string | null
  startDate: string
  daysOfWeek: DayOfWeekKey[]
  weeks: number
  startTime: string
  endTime: string
  skipConflicts?: boolean
  notes?: string | null
}

export interface RecurringSessionsResponse {
  recurrenceGroupId: string
  createdCount: number
  skippedCount: number
  skippedDates: string[]
  sessions: TrainingSessionItem[]
}

export interface SeriesCancellationResponse {
  recurrenceGroupId: string | null
  canceledCount: number
  sessions: TrainingSessionItem[]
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
    query ? `/admin/sessions?${query}` : '/admin/sessions',
    {},
    true,
  )
}

export function fetchStudentAttendance(
  studentId: string,
): Promise<StudentAttendanceSummary> {
  return apiRequest<StudentAttendanceSummary>(
    `/admin/sessions/students/${studentId}`,
    {},
    true,
  )
}

export function createTrainingSession(
  payload: CreateTrainingSessionPayload,
): Promise<TrainingSessionItem> {
  return apiRequest<TrainingSessionItem>(
    '/admin/sessions',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function createRecurringTrainingSessions(
  payload: CreateRecurringSessionsPayload,
): Promise<RecurringSessionsResponse> {
  return apiRequest<RecurringSessionsResponse>(
    '/admin/sessions/recurring',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function cancelFutureTrainingSessions(
  sessionId: string,
): Promise<SeriesCancellationResponse> {
  return apiRequest<SeriesCancellationResponse>(
    `/admin/sessions/${sessionId}/cancel-future`,
    { method: 'POST' },
    true,
  )
}

export function updateTrainingSession(
  sessionId: string,
  payload: UpdateTrainingSessionPayload,
): Promise<TrainingSessionItem> {
  return apiRequest<TrainingSessionItem>(
    `/admin/sessions/${sessionId}`,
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
    `/admin/sessions/${sessionId}/attendance`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function deleteTrainingSession(
  sessionId: string,
  scope: SessionMutationScope = 'SINGLE',
): Promise<void> {
  const path =
    scope === 'FUTURE'
      ? `/admin/sessions/${sessionId}?scope=FUTURE`
      : `/admin/sessions/${sessionId}`
  return apiRequest<void>(path, { method: 'DELETE' }, true)
}
