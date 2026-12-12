import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../services/api'
import * as authService from '../services/authService'
import { ChangePasswordModal } from './ChangePasswordModal'

describe('ChangePasswordModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('valida força da senha, exibe erro da API e fecha após atualização', async () => {
    const onClose = vi.fn()
    const onSuccess = vi.fn()
    const changeSpy = vi
      .spyOn(authService, 'changeAdminPassword')
      .mockRejectedValueOnce(new ApiError({ status: 400, message: 'Senha atual incorreta.' }))
      .mockResolvedValueOnce({ message: 'Senha alterada com sucesso.' })

    const user = userEvent.setup()
    render(<ChangePasswordModal open={true} onClose={onClose} onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText(/senha atual/i), 'Errada123')
    await user.type(screen.getByLabelText(/^nova senha$/i), 'fraca')
    await user.type(screen.getByLabelText(/confirmar nova senha/i), 'fraca')
    await user.click(screen.getByRole('button', { name: /atualizar senha/i }))

    expect(
      screen.getByText('A nova senha deve ter pelo menos 8 caracteres, incluindo letras e números.'),
    ).toBeInTheDocument()
    expect(changeSpy).not.toHaveBeenCalled()

    const newPwd = screen.getByLabelText(/^nova senha$/i)
    const confirmPwd = screen.getByLabelText(/confirmar nova senha/i)
    await user.clear(newPwd)
    await user.type(newPwd, 'NovaSenha456')
    await user.clear(confirmPwd)
    await user.type(confirmPwd, 'NovaSenha456')
    await user.click(screen.getByRole('button', { name: /atualizar senha/i }))

    expect(await screen.findByText('Senha atual incorreta.')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    const currentPwd = screen.getByLabelText(/senha atual/i)
    await user.clear(currentPwd)
    await user.type(currentPwd, 'SenhaAtual123')
    await user.click(screen.getByRole('button', { name: /atualizar senha/i }))

    await waitFor(() => {
      expect(changeSpy).toHaveBeenLastCalledWith('SenhaAtual123', 'NovaSenha456')
      expect(onSuccess).toHaveBeenCalledWith('Senha alterada com sucesso.')
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('foca o campo inicial ao abrir e fecha ao pressionar Escape', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()

    render(<ChangePasswordModal open={true} onClose={onClose} onSuccess={vi.fn()} />)

    expect(screen.getByLabelText(/senha atual/i)).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
