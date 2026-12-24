import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as studentPortalAuthService from '../services/studentPortalAuthService'
import { StudentProtectedRoute } from './StudentProtectedRoute'

function StudentLoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: string; sessionExpired?: boolean } | null
  return (
    <div>
      <span>Login Aluno</span>
      <span data-testid="from">{state?.from ?? ''}</span>
      <span data-testid="expired">{String(Boolean(state?.sessionExpired))}</span>
    </div>
  )
}

function renderStudentProtected() {
  return render(
    <MemoryRouter initialEntries={['/aluno']}>
      <Routes>
        <Route
          path="/aluno"
          element={
            <StudentProtectedRoute>
              <div>Portal do Aluno Protegido</div>
            </StudentProtectedRoute>
          }
        />
        <Route path="/aluno/acesso" element={<StudentLoginProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('StudentProtectedRoute', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    studentPortalAuthService.resetStudentSessionStateForTests()
  })

  it('redireciona para /aluno/acesso sem sessionExpired quando não há sessão de aluno', async () => {
    vi.spyOn(studentPortalAuthService, 'fetchCurrentStudentSession').mockResolvedValue(null)
    renderStudentProtected()

    expect(await screen.findByText('Login Aluno')).toBeInTheDocument()
    expect(screen.getByTestId('from')).toHaveTextContent('/aluno')
    expect(screen.getByTestId('expired')).toHaveTextContent('false')
  })

  it('marca sessionExpired quando havia perfil salvo e /student/me falha', async () => {
    localStorage.setItem(
      'mk_studio_student_portal_user',
      JSON.stringify({
        studentId: 's-1',
        fullName: 'Maria Aluna',
        phone: '11987654321',
        email: null,
        status: 'ACTIVE',
        planName: null,
        monthlyFeeCents: null,
        billingDueDay: null,
        role: 'STUDENT',
      }),
    )
    vi.spyOn(studentPortalAuthService, 'fetchCurrentStudentSession').mockImplementation(async () => {
      studentPortalAuthService.clearLocalStudentSession()
      return null
    })
    renderStudentProtected()

    expect(await screen.findByText('Login Aluno')).toBeInTheDocument()
    expect(screen.getByTestId('expired')).toHaveTextContent('true')
    expect(localStorage.getItem('mk_studio_student_portal_user')).toBeNull()
  })

  it('renderiza o conteúdo quando /student/me confirma papel STUDENT', async () => {
    vi.spyOn(studentPortalAuthService, 'fetchCurrentStudentSession').mockResolvedValue({
      studentId: 's-1',
      fullName: 'Maria Aluna',
      phone: '11987654321',
      email: 'maria@exemplo.com',
      status: 'ACTIVE',
      planName: 'Personal 3x',
      monthlyFeeCents: 45000,
      billingDueDay: 10,
      role: 'STUDENT',
    })
    renderStudentProtected()

    expect(await screen.findByText('Portal do Aluno Protegido')).toBeInTheDocument()
  })
})
