import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as creditsService from '../services/creditsService'
import * as scheduleService from '../services/scheduleService'
import type { TrainingSessionItem } from '../services/scheduleService'
import * as settingsService from '../services/settingsService'
import * as studentService from '../services/studentService'
import * as userService from '../services/userService'
import { SchedulePage } from './SchedulePage'

function buildTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function makeSession(overrides: Partial<TrainingSessionItem> = {}): TrainingSessionItem {
  return {
    id: 'session-1',
    studentId: 'student-1',
    studentFullName: 'Maria Silva',
    studentPhone: '11987654321',
    instructorId: 'user-1',
    instructorName: 'Personal MK',
    sessionDate: buildTodayIso(),
    startTime: '08:00:00',
    endTime: '09:00:00',
    status: 'SCHEDULED',
    notes: 'Treino A',
    checkedInAt: null,
    createdByName: 'Personal MK',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  }
}

describe('SchedulePage', () => {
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
          hasHealthAlerts: true,
          healthAlertsCount: 1,
          healthAlerts: ['Hérnia de disco lombar'],
          status: 'ACTIVE',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    })
    vi.spyOn(creditsService, 'fetchStudentCredits').mockResolvedValue({
      studentId: 'student-1',
      packageCreditsRemaining: 6,
      makeupCreditsRemaining: 1,
      totalAvailableCredits: 7,
      activePackagesCount: 1,
      cancellationNoticeHours: 12,
      packages: [
        {
          id: 'pkg-1',
          studentId: 'student-1',
          name: 'Pacote 10 aulas',
          totalCredits: 10,
          remainingCredits: 6,
          usedCredits: 4,
          priceCents: 120000,
          expiresAt: null,
          status: 'ACTIVE',
          notes: null,
          createdByName: 'Personal MK',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      transactions: [],
    })
    vi.spyOn(settingsService, 'fetchStudioSettings').mockResolvedValue({
      studioName: 'MK Studio Personal Training',
      openingTime: '06:00:00',
      closingTime: '21:00:00',
      defaultSessionDurationMinutes: 60,
      operatingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
      cancellationNoticeHours: 12,
      reassessmentDueDays: 60,
      timezone: 'America/Sao_Paulo',
      updatedAt: '2026-12-24T13:00:00Z',
    })
    vi.spyOn(userService, 'listTeamUsers').mockResolvedValue([
      {
        id: 'user-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
        active: true,
        createdAt: '2026-11-01T10:00:00Z',
      },
      {
        id: 'user-2',
        name: 'Camila Souza',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
        active: true,
        createdAt: '2026-11-02T10:00:00Z',
      },
    ])
  })

  it('lista sessões com alerta clínico, agenda nova sessão como ADMIN e registra presença', async () => {
    const todayIso = buildTodayIso()
    const initial = makeSession()
    const created = makeSession({
      id: 'session-2',
      startTime: '10:00:00',
      endTime: '11:00:00',
      instructorId: 'user-2',
      instructorName: 'Camila Souza',
      notes: 'Foco em costas',
    })

    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([initial])
    const createSpy = vi
      .spyOn(scheduleService, 'createTrainingSession')
      .mockResolvedValue(created)
    const attendanceSpy = vi
      .spyOn(scheduleService, 'updateSessionAttendance')
      .mockResolvedValue({
        ...initial,
        status: 'COMPLETED',
        checkedInAt: '2026-12-14T11:00:00Z',
      })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Hérnia de disco lombar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^lista$/i }))

    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByText(/08:00 – 09:00/)).toBeInTheDocument()
    expect(screen.getByText('Hérnia de disco lombar')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /registrar nota de maria silva/i })).toHaveAttribute(
      'href',
      `/alunos/student-1?tab=training&newNote=1&sessionDate=${todayIso}`,
    )

    await user.click(screen.getByRole('button', { name: /nova sessão/i }))
    await user.selectOptions(screen.getByLabelText(/^aluno$/i), 'student-1')
    await user.selectOptions(screen.getByLabelText(/instrutor \(opcional\)/i), 'user-2')
    await user.type(screen.getByLabelText(/observações/i), 'Foco em costas')
    await user.click(screen.getByRole('button', { name: /confirmar agendamento/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: 'student-1',
          instructorId: 'user-2',
          notes: 'Foco em costas',
        }),
      )
      expect(screen.getByText('Foco em costas')).toBeInTheDocument()
    })

    const presentButtons = screen.getAllByRole('button', {
      name: /marcar presença de maria silva/i,
    })
    await user.click(presentButtons[0])

    await waitFor(() => {
      expect(attendanceSpy).toHaveBeenCalledWith('session-1', { status: 'COMPLETED' })
      expect(screen.getByText('100%')).toBeInTheDocument()
    })
  })

  it('oculta criação, edição e exclusão para INSTRUCTOR mas permite marcar presença e ver alertas', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([makeSession()])
    const teamSpy = vi.spyOn(userService, 'listTeamUsers')

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Hérnia de disco lombar')).toBeInTheDocument()
    expect(teamSpy).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /nova sessão/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar horário/i })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /excluir sessão de maria silva/i }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /marcar presença/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^lista$/i }))
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /editar sessão de maria silva/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /marcar presença de maria silva/i }),
    ).toBeInTheDocument()
  })

  it('permite editar horário, instrutor e observações de uma sessão existente', async () => {
    const initial = makeSession()
    const updated = makeSession({
      startTime: '09:30:00',
      endTime: '10:30:00',
      instructorId: 'user-2',
      instructorName: 'Camila Souza',
      notes: 'Ajustado para manhã',
    })

    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([initial])
    const updateSpy = vi
      .spyOn(scheduleService, 'updateTrainingSession')
      .mockResolvedValue(updated)

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    const inspector = await screen.findByRole('complementary', {
      name: /detalhes da sessão selecionada/i,
    })
    await user.click(within(inspector).getByRole('button', { name: /editar horário/i }))

    expect(screen.getByRole('heading', { name: /editar sessão/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/^aluno$/i)).toBeDisabled()

    await user.selectOptions(screen.getByLabelText(/instrutor \(opcional\)/i), 'user-2')
    const startInput = screen.getByLabelText(/^início$/i)
    await user.clear(startInput)
    await user.type(startInput, '09:30')
    const endInput = screen.getByLabelText(/^término$/i)
    await user.clear(endInput)
    await user.type(endInput, '10:30')
    const notesInput = screen.getByLabelText(/observações/i)
    await user.clear(notesInput)
    await user.type(notesInput, 'Ajustado para manhã')

    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('session-1', {
        instructorId: 'user-2',
        sessionDate: buildTodayIso(),
        startTime: '09:30',
        endTime: '10:30',
        notes: 'Ajustado para manhã',
      })
      expect(within(inspector).getByText(/09:30 – 10:30/)).toBeInTheDocument()
      expect(within(inspector).getByText('Camila Souza')).toBeInTheDocument()
      expect(within(inspector).getByText('Ajustado para manhã')).toBeInTheDocument()
    })
  })

  it('exibe grade semanal por padrão no desktop com painel inspetor, alerta clínico e link de nota', async () => {
    const todayIso = buildTodayIso()
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([
      makeSession({
        id: 'session-1',
        studentFullName: 'Maria Silva',
        instructorId: 'user-2',
        instructorName: 'Camila Souza',
      }),
    ])

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    const inspector = await screen.findByRole('complementary', {
      name: /detalhes da sessão selecionada/i,
    })
    expect(screen.getByRole('button', { name: /^semana$/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(inspector).getByText('Maria Silva')).toBeInTheDocument()
    expect(within(inspector).getByText('Camila Souza')).toBeInTheDocument()
    expect(within(inspector).getByText('Hérnia de disco lombar')).toBeInTheDocument()
    expect(
      within(inspector).getByRole('link', { name: /registrar nota de treino/i }),
    ).toHaveAttribute(
      'href',
      `/alunos/student-1?tab=training&newNote=1&sessionDate=${todayIso}`,
    )
    expect(screen.getByText('CS')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^lista$/i }))
    expect(
      screen.queryByRole('complementary', { name: /detalhes da sessão selecionada/i }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^semana$/i }))
    expect(
      screen.getByRole('complementary', { name: /detalhes da sessão selecionada/i }),
    ).toBeInTheDocument()
  })

  it('filtra sessões por ?instructorId= e permite mostrar todos', async () => {
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([
      makeSession({
        id: 'session-1',
        studentFullName: 'Maria Silva',
        instructorId: 'user-1',
        instructorName: 'Personal MK',
      }),
      makeSession({
        id: 'session-2',
        studentFullName: 'João Mendes',
        instructorId: 'user-2',
        instructorName: 'Camila Souza',
        startTime: '11:00:00',
        endTime: '12:00:00',
      }),
    ])

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda?instructorId=user-2']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    const inspector = await screen.findByRole('complementary', {
      name: /detalhes da sessão selecionada/i,
    })
    expect(within(inspector).getByText('João Mendes')).toBeInTheDocument()
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()
    expect(screen.getByText(/filtrando agenda/i)).toHaveTextContent('Camila Souza')

    await user.click(screen.getByRole('button', { name: /mostrar todos/i }))

    await waitFor(() => {
      expect(screen.getAllByText('Maria Silva').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('João Mendes').length).toBeGreaterThanOrEqual(1)
    })
  })

  it('cria série recorrente semanal sugerindo a frequência da anamnese', async () => {
    const todayIso = buildTodayIso()
    const createdSeriesItem = makeSession({
      id: 'session-rec-1',
      recurrenceGroupId: 'group-1',
      instructorId: 'user-2',
      instructorName: 'Camila Souza',
      notes: 'Série 4 semanas',
    })
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([])
    const recurringSpy = vi
      .spyOn(scheduleService, 'createRecurringTrainingSessions')
      .mockResolvedValue({
        recurrenceGroupId: 'group-1',
        createdCount: 16,
        skippedCount: 1,
        skippedDates: ['2026-12-25'],
        sessions: [createdSeriesItem],
      })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: /nova sessão/i }))
    await user.selectOptions(screen.getByLabelText(/^aluno$/i), 'student-1')
    await user.click(screen.getByLabelText(/repetir semanalmente/i))

    expect(screen.getByText(/sugestão da anamnese/i)).toHaveTextContent('4x/semana')
    const daysGroup = screen.getByRole('group', { name: /dias da semana/i })
    expect(within(daysGroup).getByRole('button', { name: /segunda-feira/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(daysGroup).getByRole('button', { name: /quarta-feira/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await user.click(within(daysGroup).getByRole('button', { name: /quarta-feira/i }))
    await user.selectOptions(screen.getByLabelText(/semanas/i), '8')
    await user.type(screen.getByLabelText(/observações/i), 'Série 4 semanas')
    await user.click(screen.getByRole('button', { name: /agendar série/i }))

    await waitFor(() => {
      expect(recurringSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: 'student-1',
          startDate: todayIso,
          weeks: 8,
          skipConflicts: true,
          notes: 'Série 4 semanas',
          daysOfWeek: expect.arrayContaining(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']),
        }),
      )
      expect(screen.getByRole('status')).toHaveTextContent(
        '16 sessões recorrentes agendadas (1 conflito pulado).',
      )
      expect(screen.getAllByText('Recorrente').length).toBeGreaterThanOrEqual(1)
    })
  })

  it('permite excluir apenas a ocorrência atual ou toda a série futura', async () => {
    const recurring = makeSession({
      id: 'session-rec-1',
      recurrenceGroupId: 'group-1',
    })
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([recurring])
    const deleteSpy = vi
      .spyOn(scheduleService, 'deleteTrainingSession')
      .mockResolvedValue(undefined)

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    const inspector = await screen.findByRole('complementary', {
      name: /detalhes da sessão selecionada/i,
    })
    expect(within(inspector).getByText('Recorrente')).toBeInTheDocument()
    await user.click(
      within(inspector).getByRole('button', { name: /excluir sessão de maria silva/i }),
    )
    await user.click(within(inspector).getByRole('button', { name: /esta e futuras/i }))

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('session-rec-1', 'FUTURE')
      expect(
        screen.getByText(/nenhuma sessão encontrada para este período/i),
      ).toBeInTheDocument()
    })
  })

  it('exibe saldo de créditos de aula ao selecionar aluno no formulário de agendamento', async () => {
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([])
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: /nova sessão/i }))
    await user.selectOptions(screen.getByLabelText(/^aluno$/i), 'student-1')

    expect(await screen.findByText('Saldo de créditos: 7')).toBeInTheDocument()
    expect(screen.getByText(/6 pacote · 1 reposição · janela 12h/i)).toBeInTheDocument()
  })
})
