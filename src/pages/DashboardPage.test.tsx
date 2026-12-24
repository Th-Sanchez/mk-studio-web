import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as billingService from '../services/billingService'
import type { MonthlyBillingSummary, PaymentItem } from '../services/billingService'
import * as reminderService from '../services/reminderService'
import * as scheduleService from '../services/scheduleService'
import type { TrainingSessionItem } from '../services/scheduleService'
import * as studentService from '../services/studentService'
import type { StudentDetail, StudentListItem } from '../types/anamnesis'
import { DashboardPage } from './DashboardPage'

function buildTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function StudentsSearchProbe() {
  const location = useLocation()
  return <div>Alunos query: {location.search}</div>
}

const ACTIVE_WITH_ALERT: StudentListItem = {
  id: 'student-1',
  fullName: 'Maria Silva',
  age: 31,
  phone: '11987654321',
  primaryGoal: 'MUSCLE_HYPERTROPHY',
  primaryGoalOther: null,
  weeklyAvailability: 'Manhãs',
  intendedWeeklyFrequency: 4,
  hasHealthAlerts: true,
  healthAlertsCount: 1,
  healthAlerts: ['Joelho direito'],
  status: 'ACTIVE',
  createdAt: '2026-12-01T10:00:00Z',
}

const ACTIVE_NO_SESSION: StudentListItem = {
  id: 'student-2',
  fullName: 'Pedro Lima',
  age: 29,
  phone: '11977776666',
  primaryGoal: 'WEIGHT_LOSS',
  primaryGoalOther: null,
  weeklyAvailability: 'Noites',
  intendedWeeklyFrequency: 3,
  hasHealthAlerts: false,
  healthAlertsCount: 0,
  healthAlerts: [],
  status: 'ACTIVE',
  createdAt: '2026-12-02T10:00:00Z',
}

const NEW_STUDENT: StudentListItem = {
  id: 'student-3',
  fullName: 'Lucas Ferreira',
  age: 26,
  phone: '11966665555',
  primaryGoal: 'MUSCLE_HYPERTROPHY',
  primaryGoalOther: null,
  weeklyAvailability: 'Manhãs',
  intendedWeeklyFrequency: 4,
  hasHealthAlerts: false,
  healthAlertsCount: 0,
  healthAlerts: [],
  status: 'NEW',
  createdAt: '2026-12-20T10:00:00Z',
}

function makeSession(overrides: Partial<TrainingSessionItem> = {}): TrainingSessionItem {
  return {
    id: 'session-1',
    studentId: 'student-1',
    studentFullName: 'Maria Silva',
    studentPhone: '11987654321',
    instructorId: 'inst-1',
    instructorName: 'Camila Souza',
    sessionDate: buildTodayIso(),
    startTime: '08:30:00',
    endTime: '09:30:00',
    status: 'SCHEDULED',
    notes: null,
    checkedInAt: null,
    createdByName: 'Personal MK',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    ...overrides,
  }
}

const OVERDUE_PAYMENT: PaymentItem = {
  id: 'pay-1',
  studentId: 'student-2',
  studentFullName: 'Pedro Lima',
  studentPhone: '11977776666',
  description: 'Mensalidade Dezembro',
  referenceMonth: '2026-12',
  amountCents: 35000,
  dueDate: '2026-12-10',
  status: 'PENDING',
  overdue: true,
  paymentMethod: null,
  paidAt: null,
  notes: null,
  createdByName: 'Personal MK',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
}

function makeBilling(payments: PaymentItem[]): MonthlyBillingSummary {
  const received = payments
    .filter((p) => p.status === 'PAID')
    .reduce((acc, p) => acc + p.amountCents, 0)
  const pending = payments
    .filter((p) => p.status === 'PENDING')
    .reduce((acc, p) => acc + p.amountCents, 0)
  const overdue = payments
    .filter((p) => p.overdue)
    .reduce((acc, p) => acc + p.amountCents, 0)

  return {
    referenceMonth: '2026-12',
    totalCount: payments.length,
    paidCount: payments.filter((p) => p.status === 'PAID').length,
    pendingCount: payments.filter((p) => p.status === 'PENDING').length,
    overdueCount: payments.filter((p) => p.overdue).length,
    canceledCount: 0,
    expectedAmountCents: received + pending,
    receivedAmountCents: received,
    pendingAmountCents: pending,
    overdueAmountCents: overdue,
    payments,
  }
}

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/painel']}>
      <Routes>
        <Route path="/painel" element={<DashboardPage />} />
        <Route path="/alunos" element={<StudentsSearchProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )

    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue({
      total: 3,
      newCount: 1,
      activeCount: 2,
      inactiveCount: 0,
      withHealthAlertsCount: 1,
    })
    vi.spyOn(studentService, 'fetchReassessmentsDue').mockResolvedValue([])
    vi.spyOn(reminderService, 'fetchChurnRiskStudents').mockResolvedValue([])

    vi.spyOn(studentService, 'fetchStudents').mockImplementation(async (params) => {
      if (params?.status === 'NEW') {
        return { content: [NEW_STUDENT], page: 0, size: 5, totalElements: 1, totalPages: 1 }
      }
      return {
        content: [ACTIVE_WITH_ALERT, ACTIVE_NO_SESSION],
        page: 0,
        size: 50,
        totalElements: 2,
        totalPages: 1,
      }
    })
  })

  it('exibe cards do Bento Grid para ADMIN e executa ações inline de presença, ativação e baixa', async () => {
    const session = makeSession()
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([session])
    const attendanceSpy = vi
      .spyOn(scheduleService, 'updateSessionAttendance')
      .mockResolvedValue({ ...session, status: 'COMPLETED', checkedInAt: '2026-12-21T11:30:00Z' })
    const activateSpy = vi
      .spyOn(studentService, 'updateStudentStatus')
      .mockResolvedValue({ id: NEW_STUDENT.id, status: 'ACTIVE' } as StudentDetail)
    const billingSpy = vi
      .spyOn(billingService, 'fetchMonthlyBilling')
      .mockResolvedValueOnce(makeBilling([OVERDUE_PAYMENT]))
      .mockResolvedValueOnce(
        makeBilling([{ ...OVERDUE_PAYMENT, status: 'PAID', overdue: false, paymentMethod: 'PIX' }]),
      )
    const paySpy = vi
      .spyOn(billingService, 'markPaymentPaid')
      .mockResolvedValue({ ...OVERDUE_PAYMENT, status: 'PAID', overdue: false, paymentMethod: 'PIX' })

    const user = userEvent.setup()
    renderDashboard()

    expect(await screen.findByText('Hoje no estúdio.')).toBeInTheDocument()
    expect(screen.getByText('1 treino confirmado.')).toBeInTheDocument()
    expect(screen.getByText(/Alerta: Joelho direito/)).toBeInTheDocument()
    expect(screen.getByText('Novas anamneses (1)')).toBeInTheDocument()
    expect(screen.getByText('Mensalidades em atraso (1)')).toBeInTheDocument()
    expect(screen.getByText('Ativos sem treino na semana (1)')).toBeInTheDocument()

    // Links cruzados para Agenda e Treinos & Notas
    expect(
      screen.getByRole('link', { name: /registrar nota de treino para maria silva/i }),
    ).toHaveAttribute(
      'href',
      `/alunos/student-1?tab=training&newNote=1&sessionDate=${buildTodayIso()}`,
    )
    expect(
      screen.getByRole('link', { name: /pedro lima\s*\+ agendar/i }),
    ).toHaveAttribute('href', '/agenda?studentId=student-2&new=1')

    // Check-in inline pelo card "Próximo treino"
    await user.click(screen.getByRole('button', { name: /^marcar presença$/i }))
    await waitFor(() => {
      expect(attendanceSpy).toHaveBeenCalledWith('session-1', { status: 'COMPLETED' })
      expect(screen.getByText('Concluída')).toBeInTheDocument()
    })

    // Ativação rápida de aluno NEW
    await user.click(screen.getByRole('button', { name: /ativar lucas ferreira/i }))
    await waitFor(() => {
      expect(activateSpy).toHaveBeenCalledWith('student-3', 'ACTIVE')
      expect(screen.queryByText('Novas anamneses (1)')).not.toBeInTheDocument()
    })

    // Baixa rápida PIX
    await user.click(screen.getByRole('button', { name: /dar baixa na cobrança de pedro lima/i }))
    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith('pay-1', { paymentMethod: 'PIX' })
      expect(billingSpy).toHaveBeenCalledTimes(2)
      expect(screen.getByText('Em dia no mês')).toBeInTheDocument()
    })
  })

  it('oculta blocos financeiros e ações administrativas para INSTRUCTOR sem chamar API de billing', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'inst-1',
        name: 'Camila Souza',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )

    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([makeSession()])
    const billingSpy = vi.spyOn(billingService, 'fetchMonthlyBilling')

    renderDashboard()

    expect(await screen.findByText('Hoje no estúdio.')).toBeInTheDocument()
    expect(billingSpy).not.toHaveBeenCalled()
    expect(screen.queryByText(/receita ·/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/mensalidades em atraso/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/ativos sem treino na semana/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ativar lucas ferreira/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /nova sessão/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /marcar presença de maria silva/i })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /registrar nota de treino para maria silva/i }),
    ).toBeInTheDocument()
  })

  it('redireciona busca rápida do cabeçalho para /alunos com query string', async () => {
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([])
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeBilling([]))

    const user = userEvent.setup()
    renderDashboard()

    await screen.findByText('Agenda livre hoje.')

    const banner = screen.getByRole('banner')
    const searchInput = within(banner).getByRole('searchbox', { name: /buscar aluno/i })
    await user.type(searchInput, 'Maria{Enter}')

    expect(await screen.findByText('Alunos query: ?search=Maria')).toBeInTheDocument()
  })

  it('exibe card de reavaliações físicas pendentes com filtro 60+/90+ dias e link direto', async () => {
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([])
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeBilling([]))
    vi.spyOn(studentService, 'fetchReassessmentsDue').mockResolvedValue([
      {
        studentId: 'student-90',
        fullName: 'Carlos Vencido 90',
        phone: '11911112222',
        lastAssessmentAt: '2026-09-10T10:00:00Z',
        daysSinceLastAssessment: 104,
        thresholdDays: 60,
        overdue90Days: true,
      },
      {
        studentId: 'student-70',
        fullName: 'Ana Vencida 70',
        phone: '11933334444',
        lastAssessmentAt: '2026-10-14T10:00:00Z',
        daysSinceLastAssessment: 70,
        thresholdDays: 60,
        overdue90Days: false,
      },
    ])

    const user = userEvent.setup()
    renderDashboard()

    expect(await screen.findByText('Reavaliações físicas pendentes')).toBeInTheDocument()
    expect(screen.getByText('Carlos Vencido 90')).toBeInTheDocument()
    expect(screen.getByText('Ana Vencida 70')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Reavaliar' })[0]).toHaveAttribute(
      'href',
      '/alunos/student-90?tab=assessment&newReassessment=1',
    )

    await user.click(screen.getByRole('button', { name: /90\+ dias \(1\)/i }))
    expect(screen.getByText('Carlos Vencido 90')).toBeInTheDocument()
    expect(screen.queryByText('Ana Vencida 70')).not.toBeInTheDocument()
  })

  it('exibe card de risco de evasão com filtro 14+/30+ dias e link WhatsApp', async () => {
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([])
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeBilling([]))
    vi.spyOn(reminderService, 'fetchChurnRiskStudents').mockResolvedValue([
      {
        studentId: 'student-35',
        fullName: 'Rafael Ausente',
        phone: '11944445555',
        lastCompletedSessionDate: '2026-11-19',
        daysWithoutAttendance: 35,
        hasUpcomingSession: false,
        communicationsOptIn: true,
      },
      {
        studentId: 'student-18',
        fullName: 'Bruna Ausente',
        phone: '11955556666',
        lastCompletedSessionDate: '2026-12-06',
        daysWithoutAttendance: 18,
        hasUpcomingSession: false,
        communicationsOptIn: true,
      },
    ])

    const user = userEvent.setup()
    renderDashboard()

    expect(await screen.findByText('Risco de evasão')).toBeInTheDocument()
    expect(screen.getByText('Rafael Ausente')).toBeInTheDocument()
    expect(screen.getByText('Bruna Ausente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '30+ dias' }))
    expect(screen.getByText('Rafael Ausente')).toBeInTheDocument()
    expect(screen.queryByText('Bruna Ausente')).not.toBeInTheDocument()
  })
})
