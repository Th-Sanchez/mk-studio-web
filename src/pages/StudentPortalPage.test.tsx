import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_BODY_PERIMETRY } from '../types/anamnesis'
import * as studentPortalAuthService from '../services/studentPortalAuthService'
import * as studentPortalService from '../services/studentPortalService'
import { StudentPortalPage } from './StudentPortalPage'

const mockStudent: studentPortalAuthService.StudentPortalProfile = {
  studentId: 's-1',
  fullName: 'Maria Aluna',
  phone: '11987654321',
  email: 'maria@exemplo.com',
  status: 'ACTIVE',
  planName: 'Personal 3x',
  monthlyFeeCents: 45000,
  billingDueDay: 10,
  role: 'STUDENT',
}

describe('StudentPortalPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    vi.spyOn(studentPortalAuthService, 'getStoredStudentProfile').mockReturnValue(mockStudent)
    vi.spyOn(studentPortalAuthService, 'fetchCurrentStudentSession').mockResolvedValue(mockStudent)

    vi.spyOn(studentPortalService, 'fetchStudentWorkouts').mockResolvedValue({
      plans: [
        {
          id: 'plan-a',
          studentId: 's-1',
          divisionLabel: 'A',
          title: 'Inferiores',
          goalNotes: 'Execução controlada',
          active: true,
          displayOrder: 0,
          createdByName: 'Personal',
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-01T10:00:00Z',
          exercises: [
            {
              id: 'ex-1',
              exerciseOrder: 0,
              name: 'Agachamento',
              muscleGroup: 'Quadríceps',
              setsCount: 4,
              repsTarget: '10',
              targetLoadKg: 40,
              restSeconds: 90,
              notes: null,
              latestLoadKg: 45,
              latestPerformedDate: '2026-12-20',
              previousLoadKg: 40,
              loadDeltaKg: 5,
              logsCount: 2,
            },
          ],
        },
      ],
      recentCompletions: [],
    })

    vi.spyOn(studentPortalService, 'fetchStudentSchedule').mockResolvedValue({
      noticeWindowHours: 12,
      scheduledCount: 2,
      completedCount: 4,
      missedCount: 1,
      attendanceRatePercent: 80,
      upcomingSessions: [
        {
          id: 'sess-1',
          sessionDate: '2026-12-28',
          startTime: '10:00:00',
          endTime: '11:00:00',
          status: 'SCHEDULED',
          instructorName: 'Camila',
          notes: null,
          canRequestChange: true,
          noticeDeadline: '2026-12-27T22:00:00Z',
          activeRequest: null,
        },
        {
          id: 'sess-2',
          sessionDate: '2026-12-24',
          startTime: '11:00:00',
          endTime: '12:00:00',
          status: 'SCHEDULED',
          instructorName: 'Camila',
          notes: null,
          canRequestChange: false,
          noticeDeadline: '2026-12-23T23:00:00Z',
          activeRequest: null,
        },
      ],
      recentSessions: [],
    })

    vi.spyOn(studentPortalService, 'fetchStudentEvolution').mockResolvedValue({
      assessments: [
        {
          id: 'ev-2',
          createdAt: '2026-12-20T12:00:00Z',
          weightKg: 62.5,
          heightCm: 168,
          bmi: 22.1,
          bodyFatPercentage: 21,
          muscleMassKg: 29,
          bloodPressure: '120/80',
          restingHeartRate: 64,
          perimetry: { ...EMPTY_BODY_PERIMETRY, waistCm: 71.0, hipCm: 98.0 },
        },
        {
          id: 'ev-1',
          createdAt: '2026-10-20T12:00:00Z',
          weightKg: 64.5,
          heightCm: 168,
          bmi: 22.9,
          bodyFatPercentage: 23,
          muscleMassKg: 28,
          bloodPressure: '120/80',
          restingHeartRate: 68,
          perimetry: { ...EMPTY_BODY_PERIMETRY, waistCm: 73.0, hipCm: 99.5 },
        },
      ],
    })

    vi.spyOn(studentPortalService, 'fetchStudentBilling').mockResolvedValue({
      planName: 'Personal 3x',
      monthlyFeeCents: 45000,
      billingDueDay: 10,
      pixInfo: {
        pixKey: 'pix@mkstudio.com.br',
        pixKeyType: 'EMAIL',
        recipientName: 'MK STUDIO',
        city: 'PIRACAIA',
        instructions: 'Envie o comprovante se necessário.',
      },
      pendingCount: 1,
      overdueCount: 0,
      paidCount: 1,
      pendingAmountCents: 45000,
      payments: [
        {
          id: 'pay-1',
          description: 'Mensalidade 12/2026',
          referenceMonth: '2026-12',
          amountCents: 45000,
          dueDate: '2026-12-30',
          status: 'PENDING',
          overdue: false,
          paidAt: null,
          paymentMethod: null,
          receiptCode: null,
          pixPayload: '000201BRCODEPIX1234',
        },
        {
          id: 'pay-2',
          description: 'Mensalidade 11/2026',
          referenceMonth: '2026-11',
          amountCents: 45000,
          dueDate: '2026-11-10',
          status: 'PAID',
          overdue: false,
          paidAt: '2026-11-09T14:00:00Z',
          paymentMethod: 'PIX',
          receiptCode: 'MK-REC001',
          pixPayload: null,
        },
      ],
    })
  })

  it('permite concluir treino, solicitar remarcação, ver evolução e acessar Pix/recibo sem cartão', async () => {
    const completeSpy = vi
      .spyOn(studentPortalService, 'completeStudentWorkout')
      .mockResolvedValue({
        id: 'comp-1',
        workoutPlanId: 'plan-a',
        divisionLabel: 'A',
        planTitle: 'Inferiores',
        completedDate: '2026-12-24',
        completedExerciseIds: ['ex-1'],
        completedExercisesCount: 1,
        totalExercisesCount: 1,
        notes: 'Ótimo treino',
        completedAt: '2026-12-24T12:00:00Z',
      })

    const requestSpy = vi
      .spyOn(studentPortalService, 'requestStudentSessionChange')
      .mockResolvedValue({
        id: 'req-1',
        sessionId: 'sess-1',
        requestType: 'RESCHEDULE',
        status: 'PENDING',
        reason: 'Reunião',
        preferredDate: null,
        preferredTime: null,
        createdAt: '2026-12-24T12:00:00Z',
      })

    render(
      <MemoryRouter>
        <StudentPortalPage />
      </MemoryRouter>,
    )

    // Aba Treino
    expect(await screen.findByText('Agachamento')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/agachamento/i))
    fireEvent.change(screen.getByLabelText(/observações do treino/i), {
      target: { value: 'Ótimo treino' },
    })
    fireEvent.click(screen.getByRole('button', { name: /marcar treino como concluído/i }))

    await waitFor(() => {
      expect(completeSpy).toHaveBeenCalledWith('plan-a', ['ex-1'], 'Ótimo treino')
    })
    expect(await screen.findByText(/treino a concluído/i)).toBeInTheDocument()

    // Aba Agenda
    fireEvent.click(screen.getAllByRole('button', { name: 'Agenda' })[0])
    expect(await screen.findByText(/prazo de antecedência encerrado/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /solicitar remarcação/i }))
    fireEvent.change(screen.getByLabelText(/motivo/i), { target: { value: 'Reunião' } })
    fireEvent.click(screen.getByRole('button', { name: /enviar solicitação/i }))

    await waitFor(() => {
      expect(requestSpy).toHaveBeenCalledWith('sess-1', {
        requestType: 'RESCHEDULE',
        reason: 'Reunião',
        preferredDate: null,
        preferredTime: null,
      })
    })
    expect(await screen.findByText(/remarcação solicitada/i)).toBeInTheDocument()

    // Aba Evolução
    fireEvent.click(screen.getAllByRole('button', { name: 'Evolução' })[0])
    expect(await screen.findByRole('img', { name: /gráfico de evolução/i })).toBeInTheDocument()
    expect(screen.getAllByText('71.0 cm').length).toBeGreaterThanOrEqual(1)

    // Aba Pix (sem cartão)
    fireEvent.click(screen.getAllByRole('button', { name: 'Pix' })[0])
    expect(await screen.findByText('pix@mkstudio.com.br')).toBeInTheDocument()
    expect(screen.queryByText(/cartão/i)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /copiar pix copia e cola/i }))
    expect(await screen.findByText(/pix copia e cola copiado/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /ver recibo/i }))
    expect(screen.getByRole('dialog', { name: /recibo de pagamento pix/i })).toBeInTheDocument()
    expect(screen.getByText('MK-REC001')).toBeInTheDocument()
  })
})
