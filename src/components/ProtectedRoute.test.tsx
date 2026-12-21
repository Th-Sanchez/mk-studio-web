import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authService from '../services/authService'
import { ProtectedRoute } from './ProtectedRoute'

function LoginProbe() {
  const location = useLocation()
  const state = location.state as { from?: string; sessionExpired?: boolean } | null
  return (
    <div>
      <span>Login</span>
      <span data-testid="from">{state?.from ?? ''}</span>
      <span data-testid="expired">{String(Boolean(state?.sessionExpired))}</span>
    </div>
  )
}

function renderProtected(initialEntry = '/alunos', requireAdmin = false) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/painel"
          element={
            requireAdmin ? (
              <div>Painel Inicial</div>
            ) : (
              <ProtectedRoute>
                <div>Área Protegida</div>
              </ProtectedRoute>
            )
          }
        />
        <Route
          path="/alunos"
          element={
            <ProtectedRoute>
              <div>Área Protegida</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/financeiro"
          element={
            <ProtectedRoute requireAdmin>
              <div>Área Admin</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    authService.resetSessionStateForTests()
  })

  it('redireciona para /login sem sessionExpired quando não há sessão ativa', async () => {
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue(null)
    renderProtected()

    expect(await screen.findByText('Login')).toBeInTheDocument()
    expect(screen.getByTestId('from')).toHaveTextContent('/alunos')
    expect(screen.getByTestId('expired')).toHaveTextContent('false')
  })

  it('limpa o storage e marca sessionExpired quando havia usuário salvo e /auth/me falha', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({ id: 'u-1', name: 'Admin', email: 'a@mk.local', role: 'ADMIN' }),
    )
    vi.spyOn(authService, 'fetchCurrentSession').mockImplementation(async () => {
      authService.clearLocalSession()
      return null
    })
    renderProtected()

    expect(await screen.findByText('Login')).toBeInTheDocument()
    expect(screen.getByTestId('expired')).toHaveTextContent('true')
    expect(localStorage.getItem('mk_studio_admin_user')).toBeNull()
  })

  it('renderiza o conteúdo protegido quando /auth/me confirma a sessão', async () => {
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue({
      id: 'u-1',
      name: 'Personal MK',
      email: 'admin@mkstudio.local',
      role: 'ADMIN',
    })
    renderProtected()

    expect(await screen.findByText('Área Protegida')).toBeInTheDocument()
  })

  it('redireciona INSTRUCTOR para /painel quando requireAdmin está ativo', async () => {
    vi.spyOn(authService, 'fetchCurrentSession').mockResolvedValue({
      id: 'u-2',
      name: 'Camila Instrutora',
      email: 'camila@mkstudio.local',
      role: 'INSTRUCTOR',
    })
    renderProtected('/financeiro', true)

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
  })
})
