import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'
import * as billingService from '../services/billingService'
import type { MonthlyBillingSummary, PaymentItem } from '../services/billingService'
import * as studentService from '../services/studentService'
import { BillingPage } from './BillingPage'

function buildFakeJwt(expOffsetSeconds = 3600): string {
  const payload = btoa(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expOffsetSeconds }),
  )
  return `header.${payload}.sig`
}

function makePayment(overrides: Partial<PaymentItem> = {}): PaymentItem {
  return {
    id: 'pay-1',
    studentId: 'student-1',
    studentFullName: 'Maria Silva',
    studentPhone: '11987654321',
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
    ...overrides,
  }
}

function makeSummary(payments: PaymentItem[]): MonthlyBillingSummary {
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
    canceledCount: payments.filter((p) => p.status === 'CANCELED').length,
    expectedAmountCents: received + pending,
    receivedAmountCents: received,
    pendingAmountCents: pending,
    overdueAmountCents: overdue,
    payments,
  }
}

describe('BillingPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    localStorage.setItem('mk_studio_access_token', buildFakeJwt())
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )
    vi.spyOn(studentService, 'fetchStudents').mockResolvedValue({
      content: [
        {
          id: 'student-1',
          fullName: 'Maria Silva',
          age: 31,
          phone: '11987654321',
          primaryGoal: 'MUSCLE_HYPERTROPHY',
          primaryGoalOther: null,
          weeklyAvailability: 'Manhãs',
          intendedWeeklyFrequency: 4,
          hasHealthAlerts: false,
          healthAlertsCount: 0,
          healthAlerts: [],
          status: 'ACTIVE',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    })
  })

  it('lista cobranças do mês, cria nova cobrança e dá baixa via PIX', async () => {
    const pending = makePayment()
    const created = makePayment({
      id: 'pay-2',
      description: 'Avaliação Física Avulsa',
      amountCents: 15000,
      overdue: false,
    })
    const paidFirst = makePayment({
      status: 'PAID',
      overdue: false,
      paymentMethod: 'PIX',
      paidAt: '2026-12-14T10:00:00Z',
    })

    vi.spyOn(billingService, 'fetchMonthlyBilling')
      .mockResolvedValueOnce(makeSummary([pending]))
      .mockResolvedValueOnce(makeSummary([pending, created]))
      .mockResolvedValueOnce(makeSummary([paidFirst, created]))

    const createSpy = vi
      .spyOn(billingService, 'createPayment')
      .mockResolvedValue(created)
    const paySpy = vi
      .spyOn(billingService, 'markPaymentPaid')
      .mockResolvedValue(paidFirst)

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getAllByText(/R\$\s*350,00/).length).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole('button', { name: /nova cobrança/i }))
    await user.selectOptions(screen.getByLabelText(/^aluno$/i), 'student-1')
    await user.type(screen.getByLabelText(/descrição/i), 'Avaliação Física Avulsa')
    await user.type(screen.getByLabelText(/valor \(r\$\)/i), '150,00')
    await user.click(screen.getByRole('button', { name: /confirmar cobrança/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: 'student-1',
          description: 'Avaliação Física Avulsa',
          amountCents: 15000,
        }),
      )
      expect(screen.getByRole('status')).toHaveTextContent(
        'Cobrança "Avaliação Física Avulsa" criada para Maria Silva.',
      )
      expect(screen.getByText(/—\s*Avaliação Física Avulsa/)).toBeInTheDocument()
    })

    const markPaidButtons = screen.getAllByRole('button', {
      name: /dar baixa na cobrança de maria silva/i,
    })
    await user.click(markPaidButtons[0])

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith('pay-1', { paymentMethod: 'PIX' })
      expect(screen.getByRole('status')).toHaveTextContent(
        /Pagamento de Maria Silva registrado/,
      )
    })
  })

  it('redireciona INSTRUCTOR que tenta acessar /financeiro para /alunos', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )

    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route
            path="/financeiro"
            element={
              <ProtectedRoute requireAdmin>
                <BillingPage />
              </ProtectedRoute>
            }
          />
          <Route path="/alunos" element={<div>Lista de Alunos</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Lista de Alunos')).toBeInTheDocument()
  })
})
