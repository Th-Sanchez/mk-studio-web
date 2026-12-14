import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as scheduleService from '../services/scheduleService'
import type { TrainingSessionItem } from '../services/scheduleService'
import * as studentService from '../services/studentService'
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

  it('lista sessões, agenda nova sessão como ADMIN e registra presença', async () => {
    const initial = makeSession()
    const created = makeSession({
      id: 'session-2',
      startTime: '10:00:00',
      endTime: '11:00:00',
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

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByText(/08:00 – 09:00/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /nova sessão/i }))
    await user.selectOptions(screen.getByLabelText(/^aluno$/i), 'student-1')
    await user.type(screen.getByLabelText(/observações/i), 'Foco em costas')
    await user.click(screen.getByRole('button', { name: /confirmar agendamento/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: 'student-1',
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

  it('oculta criação e exclusão de sessões para INSTRUCTOR mas permite marcar presença', async () => {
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

    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route path="/agenda" element={<SchedulePage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /nova sessão/i })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /excluir sessão de maria silva/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /marcar presença de maria silva/i }),
    ).toBeInTheDocument()
  })
})
