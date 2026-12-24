import { apiRequest } from './api'

export type OperatingDayKey =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY'

export interface StudioSettings {
  studioName: string
  openingTime: string
  closingTime: string
  defaultSessionDurationMinutes: number
  operatingDays: OperatingDayKey[]
  cancellationNoticeHours: number
  reassessmentDueDays: number
  timezone: string
  updatedAt: string | null
}

export interface UpdateStudioSettingsPayload {
  studioName: string
  openingTime: string
  closingTime: string
  defaultSessionDurationMinutes: number
  operatingDays: OperatingDayKey[]
  cancellationNoticeHours: number
  reassessmentDueDays: number
}

export interface PlanTemplateItem {
  id: string
  name: string
  monthlyFeeCents: number
  defaultDueDay: number
  weeklyFrequency: number | null
  description: string | null
  active: boolean
  displayOrder: number
  createdAt: string
}

export interface PlanTemplatePayload {
  name: string
  monthlyFeeCents: number
  defaultDueDay: number
  weeklyFrequency?: number | null
  description?: string | null
  active?: boolean
  displayOrder?: number
}

export function fetchStudioSettings(): Promise<StudioSettings> {
  return apiRequest<StudioSettings>('/admin/settings', {}, true)
}

export function updateStudioSettings(
  payload: UpdateStudioSettingsPayload,
): Promise<StudioSettings> {
  return apiRequest<StudioSettings>(
    '/admin/settings',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function listPlanTemplates(onlyActive = false): Promise<PlanTemplateItem[]> {
  const qs = onlyActive ? '?onlyActive=true' : ''
  return apiRequest<PlanTemplateItem[]>(`/admin/settings/plans${qs}`, {}, true)
}

export function createPlanTemplate(payload: PlanTemplatePayload): Promise<PlanTemplateItem> {
  return apiRequest<PlanTemplateItem>(
    '/admin/settings/plans',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function updatePlanTemplate(
  id: string,
  payload: PlanTemplatePayload,
): Promise<PlanTemplateItem> {
  return apiRequest<PlanTemplateItem>(
    `/admin/settings/plans/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  )
}

export function deletePlanTemplate(id: string): Promise<void> {
  return apiRequest<void>(
    `/admin/settings/plans/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true,
  )
}
