import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('StudentsListPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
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
})
