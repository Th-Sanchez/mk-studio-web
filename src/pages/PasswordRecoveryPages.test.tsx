import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../services/api'
import * as authService from '../services/authService'
import { ForgotPasswordPage } from './ForgotPasswordPage'
import { LoginPage } from './LoginPage'
import { ResetPasswordPage } from './ResetPasswordPage'

describe('Password recovery pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(api, 'checkApiHealth').mockResolvedValue({ status: 'UP', service: 'mk-studio-api' })
  })

  it('envia solicitação de recuperação em /esqueci-senha com e-mail trimado', async () => {
    const spy = vi
      .spyOn(authService, 'requestPasswordReset')
      .mockResolvedValue({ message: 'Se o e-mail estiver cadastrado, enviaremos as instruções.' })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/esqueci-senha']}>
        <Routes>
          <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/e-mail cadastrado/i), '  personal@mkstudio.com  ')
    await user.click(screen.getByRole('button', { name: /enviar instruções/i }))

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('personal@mkstudio.com')
      expect(
        screen.getByText('Se o e-mail estiver cadastrado, enviaremos as instruções.'),
      ).toBeInTheDocument()
    })
  })

  it('exibe alerta quando /redefinir-senha não possui token na URL', () => {
    render(
      <MemoryRouter initialEntries={['/redefinir-senha']}>
        <Routes>
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/link de recuperação inválido ou incompleto/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /solicitar novo link/i })).toBeInTheDocument()
  })

  it('valida confirmação de senha e redireciona ao /login com aviso após redefinição', async () => {
    const resetSpy = vi
      .spyOn(authService, 'confirmPasswordReset')
      .mockResolvedValue({ message: 'Senha redefinida com sucesso.' })

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/redefinir-senha?token=tok-123']}>
        <Routes>
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/^nova senha$/i), 'NovaSenha123')
    await user.type(screen.getByLabelText(/confirmar nova senha/i), 'Diferente123')
    await user.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    expect(screen.getByText('A confirmação da nova senha não confere.')).toBeInTheDocument()
    expect(resetSpy).not.toHaveBeenCalled()

    const confirmInput = screen.getByLabelText(/confirmar nova senha/i)
    await user.clear(confirmInput)
    await user.type(confirmInput, 'NovaSenha123')
    await user.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith('tok-123', 'NovaSenha123')
      expect(screen.getByText('Senha redefinida com sucesso.')).toBeInTheDocument()
    })
  })
})
