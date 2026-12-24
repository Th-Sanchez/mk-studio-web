import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'
import * as authService from '../services/authService'
import * as billingService from '../services/billingService'
import type { MonthlyBillingSummary, PaymentItem } from '../services/billingService'
import * as studentService from '../services/studentService'
import { BillingPage } from './BillingPage'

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
    await user.type(screen.getByLabelText(/^descrição$/i), 'Avaliação Física Avulsa')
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

  it('redireciona INSTRUCTOR que tenta acessar /financeiro para /painel', async () => {
    const instructor = {
      id: 'inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    }
    localStorage.setItem('mk_studio_admin_user', JSON.stringify(instructor))
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(instructor)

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
          <Route path="/painel" element={<div>Painel Inicial</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
  })

  it('abre formulário pré-selecionado com ?studentId=...&new=1 e mostra nome real no banner', async () => {
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeSummary([makePayment()]))

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro?studentId=student-1&new=1']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: /registrar nova cobrança/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/^aluno$/i)).toHaveValue('student-1')
    expect(screen.getByText(/filtrando cobranças de/i)).toHaveTextContent('Maria Silva')

    await user.click(screen.getByRole('button', { name: /mostrar todos/i }))
    expect(screen.queryByText(/filtrando cobranças de/i)).not.toBeInTheDocument()
  })

  it('filtra cobranças pela busca rápida e exibe links de WhatsApp e aba Financeiro', async () => {
    const pending = makePayment()
    const paid = makePayment({
      id: 'pay-2',
      studentId: 'student-2',
      studentFullName: 'João Mendes',
      studentPhone: '11999998888',
      description: 'Personal Pacote 8x',
      status: 'PAID',
      overdue: false,
      paymentMethod: 'PIX',
    })
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeSummary([pending, paid]))

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Maria Silva' })).toHaveAttribute(
      'href',
      '/alunos/student-1?tab=billing',
    )
    expect(
      screen.getByRole('link', { name: /enviar lembrete via whatsapp para maria silva/i }),
    ).toHaveAttribute('href', expect.stringContaining('wa.me/5511987654321'))
    expect(
      screen.getByRole('link', { name: /enviar recibo via whatsapp para joão mendes/i }),
    ).toHaveAttribute('href', expect.stringContaining('wa.me/5511999998888'))

    await user.type(
      screen.getByRole('searchbox', { name: /buscar cobrança por aluno ou descrição/i }),
      'Pacote 8x',
    )

    expect(screen.getByText('João Mendes')).toBeInTheDocument()
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()
  })

  it('lista alunos ativos sem cobrança neste mês e pré-preenche formulário em 1 clique', async () => {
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
        {
          id: 'student-3',
          fullName: 'Carlos Souza',
          age: 40,
          phone: '11977776666',
          primaryGoal: 'WEIGHT_LOSS',
          primaryGoalOther: null,
          weeklyAvailability: 'Noites',
          intendedWeeklyFrequency: 3,
          hasHealthAlerts: false,
          healthAlertsCount: 0,
          healthAlerts: [],
          status: 'ACTIVE',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
    })
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(makeSummary([makePayment()]))

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: /alunos ativos sem cobrança neste mês/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('Carlos Souza')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /lançar cobrança para carlos souza/i }))

    expect(screen.getByLabelText(/^aluno$/i)).toHaveValue('student-3')
    expect((screen.getByLabelText(/^descrição$/i) as HTMLInputElement).value).toMatch(
      /^Mensalidade /i,
    )
  })

  it('exibe prévia (dryRun) e gera mensalidades do mês em lote', async () => {
    const generatedPayment = makePayment({
      id: 'pay-batch-1',
      studentId: 'student-1',
      studentFullName: 'Maria Silva',
      description: 'Plano 3x — Dezembro/2026',
      amountCents: 38000,
      overdue: false,
    })

    vi.spyOn(billingService, 'fetchMonthlyBilling')
      .mockResolvedValueOnce(makeSummary([]))
      .mockResolvedValueOnce(makeSummary([generatedPayment]))

    const generateSpy = vi
      .spyOn(billingService, 'generateMonthlyBilling')
      .mockResolvedValueOnce({
        referenceMonth: '2026-12',
        dryRun: true,
        eligibleCount: 1,
        generatedCount: 0,
        alreadyBilledCount: 0,
        missingPlanCount: 1,
        totalAmountCents: 38000,
        candidates: [
          {
            studentId: 'student-1',
            studentFullName: 'Maria Silva',
            planName: 'Plano 3x',
            amountCents: 38000,
            dueDate: '2026-12-10',
          },
        ],
        generatedPayments: [],
      })
      .mockResolvedValueOnce({
        referenceMonth: '2026-12',
        dryRun: false,
        eligibleCount: 1,
        generatedCount: 1,
        alreadyBilledCount: 0,
        missingPlanCount: 1,
        totalAmountCents: 38000,
        candidates: [],
        generatedPayments: [generatedPayment],
      })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: /gerar mensalidades do mês/i }))

    const preview = await screen.findByRole('region', {
      name: /prévia da geração de mensalidades/i,
    })
    expect(preview).toHaveTextContent('Maria Silva')
    expect(preview).toHaveTextContent('Plano 3x')
    expect(preview).toHaveTextContent(/380,00/)

    await user.click(screen.getByRole('button', { name: /confirmar geração \(1\)/i }))

    await waitFor(() => {
      expect(generateSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ dryRun: true }),
      )
      expect(generateSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ dryRun: false }),
      )
      expect(screen.getByRole('status')).toHaveTextContent(/1 mensalidade gerada/i)
      expect(screen.getByText(/—\s*Plano 3x — Dezembro\/2026/)).toBeInTheDocument()
    })
  })

  it('configura chave Pix do estúdio, exibe Copiar Pix e abre QR Code Pix', async () => {
    const pendingWithPix = makePayment({
      id: 'pay-pix-pending',
      studentFullName: 'Maria Silva',
      status: 'PENDING',
      paymentMethod: 'PIX',
      pixTxid: 'MKTEST1',
      pixCopyPaste: '000201BRCODEPIX9999',
      pixQrCodeDataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
    })

    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(
      makeSummary([pendingWithPix]),
    )
    vi.spyOn(billingService, 'fetchStudioPixSettings').mockResolvedValue({
      pixKey: 'pix@mkstudio.com.br',
      pixKeyType: 'EMAIL',
      recipientName: 'MK STUDIO',
      city: 'PIRACAIA',
      instructions: 'Envie o comprovante.',
    })
    const savePixSpy = vi
      .spyOn(billingService, 'updateStudioPixSettings')
      .mockResolvedValue({
        pixKey: 'financeiro@mkstudio.com.br',
        pixKeyType: 'EMAIL',
        recipientName: 'MK STUDIO',
        city: 'PIRACAIA',
        instructions: 'Envie o comprovante.',
      })
    const issueSpy = vi
      .spyOn(billingService, 'issuePaymentPix')
      .mockResolvedValue({ ...pendingWithPix, pixCopyPaste: '000201BRCODEPIXNEW' })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/financeiro']}>
        <Routes>
          <Route path="/financeiro" element={<BillingPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: /chave pix/i }))
    const keyInput = await screen.findByLabelText(/^chave pix$/i)
    await user.clear(keyInput)
    await user.type(keyInput, 'financeiro@mkstudio.com.br')
    await user.click(screen.getByRole('button', { name: /salvar chave pix/i }))
    await waitFor(() =>
      expect(savePixSpy).toHaveBeenCalledWith(
        expect.objectContaining({ pixKey: 'financeiro@mkstudio.com.br' }),
      ),
    )

    await user.click(screen.getByRole('button', { name: /qr code pix de maria silva/i }))
    expect(screen.getByRole('dialog', { name: /cobrança pix/i })).toBeInTheDocument()
    expect(screen.getByAltText(/qr code pix de mensalidade/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /atualizar qr code/i }))
    await waitFor(() => expect(issueSpy).toHaveBeenCalledWith('pay-pix-pending'))
  })
})
