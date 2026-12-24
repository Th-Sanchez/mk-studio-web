import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../services/api'
import * as studentPortalAuthService from '../services/studentPortalAuthService'
import { StudentPortalLoginPage } from './StudentPortalLoginPage'

const mockStudentProfile: studentPortalAuthService.StudentPortalProfile = {
  studentId: 'student-1',
  fullName: 'Maria Aluna',
  phone: '11987654321',
  email: 'maria@exemplo.com',
  status: 'ACTIVE',
  planName: 'Personal 3x',
  monthlyFeeCents: 45000,
  billingDueDay: 10,
  role: 'STUDENT',
}

function renderLogin(initialEntry = '/aluno/acesso') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/aluno/acesso" element={<StudentPortalLoginPage />} />
        <Route path="/aluno" element={<div>Área do Aluno Autenticada</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('StudentPortalLoginPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
    studentPortalAuthService.resetStudentSessionStateForTests()
  })

  it('executa fluxo completo de solicitação e validação de OTP de 6 dígitos', async () => {
    const requestSpy = vi
      .spyOn(studentPortalAuthService, 'requestStudentOtp')
      .mockResolvedValue({
        message: 'Se encontrarmos um cadastro ativo com esse contato, enviaremos um código e um link de acesso.',
      })
    const verifySpy = vi
      .spyOn(studentPortalAuthService, 'verifyStudentOtp')
      .mockResolvedValue({
        accessToken: 'jwt',
        tokenType: 'Bearer',
        expiresIn: 900,
        student: mockStudentProfile,
      })

    renderLogin()

    fireEvent.change(screen.getByLabelText(/whatsapp ou e-mail cadastrado/i), {
      target: { value: '(11) 98765-4321' },
    })
    fireEvent.click(screen.getByRole('button', { name: /receber código de acesso/i }))

    expect(await screen.findByText(/se encontrarmos um cadastro ativo/i)).toBeInTheDocument()
    expect(requestSpy).toHaveBeenCalledWith('(11) 98765-4321', 'WHATSAPP')

    fireEvent.change(screen.getByLabelText(/código de 6 dígitos/i), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: /entrar no portal/i }))

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith('(11) 98765-4321', '123456')
    })
    expect(await screen.findByText('Área do Aluno Autenticada')).toBeInTheDocument()
  })

  it('autentica automaticamente quando recebe ?token=... de link mágico', async () => {
    const magicSpy = vi
      .spyOn(studentPortalAuthService, 'verifyStudentMagicLink')
      .mockResolvedValue({
        accessToken: 'jwt',
        tokenType: 'Bearer',
        expiresIn: 900,
        student: mockStudentProfile,
      })

    renderLogin('/aluno/acesso?token=magic-abc-123')

    expect(await screen.findByText('Área do Aluno Autenticada')).toBeInTheDocument()
    expect(magicSpy).toHaveBeenCalledWith('magic-abc-123')
  })

  it('exibe mensagem de erro quando o link mágico é inválido ou expirado', async () => {
    vi.spyOn(studentPortalAuthService, 'verifyStudentMagicLink').mockRejectedValue(
      new ApiError({
        status: 401,
        message: 'Link de acesso inválido ou expirado. Solicite um novo link.',
      }),
    )

    renderLogin('/aluno/acesso?token=expired-token')

    expect(
      await screen.findByText(/link de acesso inválido ou expirado/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /receber código de acesso/i })).toBeInTheDocument()
  })
})
