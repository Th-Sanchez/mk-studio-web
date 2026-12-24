import { apiRequest, apiRequestBlob, type BlobResponse } from './api'
import type {
  AnamnesisHistoryItem,
  CreateReassessmentPayload,
  PagedResponse,
  PublicRegistrationPayload,
  PublicRegistrationResponse,
  ReassessmentDueStudent,
  StudentDetail,
  StudentListItem,
  StudentStatus,
  StudentSummaryCounts,
  TermsResponse,
  TrainingNoteItem,
  TrainingNotePayload,
  UpdateAssessmentPayload,
  UpdateStudentBillingPlanPayload,
  UpdateStudentPayload,
} from '../types/anamnesis'

export function fetchCurrentTerms(): Promise<TermsResponse> {
  return apiRequest<TermsResponse>('/public/terms/current')
}

export function submitPublicRegistration(
  payload: PublicRegistrationPayload,
): Promise<PublicRegistrationResponse> {
  return apiRequest<PublicRegistrationResponse>('/public/registrations', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchStudentsSummary(): Promise<StudentSummaryCounts> {
  return apiRequest<StudentSummaryCounts>('/admin/students/summary', {}, true)
}

export function fetchReassessmentsDue(days?: number): Promise<ReassessmentDueStudent[]> {
  const query = days ? `?days=${encodeURIComponent(String(days))}` : ''
  return apiRequest<ReassessmentDueStudent[]>(`/admin/students/reassessments-due${query}`, {}, true)
}

export interface ListStudentsParams {
  search?: string
  status?: StudentStatus | ''
  onlyHealthAlerts?: boolean
  page?: number
  size?: number
}

export function fetchStudents(params: ListStudentsParams = {}): Promise<PagedResponse<StudentListItem>> {
  const query = new URLSearchParams()
  if (params.search && params.search.trim()) {
    query.set('search', params.search.trim())
  }
  if (params.status) {
    query.set('status', params.status)
  }
  if (params.onlyHealthAlerts) {
    query.set('onlyHealthAlerts', 'true')
  }
  query.set('page', String(params.page ?? 0))
  query.set('size', String(params.size ?? 20))

  return apiRequest<PagedResponse<StudentListItem>>(`/admin/students?${query.toString()}`, {}, true)
}

export function fetchStudentDetail(id: string): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(`/admin/students/${id}`, {}, true)
}

export function fetchStudentAnamnesisHistory(studentId: string): Promise<AnamnesisHistoryItem[]> {
  return apiRequest<AnamnesisHistoryItem[]>(`/admin/students/${studentId}/anamnesis`, {}, true)
}

export function createStudentReassessment(
  studentId: string,
  payload: CreateReassessmentPayload,
): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${studentId}/anamnesis`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudent(id: string, payload: UpdateStudentPayload): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudentAssessment(
  studentId: string,
  anamnesisId: string,
  payload: UpdateAssessmentPayload,
): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${studentId}/anamnesis/${anamnesisId}/assessment`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudentStatus(id: string, status: StudentStatus): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    true,
  )
}

export function updateStudentBillingPlan(
  id: string,
  payload: UpdateStudentBillingPlanPayload,
): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${id}/billing-plan`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudentCommunicationsOptIn(
  id: string,
  optIn: boolean,
): Promise<StudentDetail> {
  return apiRequest<StudentDetail>(
    `/admin/students/${id}/communications-opt-in`,
    {
      method: 'PATCH',
      body: JSON.stringify({ optIn }),
    },
    true,
  )
}

export function deleteStudent(id: string): Promise<void> {
  return apiRequest<void>(`/admin/students/${id}`, { method: 'DELETE' }, true)
}

export function exportStudentPdf(id: string): Promise<BlobResponse> {
  return apiRequestBlob(`/admin/students/${id}/pdf`, {}, true)
}

export function exportStudentDataJson(id: string): Promise<BlobResponse> {
  return apiRequestBlob(`/admin/students/${id}/export`, {}, true)
}

export function fetchStudentTrainingNotes(studentId: string): Promise<TrainingNoteItem[]> {
  return apiRequest<TrainingNoteItem[]>(`/admin/students/${studentId}/training-notes`, {}, true)
}

export function createStudentTrainingNote(
  studentId: string,
  payload: TrainingNotePayload,
): Promise<TrainingNoteItem> {
  return apiRequest<TrainingNoteItem>(
    `/admin/students/${studentId}/training-notes`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updateStudentTrainingNote(
  studentId: string,
  noteId: string,
  payload: TrainingNotePayload,
): Promise<TrainingNoteItem> {
  return apiRequest<TrainingNoteItem>(
    `/admin/students/${studentId}/training-notes/${noteId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function deleteStudentTrainingNote(studentId: string, noteId: string): Promise<void> {
  return apiRequest<void>(`/admin/students/${studentId}/training-notes/${noteId}`, { method: 'DELETE' }, true)
}
