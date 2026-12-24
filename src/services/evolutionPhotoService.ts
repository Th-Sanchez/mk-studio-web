import { apiRequest, apiRequestBlob, type BlobResponse } from './api'

export type EvolutionPhotoAngle = 'FRONT' | 'SIDE' | 'BACK' | 'OTHER'

export const EVOLUTION_PHOTO_ANGLE_LABELS: Record<EvolutionPhotoAngle, string> = {
  FRONT: 'Frente',
  SIDE: 'Lateral',
  BACK: 'Costas',
  OTHER: 'Outro',
}

export interface EvolutionPhotoItem {
  id: string
  studentId: string
  takenDate: string
  angle: EvolutionPhotoAngle
  notes: string | null
  contentType: string
  sizeBytes: number
  uploadedByName: string | null
  createdAt: string
  signedUrl: string
  signedUrlExpiresAt: string
}

export interface UploadEvolutionPhotoPayload {
  file: File
  takenDate: string
  angle: EvolutionPhotoAngle
  notes?: string | null
}

export function fetchStudentEvolutionPhotos(studentId: string): Promise<EvolutionPhotoItem[]> {
  return apiRequest<EvolutionPhotoItem[]>(
    `/admin/students/${studentId}/evolution-photos`,
    {},
    true,
  )
}

export function uploadStudentEvolutionPhoto(
  studentId: string,
  payload: UploadEvolutionPhotoPayload,
): Promise<EvolutionPhotoItem> {
  const formData = new FormData()
  formData.append('file', payload.file)
  formData.append('takenDate', payload.takenDate)
  formData.append('angle', payload.angle)
  if (payload.notes && payload.notes.trim()) {
    formData.append('notes', payload.notes.trim())
  }

  return apiRequest<EvolutionPhotoItem>(
    `/admin/students/${studentId}/evolution-photos`,
    {
      method: 'POST',
      body: formData,
    },
    true,
  )
}

export function fetchEvolutionPhotoBlob(signedUrl: string): Promise<BlobResponse> {
  return apiRequestBlob(signedUrl, {}, true)
}

export function deleteStudentEvolutionPhoto(studentId: string, photoId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/students/${studentId}/evolution-photos/${photoId}`,
    { method: 'DELETE' },
    true,
  )
}
