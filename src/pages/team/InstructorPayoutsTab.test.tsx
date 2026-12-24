import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as payoutService from '../../services/payoutService'
import type { MonthlyPayoutOverview } from '../../services/payoutService'
import { InstructorPayoutsTab } from './InstructorPayoutsTab'

function makeOverview(overrides: Partial<MonthlyPayoutOverview> = {}): MonthlyPayoutOverview {
  return {
    referenceMonth: '2026-12',
    totalCompletedSessions: 3,
    totalPayoutCents: 18000,
    closedCount: 0,
    paidCount: 0,
    instructors: [
      {
        instructorId: 'inst-1',
        instructorName: 'Camila Instrutora',
        instructorEmail: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
        active: true,
        payoutModel: 'FIXED_PER_SESSION',
        payoutFixedCents: 6000,
        payoutPercentage: null,
        completedSessionsCount: 3,
        ignoredSessionsCount: 1,
        baseRevenueCents: 0,
        totalPayoutCents: 18000,
        closing: null,
        sessions: [
          {
            sessionId: 'sess-1',
            sessionDate: '2026-12-05',
            startTime: '08:00:00',
            endTime: '09:00:00',
            studentId: 'student-1',
            studentFullName: 'Maria Silva',
            attributedRevenueCents: 10000,
            payoutCents: 6000,
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe('InstructorPayoutsTab', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: vi.fn(() => 'blob:mock-url'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      value: vi.fn(),
    })
  })

  it('exibe resumo mensal, expande sessões elegíveis, fecha mês, marca pago e exporta CSV/PDF', async () => {
    const closedOverview = makeOverview({
      closedCount: 1,
      instructors: [
        {
          ...makeOverview().instructors[0],
          closing: {
            id: 'close-1',
            instructorId: 'inst-1',
            instructorName: 'Camila Instrutora',
            referenceMonth: '2026-12',
            payoutModel: 'FIXED_PER_SESSION',
            payoutFixedCents: 6000,
            payoutPercentage: null,
            completedSessionsCount: 3,
            baseRevenueCents: 0,
            totalPayoutCents: 18000,
            status: 'CLOSED',
            notes: null,
            closedByName: 'Personal MK',
            closedByEmail: 'admin@mkstudio.local',
            closedAt: '2026-12-24T13:00:00Z',
            paidAt: null,
            paidByName: null,
          },
        },
      ],
    })
    vi.spyOn(payoutService, 'fetchMonthlyPayouts')
      .mockResolvedValueOnce(makeOverview())
      .mockResolvedValueOnce(closedOverview)
      .mockResolvedValue(closedOverview)

    const closeSpy = vi
      .spyOn(payoutService, 'closeInstructorPayout')
      .mockResolvedValue(closedOverview.instructors[0].closing!)
    const paySpy = vi
      .spyOn(payoutService, 'markPayoutClosingPaid')
      .mockResolvedValue({
        ...closedOverview.instructors[0].closing!,
        status: 'PAID',
        paidAt: '2026-12-24T14:00:00Z',
        paidByName: 'Personal MK',
      })
    const csvSpy = vi
      .spyOn(payoutService, 'exportInstructorPayoutCsv')
      .mockResolvedValue({ blob: new Blob(['csv']), filename: 'repasse.csv' })
    const pdfSpy = vi
      .spyOn(payoutService, 'exportInstructorPayoutPdf')
      .mockResolvedValue({ blob: new Blob(['pdf']), filename: 'repasse.pdf' })

    const user = userEvent.setup()
    render(<InstructorPayoutsTab />)

    expect(await screen.findByText('Camila Instrutora')).toBeInTheDocument()
    expect(screen.getByText(/3 concluídas · 1 ignoradas/i)).toBeInTheDocument()

    // Expand eligible sessions
    await user.click(screen.getByRole('button', { name: /sessões/i }))
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()

    // Export CSV & PDF
    await user.click(screen.getByRole('button', { name: /exportar csv de camila instrutora/i }))
    await waitFor(() => expect(csvSpy).toHaveBeenCalled())
    await user.click(screen.getByRole('button', { name: /exportar pdf de camila instrutora/i }))
    await waitFor(() => expect(pdfSpy).toHaveBeenCalled())

    // Close month
    await user.click(screen.getByRole('button', { name: /fechar mês de camila instrutora/i }))
    await waitFor(() => expect(closeSpy).toHaveBeenCalled())
    expect(await screen.findByText(/fechado por personal mk/i)).toBeInTheDocument()

    // Mark paid
    await user.click(screen.getByRole('button', { name: /marcar pago camila instrutora/i }))
    await waitFor(() => expect(paySpy).toHaveBeenCalledWith('close-1'))
  })

  it('permite configurar regra de remuneração por percentual', async () => {
    vi.spyOn(payoutService, 'fetchMonthlyPayouts').mockResolvedValue(makeOverview())
    const ruleSpy = vi
      .spyOn(payoutService, 'updateInstructorPayoutRule')
      .mockResolvedValue({
        id: 'inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
        active: true,
        createdAt: '2026-12-01T10:00:00Z',
        payoutModel: 'PERCENTAGE',
        payoutFixedCents: null,
        payoutPercentage: 40,
      })

    const user = userEvent.setup()
    render(<InstructorPayoutsTab />)

    await screen.findByText('Camila Instrutora')
    await user.click(screen.getByRole('button', { name: /configurar regra de camila instrutora/i }))
    await user.selectOptions(screen.getByLabelText(/modelo/i), 'PERCENTAGE')
    await user.type(screen.getByLabelText(/percentual/i), '40')
    await user.click(screen.getByRole('button', { name: /salvar regra/i }))

    await waitFor(() => {
      expect(ruleSpy).toHaveBeenCalledWith('inst-1', {
        payoutModel: 'PERCENTAGE',
        payoutFixedCents: null,
        payoutPercentage: 40,
      })
    })
  })
})
