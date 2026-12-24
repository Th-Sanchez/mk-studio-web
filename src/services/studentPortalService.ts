import type { BodyPerimetry } from '../types/anamnesis'
import { apiRequest } from './api'
import type { PaymentMethod, PaymentStatus } from './billingService'
import type { TrainingSessionStatus } from './scheduleService'
import type { WorkoutPlanItem } from './workoutService'

export interface StudentWorkoutCompletion {
  id: string
  workoutPlanId: string
  divisionLabel: string
  planTitle: string
  completedDate: string
  completedExerciseIds: string[]
  completedExercisesCount: number
  totalExercisesCount: number
  notes: string | null
  completedAt: string
}

export interface StudentWorkoutsResponse {
  plans: WorkoutPlanItem[]
  recentCompletions: StudentWorkoutCompletion[]
}

export type StudentSessionRequestType = 'ABSENCE_NOTICE' | 'RESCHEDULE'
export type StudentSessionRequestStatus = 'PENDING' | 'ACKNOWLEDGED' | 'APPROVED' | 'REJECTED'

export interface StudentSessionRequestItem {
  id: string
  sessionId: string
  requestType: StudentSessionRequestType
  status: StudentSessionRequestStatus
  reason: string
  preferredDate: string | null
  preferredTime: string | null
  createdAt: string
}

export interface StudentPortalSessionItem {
  id: string
  sessionDate: string
  startTime: string
  endTime: string
  status: TrainingSessionStatus
  instructorName: string | null
  notes: string | null
  canRequestChange: boolean
  noticeDeadline: string
  activeRequest: StudentSessionRequestItem | null
}

export interface StudentScheduleResponse {
  noticeWindowHours: number
  scheduledCount: number
  completedCount: number
  missedCount: number
  attendanceRatePercent: number
  upcomingSessions: StudentPortalSessionItem[]
  recentSessions: StudentPortalSessionItem[]
}

export interface StudentSessionChangePayload {
  requestType: StudentSessionRequestType
  reason: string
  preferredDate?: string | null
  preferredTime?: string | null
}

export interface StudentEvolutionItem {
  id: string
  createdAt: string
  weightKg: number | null
  heightCm: number | null
  bmi: number | null
  bodyFatPercentage: number | null
  muscleMassKg: number | null
  bloodPressure: string | null
  restingHeartRate: number | null
  perimetry: BodyPerimetry | null
}

export interface StudentEvolutionResponse {
  assessments: StudentEvolutionItem[]
}

export interface StudentPixInfo {
  pixKey: string
  pixKeyType: string
  recipientName: string
  city: string
  instructions: string
}

export interface StudentPortalPayment {
  id: string
  description: string
  referenceMonth: string
  amountCents: number
  dueDate: string
  status: PaymentStatus
  overdue: boolean
  paidAt: string | null
  paymentMethod: PaymentMethod | null
  receiptCode: string | null
  pixPayload: string | null
  pixQrCodeDataUrl?: string | null
}

export interface StudentBillingResponse {
  planName: string | null
  monthlyFeeCents: number | null
  billingDueDay: number | null
  pixInfo: StudentPixInfo
  pendingCount: number
  overdueCount: number
  paidCount: number
  pendingAmountCents: number
  payments: StudentPortalPayment[]
}

export function fetchStudentWorkouts(): Promise<StudentWorkoutsResponse> {
  return apiRequest<StudentWorkoutsResponse>('/student/workouts', {}, true)
}

export function completeStudentWorkout(
  planId: string,
  completedExerciseIds: string[],
  notes?: string,
): Promise<StudentWorkoutCompletion> {
  return apiRequest<StudentWorkoutCompletion>(
    `/student/workouts/${planId}/completions`,
    {
      method: 'POST',
      body: JSON.stringify({
        completedExerciseIds,
        notes: notes?.trim() || null,
      }),
    },
    true,
  )
}

export function fetchStudentSchedule(): Promise<StudentScheduleResponse> {
  return apiRequest<StudentScheduleResponse>('/student/sessions', {}, true)
}

export function requestStudentSessionChange(
  sessionId: string,
  payload: StudentSessionChangePayload,
): Promise<StudentSessionRequestItem> {
  return apiRequest<StudentSessionRequestItem>(
    `/student/sessions/${sessionId}/request`,
    {
      method: 'POST',
      body: JSON.stringify({
        requestType: payload.requestType,
        reason: payload.reason.trim(),
        preferredDate: payload.preferredDate || null,
        preferredTime: payload.preferredTime?.trim() || null,
      }),
    },
    true,
  )
}

export function fetchStudentEvolution(): Promise<StudentEvolutionResponse> {
  return apiRequest<StudentEvolutionResponse>('/student/evolution', {}, true)
}

export function fetchStudentBilling(): Promise<StudentBillingResponse> {
  return apiRequest<StudentBillingResponse>('/student/billing', {}, true)
}
