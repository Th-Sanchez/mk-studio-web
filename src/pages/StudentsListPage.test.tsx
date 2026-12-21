import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as billingService from '../services/billingService'
import type { MonthlyBillingSummary } from '../services/billingService'
import * as studentService from '../services/studentService'
import type { PagedResponse, StudentListItem, StudentSummaryCounts } from '../types/anamnesis'
import { StudentsListPage } from './StudentsListPage'

const SUMMARY: StudentSummaryCounts = {
  total: 2,
  newCount: 1,
  activeCount: 1,
  inactiveCount: 0,
  withHealthAlertsCount: 1,
}

const ITEMS: StudentListItem[] = [
  {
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
    healthAlerts: ['Problema articular: Joelho direito'],
    status: 'NEW',
    createdAt: '2026-12-01T12:00:00Z',
  },
]

const PAGE: PagedResponse<StudentListItem> = {
  content: ITEMS,
  page: 0,
  size: 20,
  totalElements: 1,
  totalPages: 1,
}

const EMPTY_BILLING: MonthlyBillingSummary = {
  referenceMonth: '2026-12',
  totalCount: 0,
  paidCount: 0,
  pendingCount: 0,
  overdueCount: 0,
  canceledCount: 0,
  expectedAmountCents: 0,
  receivedAmountCents: 0,
  pendingAmountCents: 0,
  overdueAmountCents: 0,
  payments: [],
}

describe('StudentsListPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue(EMPTY_BILLING)
  })

  it('expõe busca e filtros de status com aria-pressed acessível', async () => {
    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue(SUMMARY)
    const fetchStudentsSpy = vi.spyOn(studentService, 'fetchStudents').mockResolvedValue(PAGE)

    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <StudentsListPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()

    expect(
      screen.getByRole('searchbox', { name: /buscar aluno por nome ou whatsapp/i }),
    ).toBeInTheDocument()

    const filterGroup = screen.getByRole('group', { name: /filtrar alunos por status/i })
    const allChip = within(filterGroup).getByRole('button', { name: /todos/i })
    const newChip = within(filterGroup).getByRole('button', { name: /novos/i })
    const alertsChip = within(filterGroup).getByRole('button', { name: /alertas de saúde/i })

    expect(allChip).toHaveAttribute('aria-pressed', 'true')
    expect(newChip).toHaveAttribute('aria-pressed', 'false')
    expect(alertsChip).toHaveAttribute('aria-pressed', 'false')

    await user.click(newChip)
    expect(newChip).toHaveAttribute('aria-pressed', 'true')
    expect(allChip).toHaveAttribute('aria-pressed', 'false')

    await user.click(alertsChip)
    expect(alertsChip).toHaveAttribute('aria-pressed', 'true')

    await waitFor(() => {
      expect(fetchStudentsSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          status: 'NEW',
          onlyHealthAlerts: true,
        }),
      )
    })
  })

  it('exibe botão de instalação PWA ao receber beforeinstallprompt e aciona prompt()', async () => {
    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue(SUMMARY)
    vi.spyOn(studentService, 'fetchStudents').mockResolvedValue(PAGE)

    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <StudentsListPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /instalar aplicativo/i })).not.toBeInTheDocument()

    const promptSpy = vi.fn().mockResolvedValue(undefined)
    const beforeInstallEvent = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
    }
    beforeInstallEvent.prompt = promptSpy
    beforeInstallEvent.userChoice = Promise.resolve({ outcome: 'accepted' })

    act(() => {
      window.dispatchEvent(beforeInstallEvent)
    })

    expect(beforeInstallEvent.defaultPrevented).toBe(true)
    const installButton = screen.getByRole('button', { name: /instalar aplicativo/i })
    await user.click(installButton)

    await waitFor(() => {
      expect(promptSpy).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('button', { name: /instalar aplicativo/i })).not.toBeInTheDocument()
    })
  })

  it('inicializa a busca com ?search= vindo do Dashboard', async () => {
    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue(SUMMARY)
    const fetchStudentsSpy = vi.spyOn(studentService, 'fetchStudents').mockResolvedValue(PAGE)

    render(
      <MemoryRouter initialEntries={['/alunos?search=Maria']}>
        <StudentsListPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', { name: /buscar aluno por nome ou whatsapp/i }),
    ).toHaveValue('Maria')
    expect(fetchStudentsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'Maria' }),
    )
  })

  it('exibe indicador financeiro mensal e atalhos rápidos para ADMIN', async () => {
    const secondStudent: StudentListItem = {
      ...ITEMS[0],
      id: 'student-2',
      fullName: 'João Mendes',
      status: 'ACTIVE',
      hasHealthAlerts: false,
      healthAlertsCount: 0,
      healthAlerts: [],
    }
    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue(SUMMARY)
    vi.spyOn(studentService, 'fetchStudents').mockResolvedValue({
      ...PAGE,
      content: [ITEMS[0], secondStudent],
      totalElements: 2,
    })
    vi.spyOn(billingService, 'fetchMonthlyBilling').mockResolvedValue({
      ...EMPTY_BILLING,
      payments: [
        {
          id: 'pay-1',
          studentId: 'student-1',
          studentFullName: 'Maria Silva',
          studentPhone: '11987654321',
          description: 'Mensalidade Dezembro',
          referenceMonth: '2026-12',
          amountCents: 35000,
          dueDate: '2026-12-05',
          status: 'PENDING',
          overdue: true,
          paymentMethod: null,
          paidAt: null,
          notes: null,
          createdByName: 'Personal MK',
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'pay-2',
          studentId: 'student-2',
          studentFullName: 'João Mendes',
          studentPhone: '11988887777',
          description: 'Mensalidade Dezembro',
          referenceMonth: '2026-12',
          amountCents: 35000,
          dueDate: '2026-12-10',
          status: 'PAID',
          overdue: false,
          paymentMethod: 'PIX',
          paidAt: '2026-12-08T10:00:00Z',
          notes: null,
          createdByName: 'Personal MK',
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-08T10:00:00Z',
        },
      ],
    })

    render(
      <MemoryRouter>
        <StudentsListPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Mensalidade em atraso')).toBeInTheDocument()
    expect(screen.getByText('Em dia')).toBeInTheDocument()

    const mariaCard = screen.getByRole('link', { name: 'Maria Silva' }).closest('article')!
    expect(within(mariaCard).getByRole('link', { name: /agendar/i })).toHaveAttribute(
      'href',
      '/agenda?studentId=student-1&new=1',
    )
    expect(within(mariaCard).getByRole('link', { name: /^financeiro$/i })).toHaveAttribute(
      'href',
      '/alunos/student-1?tab=billing',
    )
    expect(within(mariaCard).getByRole('link', { name: /ver ficha/i })).toHaveAttribute(
      'href',
      '/alunos/student-1',
    )
  })

  it('oculta indicador e chamadas financeiras para INSTRUCTOR', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )
    vi.spyOn(studentService, 'fetchStudentsSummary').mockResolvedValue(SUMMARY)
    vi.spyOn(studentService, 'fetchStudents').mockResolvedValue(PAGE)
    const billingSpy = vi.spyOn(billingService, 'fetchMonthlyBilling')

    render(
      <MemoryRouter>
        <StudentsListPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(billingSpy).not.toHaveBeenCalled()
    const mariaCard = screen.getByRole('link', { name: 'Maria Silva' }).closest('article')!
    expect(within(mariaCard).queryByRole('link', { name: /^financeiro$/i })).not.toBeInTheDocument()
    expect(within(mariaCard).getByRole('link', { name: /^agenda$/i })).toHaveAttribute(
      'href',
      '/agenda?studentId=student-1',
    )
  })
})
