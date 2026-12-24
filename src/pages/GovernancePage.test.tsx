import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/ProtectedRoute'
import * as authService from '../services/authService'
import * as governanceService from '../services/governanceService'
import type {
  AuditLogItem,
  RetentionExecutionResult,
  RetentionPreview,
} from '../services/governanceService'
import * as reminderService from '../services/reminderService'
import * as studentService from '../services/studentService'
import type { PagedResponse, StudentListItem } from '../types/anamnesis'
import { GovernancePage } from './GovernancePage'

function makeStudent(overrides: Partial<StudentListItem> = {}): StudentListItem {
  return {
    id: 'student-1',
    fullName: 'Maria Silva',
    age: 31,
    phone: '11987654321',
    primaryGoal: 'MUSCLE_HYPERTROPHY',
    primaryGoalOther: null,
    weeklyAvailability: 'Manhã',
    intendedWeeklyFrequency: 3,
    hasHealthAlerts: false,
    healthAlertsCount: 0,
    healthAlerts: [],
    status: 'ACTIVE',
    createdAt: '2026-10-01T10:00:00Z',
    ...overrides,
  }
}

function makeAuditLog(overrides: Partial<AuditLogItem> = {}): AuditLogItem {
  return {
    id: 'audit-1',
    action: 'STUDENT_VIEWED',
    studentId: 'student-1',
    anamnesisId: 'anamnesis-1',
    actorUserId: 'admin-1',
    actorEmail: 'admin@mkstudio.local',
    actorName: 'Personal MK',
    actorIp: '187.10.20.30',
    details: 'Visualização do dossiê completo',
    createdAt: '2026-12-20T14:30:00Z',
    ...overrides,
  }
}

function makeAuditPage(
  items: AuditLogItem[],
  overrides: Partial<PagedResponse<AuditLogItem>> = {},
): PagedResponse<AuditLogItem> {
  return {
    content: items,
    page: 0,
    size: 20,
    totalElements: items.length,
    totalPages: 1,
    ...overrides,
  }
}

function makePreview(overrides: Partial<RetentionPreview> = {}): RetentionPreview {
  return {
    inactiveDays: 365,
    autoPurgeEnabled: false,
    batchSize: 50,
    cutoffDate: '2025-12-22T00:00:00Z',
    eligibleCount: 1,
    candidates: [
      {
        studentId: 'student-old-1',
        fullName: 'Carlos Antigo',
        inactivatedAt: '2025-06-01T10:00:00Z',
        daysInactive: 569,
      },
    ],
    ...overrides,
  }
}

describe('GovernancePage', () => {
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
        makeStudent({ id: 'student-1', fullName: 'Maria Silva' }),
        makeStudent({ id: 'student-2', fullName: 'João Pedro' }),
      ],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
    })
  })

  it('renderiza trilha de auditoria com rótulos pt-BR, ator, link para aluno e KPIs de retenção', async () => {
    vi.spyOn(governanceService, 'fetchAuditLogs').mockResolvedValue(
      makeAuditPage([
        makeAuditLog(),
        makeAuditLog({
          id: 'audit-2',
          action: 'STUDENT_RETENTION_PURGED',
          studentId: 'student-purged-99',
          actorIp: null,
          details: 'Expurgado pela política LGPD',
          createdAt: '2026-12-19T09:00:00Z',
        }),
      ]),
    )
    vi.spyOn(governanceService, 'fetchRetentionPreview').mockResolvedValue(makePreview())

    render(
      <MemoryRouter initialEntries={['/governanca']}>
        <Routes>
          <Route path="/governanca" element={<GovernancePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Visualização do dossiê completo')).toBeInTheDocument()
    const auditPanel = screen.getByRole('tabpanel', { name: /auditoria lgpd/i })
    expect(within(auditPanel).getByText('STUDENT_VIEWED')).toBeInTheDocument()
    expect(within(auditPanel).getAllByText('Personal MK')).toHaveLength(2)
    expect(within(auditPanel).getByText('IP: 187.10.20.30')).toBeInTheDocument()
    expect(within(auditPanel).getByRole('link', { name: 'Maria Silva' })).toHaveAttribute(
      'href',
      '/alunos/student-1',
    )

    // Registro de expurgo não gera link quebrado para aluno removido
    expect(within(auditPanel).getByText('Titular removido (student-)')).toBeInTheDocument()

    // KPIs da retenção
    expect(screen.getByText('365 dias')).toBeInTheDocument()
    expect(screen.getByText('Expurgo automático desativado')).toBeInTheDocument()
  })

  it('filtra auditoria por aluno e ação e pagina resultados', async () => {
    const fetchLogsSpy = vi
      .spyOn(governanceService, 'fetchAuditLogs')
      .mockImplementation(async (params = {}) => {
        return makeAuditPage([makeAuditLog({ id: `audit-p${params.page ?? 0}` })], {
          page: params.page ?? 0,
          totalElements: 40,
          totalPages: 2,
        })
      })
    vi.spyOn(governanceService, 'fetchRetentionPreview').mockResolvedValue(
      makePreview({ eligibleCount: 0, candidates: [] }),
    )

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/governanca']}>
        <Routes>
          <Route path="/governanca" element={<GovernancePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText(/página 1 de 2/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /próxima/i }))
    await waitFor(() => {
      expect(fetchLogsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, size: 20 }),
      )
    })

    await user.click(screen.getByRole('button', { name: /anterior/i }))
    await waitFor(() => {
      expect(fetchLogsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 0, size: 20 }),
      )
    })

    await user.selectOptions(screen.getByLabelText(/filtrar por aluno/i), 'student-2')
    await waitFor(() => {
      expect(fetchLogsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ studentId: 'student-2', page: 0, size: 20 }),
      )
    })

    await user.selectOptions(screen.getByLabelText(/filtrar por ação/i), 'STUDENT_PDF_EXPORTED')
    await waitFor(() => {
      expect(fetchLogsSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: 'student-2',
          action: 'STUDENT_PDF_EXPORTED',
          page: 0,
          size: 20,
        }),
      )
    })

    await user.click(screen.getByRole('button', { name: /limpar filtros/i }))
    await waitFor(() => {
      expect(fetchLogsSpy).toHaveBeenLastCalledWith({
        studentId: undefined,
        action: undefined,
        page: 0,
        size: 20,
      })
    })
  })

  it('simula dry-run e executa expurgo definitivo com confirmação em duas etapas', async () => {
    const fetchLogsSpy = vi
      .spyOn(governanceService, 'fetchAuditLogs')
      .mockResolvedValue(makeAuditPage([makeAuditLog()]))
    const fetchPreviewSpy = vi
      .spyOn(governanceService, 'fetchRetentionPreview')
      .mockResolvedValueOnce(makePreview())
      .mockResolvedValueOnce(makePreview({ eligibleCount: 0, candidates: [] }))

    const dryRunResult: RetentionExecutionResult = {
      dryRun: true,
      inactiveDays: 365,
      cutoffDate: '2025-12-22T00:00:00Z',
      eligibleCount: 1,
      purgedCount: 0,
      purgedStudentIds: [],
      executedAt: '2026-12-22T12:00:00Z',
    }
    const realPurgeResult: RetentionExecutionResult = {
      dryRun: false,
      inactiveDays: 365,
      cutoffDate: '2025-12-22T00:00:00Z',
      eligibleCount: 1,
      purgedCount: 1,
      purgedStudentIds: ['student-old-1'],
      executedAt: '2026-12-22T12:05:00Z',
    }
    const executeSpy = vi
      .spyOn(governanceService, 'executeDataRetention')
      .mockResolvedValueOnce(dryRunResult)
      .mockResolvedValueOnce(realPurgeResult)

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/governanca']}>
        <Routes>
          <Route path="/governanca" element={<GovernancePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Visualização do dossiê completo')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /retenção de inativos/i }))
    expect(await screen.findByRole('link', { name: 'Carlos Antigo' })).toHaveAttribute(
      'href',
      '/alunos/student-old-1',
    )
    expect(screen.getByText('569 dias inativo')).toBeInTheDocument()

    // Dry-run simulation
    await user.click(screen.getByRole('button', { name: /simular expurgo \(dry-run\)/i }))
    await waitFor(() => {
      expect(executeSpy).toHaveBeenCalledWith(true)
      expect(screen.getByText('Simulação (dry-run)')).toBeInTheDocument()
      expect(screen.getByText(/nenhum dado foi excluído/i)).toBeInTheDocument()
    })

    // Open 2-step confirmation
    await user.click(screen.getByRole('button', { name: /executar expurgo definitivo/i }))
    const confirmButton = screen.getByRole('button', { name: /confirmar expurgo definitivo/i })
    expect(confirmButton).toBeDisabled()

    await user.click(
      screen.getByRole('checkbox', {
        name: /confirmo que desejo excluir permanentemente os dados dos alunos inativos elegíveis conforme a lgpd/i,
      }),
    )
    expect(confirmButton).toBeEnabled()

    await user.click(confirmButton)
    await waitFor(() => {
      expect(executeSpy).toHaveBeenCalledWith(false)
      expect(screen.getByText('Expurgo definitivo executado')).toBeInTheDocument()
      expect(screen.getByText('student-old-1')).toBeInTheDocument()
    })

    // Verifica que prévia e auditoria foram recarregadas após o expurgo
    await waitFor(() => {
      expect(fetchPreviewSpy).toHaveBeenCalledTimes(2)
      expect(fetchLogsSpy).toHaveBeenCalledTimes(2)
    })
  })

  it('redireciona INSTRUCTOR para /painel sem chamar endpoints administrativos', async () => {
    const instructor = {
      id: 'user-inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    }
    localStorage.setItem('mk_studio_admin_user', JSON.stringify(instructor))
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(instructor)

    const fetchLogsSpy = vi.spyOn(governanceService, 'fetchAuditLogs')
    const fetchPreviewSpy = vi.spyOn(governanceService, 'fetchRetentionPreview')

    render(
      <MemoryRouter initialEntries={['/governanca']}>
        <Routes>
          <Route
            path="/governanca"
            element={
              <ProtectedRoute requireAdmin>
                <GovernancePage />
              </ProtectedRoute>
            }
          />
          <Route path="/painel" element={<div>Painel Inicial</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
    expect(fetchLogsSpy).not.toHaveBeenCalled()
    expect(fetchPreviewSpy).not.toHaveBeenCalled()
  })

  it('exibe aba Lembretes & Evasão com fila de risco, histórico e execução de disparos', async () => {
    vi.spyOn(governanceService, 'fetchAuditLogs').mockResolvedValue(makeAuditPage([]))
    vi.spyOn(governanceService, 'fetchRetentionPreview').mockResolvedValue(
      makePreview({ eligibleCount: 0, candidates: [] }),
    )
    vi.spyOn(reminderService, 'fetchChurnRiskStudents').mockResolvedValue([
      {
        studentId: 'student-1',
        fullName: 'Maria Silva',
        phone: '11987654321',
        lastCompletedSessionDate: '2026-12-01',
        daysWithoutAttendance: 23,
        hasUpcomingSession: false,
        communicationsOptIn: true,
      },
    ])
    const dispatchesSpy = vi
      .spyOn(reminderService, 'fetchReminderDispatches')
      .mockResolvedValue({
        content: [
          {
            id: 'disp-1',
            studentId: 'student-1',
            studentFullName: 'Maria Silva',
            reminderType: 'PAYMENT_DUE_D2',
            channel: 'WHATSAPP',
            recipient: '11987654321',
            referenceDate: '2026-12-24',
            referenceEntityId: 'pay-1',
            status: 'SENT',
            messagePreview: 'Lembrete Pix enviado',
            errorMessage: null,
            dispatchedAt: '2026-12-24T08:00:00Z',
          },
          {
            id: 'disp-2',
            studentId: 'student-2',
            studentFullName: 'João Pedro',
            reminderType: 'SESSION_D1',
            channel: 'WHATSAPP',
            recipient: '11900001111',
            referenceDate: '2026-12-24',
            referenceEntityId: 'sess-1',
            status: 'SKIPPED_OPT_OUT',
            messagePreview: null,
            errorMessage: null,
            dispatchedAt: '2026-12-24T08:00:00Z',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 2,
        totalPages: 1,
      })
    const runSpy = vi.spyOn(reminderService, 'runReminders').mockResolvedValue({
      dryRun: false,
      referenceDate: '2026-12-24',
      sentCount: 1,
      skippedOptOutCount: 1,
      skippedDuplicateCount: 0,
      failedCount: 0,
      churnRiskCount: 1,
    })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/governanca']}>
        <Routes>
          <Route path="/governanca" element={<GovernancePage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('tab', { name: /lembretes & evasão/i }))

    expect(await screen.findByText('Fila de risco de evasão (1)')).toBeInTheDocument()
    expect(screen.getByText('23 dias')).toBeInTheDocument()
    expect(screen.getByText('Lembrete Pix enviado')).toBeInTheDocument()
    expect(screen.getAllByText('Pulado (Opt-out LGPD)').length).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole('button', { name: /executar disparos agora/i }))
    await waitFor(() => {
      expect(runSpy).toHaveBeenCalledWith(false)
      expect(screen.getByText(/disparos executados:/i)).toBeInTheDocument()
      expect(dispatchesSpy).toHaveBeenCalledTimes(2)
    })
  })
})
