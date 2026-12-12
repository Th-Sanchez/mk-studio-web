import { act, render, screen, waitFor, within } from '@testing-library/react'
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

  it('associa rótulos htmlFor/id, aria-pressed, aria-expanded e progressbar nas etapas', async () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(makeValidDraft()))

    const user = userEvent.setup()
    renderWizard()

    expect(screen.getByRole('progressbar', { name: /progresso do cadastro/i })).toHaveAttribute(
      'aria-valuenow',
      '1',
    )

    // Etapa 1: todos os inputs resolvidos via label
    expect(screen.getByLabelText(/nome completo/i)).toHaveValue('Maria Silva')
    expect(screen.getByLabelText(/data de nascimento/i)).toHaveValue('1995-05-10')
    expect(screen.getByLabelText(/^idade$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^sexo/i)).toHaveValue('FEMALE')
    expect(screen.getByLabelText(/telefone \/ whatsapp/i)).toHaveValue('(11) 98765-4321')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('maria@exemplo.com')
    expect(screen.getByLabelText(/^cep/i)).toHaveValue('12970-000')
    expect(screen.getByLabelText(/endereço \(rua \/ avenida\)/i)).toHaveValue('Rua Principal')
    expect(screen.getByLabelText(/^número/i)).toHaveValue('100')
    expect(screen.getByLabelText(/complemento/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^bairro/i)).toHaveValue('Centro')
    expect(screen.getByLabelText(/^cidade/i)).toHaveValue('Piracaia')
    expect(screen.getByLabelText(/estado \(uf\)/i)).toHaveValue('SP')
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 2: contato de emergência via label
    expect(screen.getByLabelText(/nome completo do contato de emergência/i)).toHaveValue(
      'João Silva',
    )
    expect(screen.getByLabelText(/grau de parentesco/i)).toHaveValue('Cônjuge')
    expect(screen.getByLabelText(/telefone para contato/i)).toHaveValue('(11) 3333-4444')
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 3: YesNoField com role="group" + aria-pressed + input condicional e selects via label
    const smokesGroup = screen.getByRole('group', { name: /você fuma\?/i })
    expect(within(smokesGroup).getByRole('button', { name: 'Não' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(smokesGroup).getByRole('button', { name: 'Sim' }))
    expect(within(smokesGroup).getByRole('button', { name: 'Sim' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const heartGroup = screen.getByRole('group', {
      name: /você possui algum problema cardíaco\?/i,
    })
    await user.click(within(heartGroup).getByRole('button', { name: 'Sim' }))
    expect(
      screen.getByLabelText(/detalhes sobre: você possui algum problema cardíaco\?/i),
    ).toBeInTheDocument()

    expect(screen.getByLabelText(/outro histórico familiar relevante/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/qualidade de sono/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/horas de sono \/ noite/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nível de estresse/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 4: campos condicionais por label
    expect(screen.getByLabelText(/quanto tempo está sem treinar/i)).toBeInTheDocument()
    const activeGroup = screen.getByRole('group', {
      name: /atualmente pratica alguma atividade física\?/i,
    })
    await user.click(within(activeGroup).getByRole('button', { name: 'Sim' }))
    expect(screen.getByLabelText(/qual atividade pratica/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/quantas vezes por semana/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 5: grupos de objetivos e frequência com aria-pressed + text inputs via label
    const goalGroup = screen.getByRole('group', { name: /qual é seu principal objetivo/i })
    const weightLossBtn = within(goalGroup).getByRole('button', { name: /emagrecimento/i })
    await user.click(weightLossBtn)
    expect(weightLossBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText(/objetivo secundário/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/região do corpo com maior atenção/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/disponibilidade semanal para treinar/i)).toBeInTheDocument()

    const freqGroup = screen.getByRole('group', {
      name: /quantas vezes por semana pretende treinar/i,
    })
    await user.click(within(freqGroup).getByRole('button', { name: '4x' }))
    expect(within(freqGroup).getByRole('button', { name: '4x' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 6: medidas + accordion aria-expanded
    expect(screen.getByLabelText(/peso atual/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/altura/i)).toBeInTheDocument()
    const toggleBtn = screen.getByRole('button', { name: /medidas complementares/i })
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggleBtn)
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText(/percentual de gordura/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/massa muscular/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/pressão arterial/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/fc em repouso/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /próximo/i }))

    // Etapa 7: assinante, data e canvas acessível
    expect(
      screen.getByLabelText(/nome completo do aluno \(ou responsável legal\)/i),
    ).toHaveValue('Maria Silva')
    expect(screen.getByLabelText(/data do preenchimento/i)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /assinatura do aluno/i })).toBeInTheDocument()
  })
})
