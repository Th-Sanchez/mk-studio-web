import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authService from '../services/authService'
import * as payoutService from '../services/payoutService'
import * as scheduleService from '../services/scheduleService'
import type { TrainingSessionItem } from '../services/scheduleService'
import * as userService from '../services/userService'
import type { TeamUser } from '../services/userService'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { TeamManagementPage } from './TeamManagementPage'

function makeUsers(): TeamUser[] {
  return [
    {
      id: 'user-admin-1',
      name: 'Personal MK',
      email: 'admin@mkstudio.local',
      role: 'ADMIN',
      active: true,
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'user-inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
      active: true,
      createdAt: '2026-12-10T10:00:00Z',
    },
  ]
}

function makeSession(overrides: Partial<TrainingSessionItem> = {}): TrainingSessionItem {
  return {
    id: 'session-1',
    studentId: 'student-1',
    studentFullName: 'Maria Silva',
    studentPhone: '11987654321',
    instructorId: 'user-inst-1',
    instructorName: 'Camila Instrutora',
    sessionDate: '2026-12-21',
    startTime: '08:00:00',
    endTime: '09:00:00',
    status: 'SCHEDULED',
    notes: null,
    checkedInAt: null,
    createdByName: 'Personal MK',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  }
}

describe('TeamManagementPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    authService.resetSessionStateForTests()
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'user-admin-1',
        name: 'Personal MK',
        email: 'admin@mkstudio.local',
        role: 'ADMIN',
      }),
    )
    vi.spyOn(scheduleService, 'listTrainingSessions').mockResolvedValue([
      makeSession({ id: 's-1', instructorId: 'user-inst-1', status: 'SCHEDULED' }),
      makeSession({ id: 's-2', instructorId: 'user-inst-1', status: 'COMPLETED' }),
      makeSession({ id: 's-3', instructorId: 'user-inst-1', status: 'CANCELED' }),
    ])
  })

  it('lista membros, cadastra novo instrutor e altera status de um usuario', async () => {
    const initialUsers = makeUsers()
    vi.spyOn(userService, 'listTeamUsers').mockResolvedValue(initialUsers)
    const createSpy = vi.spyOn(userService, 'createTeamUser').mockResolvedValue({
      id: 'user-inst-2',
      name: 'Lucas Treinador',
      email: 'lucas@mkstudio.local',
      role: 'INSTRUCTOR',
      active: true,
      createdAt: '2026-12-13T10:00:00Z',
    })
    const updateSpy = vi.spyOn(userService, 'updateTeamUser').mockResolvedValue({
      ...initialUsers[1],
      active: false,
    })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/equipe']}>
        <Routes>
          <Route path="/equipe" element={<TeamManagementPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Camila Instrutora')).toBeInTheDocument()
    expect(screen.getByText('admin@mkstudio.local')).toBeInTheDocument()

    // Admin nao pode alterar o proprio papel ou desativar a si mesmo
    expect(screen.getByLabelText('Papel de Personal MK')).toBeDisabled()

    await user.type(screen.getByLabelText(/nome completo/i), 'Lucas Treinador')
    await user.type(screen.getByLabelText(/^e-mail$/i), 'lucas@mkstudio.local')
    await user.type(screen.getByLabelText(/senha temporária/i), 'Lucas1234')
    await user.click(screen.getByRole('button', { name: /adicionar membro/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        name: 'Lucas Treinador',
        email: 'lucas@mkstudio.local',
        password: 'Lucas1234',
        role: 'INSTRUCTOR',
      })
      expect(screen.getByText('Lucas Treinador')).toBeInTheDocument()
    })

    const deactivateButtons = screen.getAllByRole('button', { name: /^desativar$/i })
    await user.click(deactivateButtons[1])

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('user-inst-1', { active: false })
      expect(screen.getByText('Inativo')).toBeInTheDocument()
    })
  })

  it('cruza sessões da semana por instrutor e exibe link para agenda filtrada', async () => {
    vi.spyOn(userService, 'listTeamUsers').mockResolvedValue(makeUsers())

    render(
      <MemoryRouter initialEntries={['/equipe']}>
        <Routes>
          <Route path="/equipe" element={<TeamManagementPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Camila Instrutora')).toBeInTheDocument()
    expect(screen.getByText('2 sessões na semana')).toBeInTheDocument()
    expect(screen.getByText('0 sessões na semana')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /ver agenda de camila instrutora/i }),
    ).toHaveAttribute('href', '/agenda?instructorId=user-inst-1')
  })

  it('redireciona instrutor que tenta acessar /equipe para /painel', async () => {
    const instructor = {
      id: 'user-inst-1',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    }
    localStorage.setItem('mk_studio_admin_user', JSON.stringify(instructor))
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(instructor)

    render(
      <MemoryRouter initialEntries={['/equipe']}>
        <Routes>
          <Route
            path="/equipe"
            element={
              <ProtectedRoute requireAdmin>
                <TeamManagementPage />
              </ProtectedRoute>
            }
          />
          <Route path="/painel" element={<div>Painel Inicial</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
  })

  it('alterna para a aba Repasses & Fechamento', async () => {
    vi.spyOn(userService, 'listTeamUsers').mockResolvedValue(makeUsers())
    vi.spyOn(payoutService, 'fetchMonthlyPayouts').mockResolvedValue({
      referenceMonth: '2026-12',
      totalCompletedSessions: 0,
      totalPayoutCents: 0,
      closedCount: 0,
      paidCount: 0,
      instructors: [],
    })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/equipe']}>
        <Routes>
          <Route path="/equipe" element={<TeamManagementPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('tab', { name: /repasses & fechamento/i }))
    expect(await screen.findByText('Fechamento mensal de repasses')).toBeInTheDocument()
  })
})
