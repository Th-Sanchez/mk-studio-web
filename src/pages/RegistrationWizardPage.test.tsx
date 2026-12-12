import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../services/api'
import * as studentService from '../services/studentService'
import {
  FALLBACK_TERMS,
  createDefaultRegistrationPayload,
  type PublicRegistrationPayload,
} from '../types/anamnesis'
import { RegistrationWizardPage } from './RegistrationWizardPage'

const DRAFT_STORAGE_KEY = 'mk_studio_registration_draft_v1'

function makeValidDraft(): PublicRegistrationPayload {
  const base = createDefaultRegistrationPayload()
  return {
    ...base,
    personalData: {
      fullName: 'Maria Silva',
      birthDate: '1995-05-10',
      gender: 'FEMALE',
      phone: '(11) 98765-4321',
      email: 'maria@exemplo.com',
      address: {
        zipCode: '12970-000',
        street: 'Rua Principal',
        number: '100',
        complement: null,
        neighborhood: 'Centro',
        city: 'Piracaia',
        state: 'SP',
      },
    },
    emergencyContact: {
      fullName: 'João Silva',
      relationship: 'Cônjuge',
      phone: '(11) 3333-4444',
    },
    goalsAndExpectations: {
      ...base.goalsAndExpectations,
      weeklyAvailability: 'Seg, Qua e Sex às 18h',
    },
    consent: {
      ...base.consent,
      signatureImage: 'data:image/png;base64,fakeSignature',
    },
  }
}

function renderWizard() {
  return render(
    <MemoryRouter>
      <RegistrationWizardPage />
    </MemoryRouter>,
  )
}

describe('RegistrationWizardPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(api, 'checkApiHealth').mockResolvedValue({ status: 'UP', service: 'mk-studio-api' })
    vi.spyOn(studentService, 'fetchCurrentTerms').mockResolvedValue(FALLBACK_TERMS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('bloqueia avanço na etapa 1 quando campos obrigatórios estão vazios', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(
      screen.getByText('Informe seu nome completo (mínimo 3 caracteres).'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Etapa 1 de 7/)).toBeInTheDocument()
  })

  it('percorre todas as etapas a partir do rascunho, finaliza cadastro e limpa rascunho', async () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(makeValidDraft()))

    const submitSpy = vi.spyOn(studentService, 'submitPublicRegistration').mockResolvedValue({
      studentId: 'student-1',
      anamnesisId: 'anamnesis-1',
      fullName: 'Maria Silva',
      status: 'NEW',
      signedAt: '2026-12-11T12:00:00Z',
    })

    const user = userEvent.setup()
    renderWizard()

    expect(screen.getByText(/1\. Dados Pessoais/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/2\. Contato de Emergência/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/3\. Histórico Médico e Saúde/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/4\. Atividade Física/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/5\. Objetivos e Expectativas/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/6\. Informações Físicas/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    expect(screen.getByText(/7\. Termo, LGPD e Assinatura/)).toBeInTheDocument()
    // signerName deve ser autopreenchido com o nome do aluno
    expect(screen.getByDisplayValue('Maria Silva')).toBeInTheDocument()

    await user.click(screen.getByLabelText(FALLBACK_TERMS.termsAcceptanceLabel))
    await user.click(screen.getByLabelText(FALLBACK_TERMS.lgpdConsentLabel))
    await user.click(screen.getByRole('button', { name: /finalizar cadastro/i }))

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Cadastro enviado com sucesso')).toBeInTheDocument()
    })
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull()
  })

  it('exibe aviso de servidor acordando quando o envio demora mais de 4 segundos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(makeValidDraft()))

    let resolveSubmit!: (value: {
      studentId: string
      anamnesisId: string
      fullName: string
      status: 'NEW'
      signedAt: string
    }) => void

    vi.spyOn(studentService, 'submitPublicRegistration').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve
        }),
    )

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderWizard()

    for (let i = 0; i < 6; i++) {
      await user.click(screen.getByRole('button', { name: /próximo/i }))
    }

    await user.click(screen.getByLabelText(FALLBACK_TERMS.termsAcceptanceLabel))
    await user.click(screen.getByLabelText(FALLBACK_TERMS.lgpdConsentLabel))
    await user.click(screen.getByRole('button', { name: /finalizar cadastro/i }))

    expect(screen.getByRole('button', { name: /enviando\.\.\./i })).toBeInTheDocument()
    expect(screen.queryByText(/O servidor seguro está acordando/i)).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4100)
    })

    expect(screen.getByRole('button', { name: /conectando ao servidor\.\.\./i })).toBeInTheDocument()
    expect(screen.getByText(/O servidor seguro está acordando/i)).toBeInTheDocument()

    await act(async () => {
      resolveSubmit({
        studentId: 'student-slow',
        anamnesisId: 'anamnesis-slow',
        fullName: 'Maria Silva',
        status: 'NEW',
        signedAt: '2026-12-12T20:00:00Z',
      })
    })

    expect(await screen.findByText('Cadastro enviado com sucesso')).toBeInTheDocument()
  })
})
