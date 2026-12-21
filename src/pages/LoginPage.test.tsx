import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../services/api'
import { ApiError } from '../services/api'
import * as authService from '../services/authService'
import { LoginPage } from './LoginPage'

function renderLogin(state?: { from?: string; sessionExpired?: boolean }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/painel" element={<div>Painel Inicial</div>} />
        <Route path="/alunos" element={<div>Lista de Alunos</div>} />
        <Route path="/alunos/123" element={<div>Detalhe 123</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(api, 'checkApiHealth').mockResolvedValue({ status: 'UP' })
  })

  it('exibe aviso quando redirecionado por sessão expirada', () => {
    renderLogin({ sessionExpired: true, from: '/alunos' })
    expect(
      screen.getByText('Sua sessão expirou. Entre novamente para continuar.'),
    ).toBeInTheDocument()
  })

  it('submete credenciais com e-mail trimado e navega para o destino', async () => {
    const loginSpy = vi.spyOn(authService, 'loginAdmin').mockResolvedValue({
      accessToken: 'tok',
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: { id: '1', name: 'Personal', email: 'admin@mk.com', role: 'ADMIN' },
    })

    const user = userEvent.setup()
    renderLogin({ from: '/alunos/123' })

    await user.type(screen.getByLabelText(/e-mail/i), '  admin@mk.com  ')
    await user.type(screen.getByLabelText(/senha/i), 'segredo123')
    await user.click(screen.getByRole('button', { name: /entrar no painel/i }))

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith('admin@mk.com', 'segredo123')
      expect(screen.getByText('Detalhe 123')).toBeInTheDocument()
    })
  })

  it('redireciona para /painel por padrão quando não há state.from', async () => {
    vi.spyOn(authService, 'loginAdmin').mockResolvedValue({
      accessToken: 'tok',
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: { id: '1', name: 'Personal', email: 'admin@mk.com', role: 'ADMIN' },
    })

    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/e-mail/i), 'admin@mk.com')
    await user.type(screen.getByLabelText(/senha/i), 'segredo123')
    await user.click(screen.getByRole('button', { name: /entrar no painel/i }))

    expect(await screen.findByText('Painel Inicial')).toBeInTheDocument()
  })

  it('exibe mensagem da API quando loginAdmin falha com ApiError', async () => {
    vi.spyOn(authService, 'loginAdmin').mockRejectedValue(
      new ApiError({
        status: 429,
        message: 'Muitas tentativas em pouco tempo. Tente novamente em 5 minutos.',
      }),
    )

    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/e-mail/i), 'admin@mk.com')
    await user.type(screen.getByLabelText(/senha/i), 'errada')
    await user.click(screen.getByRole('button', { name: /entrar no painel/i }))

    expect(
      await screen.findByText('Muitas tentativas em pouco tempo. Tente novamente em 5 minutos.'),
    ).toBeInTheDocument()
  })
})
