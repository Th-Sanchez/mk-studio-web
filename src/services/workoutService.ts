import { apiRequest } from './api'

export interface WorkoutExerciseItem {
  id: string
  exerciseOrder: number
  name: string
  muscleGroup: string | null
  setsCount: number
  repsTarget: string
  targetLoadKg: number | null
  restSeconds: number | null
  notes: string | null
  latestLoadKg: number | null
  latestPerformedDate: string | null
  previousLoadKg: number | null
  loadDeltaKg: number | null
  logsCount: number
}

export interface WorkoutPlanItem {
  id: string
  studentId: string
  divisionLabel: string
  title: string
  goalNotes: string | null
  active: boolean
  displayOrder: number
  createdByName: string | null
  createdAt: string
  updatedAt: string
  exercises: WorkoutExerciseItem[]
}

export interface WorkoutExercisePayload {
  id?: string
  name: string
  muscleGroup?: string | null
  setsCount: number
  repsTarget: string
  targetLoadKg?: number | null
  restSeconds?: number | null
  notes?: string | null
}

export interface WorkoutPlanPayload {
  divisionLabel: string
  title: string
  goalNotes?: string | null
  active?: boolean
  displayOrder?: number
  exercises: WorkoutExercisePayload[]
}

export interface WorkoutExerciseLogItem {
  id: string
  workoutExerciseId: string
  exerciseName: string
  divisionLabel: string
  performedDate: string
  setsCompleted: number | null
  repsPerformed: string | null
  loadKg: number
  notes: string | null
  recordedByName: string | null
  createdAt: string
}

export interface WorkoutExerciseLogPayload {
  performedDate: string
  setsCompleted?: number | null
  repsPerformed?: string | null
  loadKg: number
  notes?: string | null
}

export function fetchStudentWorkouts(studentId: string): Promise<WorkoutPlanItem[]> {
  return apiRequest<WorkoutPlanItem[]>(`/admin/students/${studentId}/workouts`, {}, true)
}

export function createStudentWorkout(
  studentId: string,
  payload: WorkoutPlanPayload,
): Promise<WorkoutPlanItem> {
  return apiRequest<WorkoutPlanItem>(
    `/admin/students/${studentId}/workouts`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudentWorkout(
  studentId: string,
  planId: string,
  payload: WorkoutPlanPayload,
): Promise<WorkoutPlanItem> {
  return apiRequest<WorkoutPlanItem>(
    `/admin/students/${studentId}/workouts/${planId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function duplicateStudentWorkout(
  studentId: string,
  planId: string,
): Promise<WorkoutPlanItem> {
  return apiRequest<WorkoutPlanItem>(
    `/admin/students/${studentId}/workouts/${planId}/duplicate`,
    { method: 'POST' },
    true,
  )
}

export function deleteStudentWorkout(studentId: string, planId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/students/${studentId}/workouts/${planId}`,
    { method: 'DELETE' },
    true,
  )
}

export function fetchExerciseLoadLogs(
  studentId: string,
  planId: string,
  exerciseId: string,
): Promise<WorkoutExerciseLogItem[]> {
  return apiRequest<WorkoutExerciseLogItem[]>(
    `/admin/students/${studentId}/workouts/${planId}/exercises/${exerciseId}/logs`,
    {},
    true,
  )
}

export function logExerciseLoad(
  studentId: string,
  planId: string,
  exerciseId: string,
  payload: WorkoutExerciseLogPayload,
): Promise<WorkoutExerciseLogItem> {
  return apiRequest<WorkoutExerciseLogItem>(
    `/admin/students/${studentId}/workouts/${planId}/exercises/${exerciseId}/logs`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function deleteExerciseLoadLog(
  studentId: string,
  planId: string,
  exerciseId: string,
  logId: string,
): Promise<void> {
  return apiRequest<void>(
    `/admin/students/${studentId}/workouts/${planId}/exercises/${exerciseId}/logs/${logId}`,
    { method: 'DELETE' },
    true,
  )
}
