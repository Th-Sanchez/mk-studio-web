import { apiRequest, apiRequestBlob, type BlobResponse } from './api'

export interface ManagerialReportSummary {
  totalExpectedCents: number
  totalReceivedCents: number
  totalPendingCents: number
  totalOverdueCents: number
  collectionRatePercent: number
  delinquencyRatePercent: number
  activeStudentsNow: number
  newStudentsInPeriod: number
  churnedStudentsInPeriod: number
  averageRetentionRatePercent: number
  totalSessionsInPeriod: number
  completedSessionsInPeriod: number
  attendanceRatePercent: number
  peakDayLabel: string | null
  peakHourSlot: string | null
}

export interface MonthlyMetricPoint {
  month: string
  expectedCents: number
  receivedCents: number
  overdueCents: number
  delinquencyRatePercent: number
  newStudentsCount: number
  churnedStudentsCount: number
  activeBaseEstimate: number
  churnRatePercent: number
  retentionRatePercent: number
  completedSessionsCount: number
  missedSessionsCount: number
}

export interface OccupancyCell {
  dayOfWeek: number
  dayLabel: string
  hour: number
  sessionCount: number
  completedCount: number
  intensityPercent: number
}

export interface ManagerialReport {
  fromMonth: string
  toMonth: string
  monthsCount: number
  generatedAt: string
  summary: ManagerialReportSummary
  monthlySeries: MonthlyMetricPoint[]
  maxCellSessions: number
  occupancyHeatmap: OccupancyCell[]
}

export interface ReportPeriodParams {
  months?: number
  fromMonth?: string
  toMonth?: string
}

function buildReportQuery(params: ReportPeriodParams = {}): string {
  const query = new URLSearchParams()
  if (params.fromMonth && params.toMonth) {
    query.set('fromMonth', params.fromMonth)
    query.set('toMonth', params.toMonth)
  } else if (params.months) {
    query.set('months', String(params.months))
  }
  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export function fetchManagerialReport(
  params: ReportPeriodParams = {},
): Promise<ManagerialReport> {
  return apiRequest<ManagerialReport>(
    `/admin/reports/overview${buildReportQuery(params)}`,
    {},
    true,
  )
}

export function exportManagerialReportCsv(
  params: ReportPeriodParams = {},
): Promise<BlobResponse> {
  return apiRequestBlob(`/admin/reports/export.csv${buildReportQuery(params)}`, {}, true)
}

export function exportManagerialReportPdf(
  params: ReportPeriodParams = {},
): Promise<BlobResponse> {
  return apiRequestBlob(`/admin/reports/export.pdf${buildReportQuery(params)}`, {}, true)
}
