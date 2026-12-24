import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'
import * as authService from '../services/authService'
import * as reportService from '../services/reportService'
import type { ManagerialReport } from '../services/reportService'
import { ReportsPage } from './ReportsPage'

function makeReport(overrides: Partial<ManagerialReport> = {}): ManagerialReport {
  return {
    fromMonth: '2026-07',
    toMonth: '2026-12',
    monthsCount: 6,
    generatedAt: '2026-12-24T13:00:00Z',
    summary: {
      totalExpectedCents: 600000,
      totalReceivedCents: 480000,
      totalPendingCents: 120000,
      totalOverdueCents: 60000,
      collectionRatePercent: 80.0,
      delinquencyRatePercent: 10.0,
      activeStudentsNow: 12,
      newStudentsInPeriod: 4,
      churnedStudentsInPeriod: 1,
      averageRetentionRatePercent: 95.5,
      totalSessionsInPeriod: 80,
      completedSessionsInPeriod: 72,
      attendanceRatePercent: 90.0,
      peakDayLabel: 'Segunda',
      peakHourSlot: '08:00–09:00',
    },
    monthlySeries: [
      {
        month: '2026-11',
        expectedCents: 300000,
        receivedCents: 240000,
        overdueCents: 30000,
        delinquencyRatePercent: 10.0,
        newStudentsCount: 2,
        churnedStudentsCount: 1,
        activeBaseEstimate: 10,
        churnRatePercent: 10.0,
        retentionRatePercent: 90.0,
        completedSessionsCount: 36,
        missedSessionsCount: 4,
      },
      {
        month: '2026-12',
        expectedCents: 300000,
        receivedCents: 240000,
        overdueCents: 30000,
        delinquencyRatePercent: 10.0,
        newStudentsCount: 2,
        churnedStudentsCount: 0,
        activeBaseEstimate: 12,
        churnRatePercent: 0.0,
        retentionRatePercent: 100.0,
        completedSessionsCount: 36,
        missedSessionsCount: 4,
      },
    ],
    maxCellSessions: 6,
    occupancyHeatmap: [
      {
        dayOfWeek: 1,
        dayLabel: 'Seg',
        hour: 8,
        sessionCount: 6,
        completedCount: 5,
        intensityPercent: 100,
      },
    ],
    ...overrides,
  }
}

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    authService.resetSessionStateForTests()
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )
    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: vi.fn(() => 'blob:mock-url'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      value: vi.fn(),
    })
  })

  it('renderiza KPIs, série mensal, heatmap de ocupação e alterna filtros de período', async () => {
    const fetchSpy = vi
      .spyOn(reportService, 'fetchManagerialReport')
      .mockResolvedValue(makeReport())

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/relatorios']}>
        <Routes>
          <Route path="/relatorios" element={<ReportsPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Receita recebida')).toBeInTheDocument()
    expect(screen.getByText('95.5%')).toBeInTheDocument()
    expect(screen.getByText(/pico: segunda · 08:00–09:00/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Seg 08h: 6 sessões')).toBeInTheDocument()

    // Switch to 12 meses
    await user.click(screen.getByRole('button', { name: '12 meses' }))
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith({ months: 12 })
    })

    // Switch to custom range
    await user.click(screen.getByRole('button', { name: 'Personalizado' }))
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith({ fromMonth: '2026-07', toMonth: '2026-12' })
    })
  })

  it('dispara exportação CSV e PDF com sucesso', async () => {
    vi.spyOn(reportService, 'fetchManagerialReport').mockResolvedValue(makeReport())
    const csvSpy = vi
      .spyOn(reportService, 'exportManagerialReportCsv')
      .mockResolvedValue({
        blob: new Blob(['csv'], { type: 'text/csv' }),
        filename: 'relatorio.csv',
      })
    const pdfSpy = vi
      .spyOn(reportService, 'exportManagerialReportPdf')
      .mockResolvedValue({
        blob: new Blob(['pdf'], { type: 'application/pdf' }),
        filename: 'relatorio.pdf',
      })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/relatorios']}>
        <Routes>
          <Route path="/relatorios" element={<ReportsPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByText('Receita recebida')

    await user.click(screen.getByRole('button', { name: /^csv$/i }))
    await waitFor(() => {
      expect(csvSpy).toHaveBeenCalledWith({ months: 6 })
    })

    await user.click(screen.getByRole('button', { name: /^pdf$/i }))
    await waitFor(() => {
      expect(pdfSpy).toHaveBeenCalledWith({ months: 6 })
    })
  })

  it('redireciona INSTRUCTOR para /painel sem chamar endpoint de relatórios', async () => {
    const instructor = {
      id: 'inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    }
    localStorage.setItem('mk_studio_admin_user', JSON.stringify(instructor))
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(instructor)
    const fetchSpy = vi.spyOn(reportService, 'fetchManagerialReport')

    render(
      <MemoryRouter initialEntries={['/relatorios']}>
        <Routes>
          <Route
            path="/relatorios"
            element={
              <ProtectedRoute requireAdmin>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/painel" element={<div>Painel Inicial</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
