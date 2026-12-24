import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as billingService from '../services/billingService'
import * as creditsService from '../services/creditsService'
import * as evolutionPhotoService from '../services/evolutionPhotoService'
import * as scheduleService from '../services/scheduleService'
import * as settingsService from '../services/settingsService'
import * as studentService from '../services/studentService'
import * as userService from '../services/userService'
import * as workoutService from '../services/workoutService'
import {
  createDefaultRegistrationPayload,
  type AnamnesisHistoryItem,
  type StudentDetail,
} from '../types/anamnesis'
import { StudentDetailPage } from './StudentDetailPage'

function makeHistoryItem(
  detail: StudentDetail,
  overrides: Partial<AnamnesisHistoryItem> = {},
): AnamnesisHistoryItem {
  const latest = detail.latestAnamnesis!
  return {
    id: latest.id,
    primaryGoal: latest.primaryGoal,
    primaryGoalOther: latest.primaryGoalOther,
    secondaryGoal: latest.secondaryGoal,
    focusBodyArea: latest.focusBodyArea,
    weeklyAvailability: latest.weeklyAvailability,
    intendedWeeklyFrequency: latest.intendedWeeklyFrequency,
    physicalAssessment: latest.physicalAssessment,
    hasHealthAlerts: latest.hasHealthAlerts,
    healthAlertsCount: latest.healthAlertsCount,
    healthAlerts: latest.healthAlerts,
    termsVersion: latest.consent.termsVersion,
    signedAt: latest.consent.signedAt,
    createdAt: latest.createdAt,
    updatedAt: latest.updatedAt,
    ...overrides,
  }
}

function makeStudentDetail(): StudentDetail {
  const defaults = createDefaultRegistrationPayload()
  return {
    id: 'abc12345-0000-0000-0000-000000000001',
    fullName: 'Maria Silva',
    birthDate: '1995-05-10',
    age: 31,
    gender: 'FEMALE',
    phone: '11987654321',
    email: 'maria@exemplo.com',
    address: {
      zipCode: '12970000',
      street: 'Rua Principal',
      number: '100',
      complement: null,
      neighborhood: 'Centro',
      city: 'Piracaia',
      state: 'SP',
    },
    emergencyContact: {
      fullName: 'João Silva',
      relationship: 'Cônjuge',
      phone: '1133334444',
    },
    status: 'NEW',
    createdAt: '2026-12-01T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
    latestAnamnesis: {
      id: 'anamnesis-1',
      medicalHistory: {
        ...defaults.medicalHistory,
        currentConditions: {
          ...defaults.medicalHistory.currentConditions,
          jointProblem: { answer: true, details: 'Joelho direito' },
        },
      },
      physicalActivityHistory: {
        ...defaults.physicalActivityHistory,
        practicedWeightTraining: true,
        weightTrainingDuration: '2 anos',
        currentlyActive: true,
        currentActivity: 'Musculação',
        currentWeeklyFrequency: 3,
      },
      primaryGoal: 'MUSCLE_HYPERTROPHY',
      primaryGoalOther: null,
      secondaryGoal: 'Condicionamento',
      focusBodyArea: 'Pernas',
      weeklyAvailability: 'Manhãs',
      intendedWeeklyFrequency: 4,
      physicalAssessment: {
        weightKg: 64.5,
        heightCm: 168,
        bodyFatPercentage: 22.5,
        muscleMassKg: 28,
        bloodPressure: '120/80',
        restingHeartRate: 68,
        professionalNotes: 'Atenção ao joelho direito',
      },
      hasHealthAlerts: true,
      healthAlertsCount: 1,
      healthAlerts: ['Problema articular: Joelho direito'],
      consent: {
        termsVersion: 'v1',
        termsAccepted: true,
        lgpdConsentAccepted: true,
        signerName: 'Maria Silva',
        signatureImage: 'data:image/png;base64,abc',
        signedAt: '2026-12-01T12:00:00Z',
      },
      createdAt: '2026-12-01T12:00:00Z',
      updatedAt: '2026-12-01T12:00:00Z',
    },
  }
}

function renderDetail(id = 'abc12345-0000-0000-0000-000000000001') {
  return render(
    <MemoryRouter initialEntries={[`/alunos/${id}`]}>
      <Routes>
        <Route path="/alunos/:id" element={<StudentDetailPage />} />
        <Route path="/alunos" element={<div>Lista</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('StudentDetailPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(userService, 'listTeamUsers').mockResolvedValue([
      {
        id: 'user-inst-1',
        name: 'Camila Souza',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
        active: true,
        createdAt: '2026-12-01T10:00:00Z',
      },
    ])
    vi.spyOn(settingsService, 'listPlanTemplates').mockResolvedValue([])
    vi.spyOn(studentService, 'fetchStudentTrainingNotes').mockResolvedValue([])
    vi.spyOn(workoutService, 'fetchStudentWorkouts').mockResolvedValue([])
    vi.spyOn(evolutionPhotoService, 'fetchStudentEvolutionPhotos').mockResolvedValue([])
    vi.spyOn(scheduleService, 'fetchStudentAttendance').mockResolvedValue({
      scheduledCount: 1,
      completedCount: 2,
      missedCount: 0,
      canceledCount: 0,
      attendanceRatePercent: 100,
      sessions: [],
    })
    vi.spyOn(creditsService, 'fetchStudentCredits').mockResolvedValue({
      studentId: 'abc12345-0000-0000-0000-000000000001',
      packageCreditsRemaining: 0,
      makeupCreditsRemaining: 0,
      totalAvailableCredits: 0,
      activePackagesCount: 0,
      cancellationNoticeHours: 12,
      packages: [],
      transactions: [],
    })
    vi.spyOn(billingService, 'fetchStudentPayments').mockResolvedValue([
      {
        id: 'pay-1',
        studentId: 'abc12345-0000-0000-0000-000000000001',
        studentFullName: 'Maria Silva',
        studentPhone: '11987654321',
        description: 'Mensalidade Dezembro',
        referenceMonth: '2026-12',
        amountCents: 35000,
        dueDate: '2026-12-10',
        status: 'PENDING',
        overdue: false,
        paymentMethod: null,
        paidAt: null,
        notes: null,
        createdByName: 'Personal MK',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
      },
    ])
  })

  it('carrega detalhes, exibe alertas de saúde e alterna pelas 7 abas', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])

    const user = userEvent.setup()
    renderDetail(detail.id)

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.getByText('Problema articular: Joelho direito')).toBeInTheDocument()
    expect(screen.getByText('6. Informações Físicas e Avaliação')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /financeiro/i }))
    expect(screen.getByText('Mensalidades e Pagamentos')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /histórico médico/i }))
    expect(screen.getByText('Condições atuais')).toBeInTheDocument()
    expect(screen.getByText('Detalhe: Joelho direito')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /atividade & objetivos/i }))
    expect(screen.getByText('4. Histórico de atividade física')).toBeInTheDocument()
    expect(screen.getByText('5. Objetivos e expectativas')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /cadastro & emergência/i }))
    expect(screen.getByText('Dados Pessoais, Endereço e Emergência')).toBeInTheDocument()
    expect(screen.queryByText('Mensalidades e Pagamentos')).not.toBeInTheDocument()
    expect(screen.getByText(/Piracaia\/SP/)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /termo & assinatura/i }))
    expect(screen.getByText('Termo de Responsabilidade, LGPD e Assinatura')).toBeInTheDocument()
    expect(screen.getByAltText('Assinatura de Maria Silva')).toBeInTheDocument()
  })

  it('salva avaliação física, altera status e edita dados cadastrais', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    const historySpy = vi
      .spyOn(studentService, 'fetchStudentAnamnesisHistory')
      .mockResolvedValue([makeHistoryItem(detail)])

    const updatedAssessment: StudentDetail = {
      ...detail,
      latestAnamnesis: {
        ...detail.latestAnamnesis!,
        physicalAssessment: {
          ...detail.latestAnamnesis!.physicalAssessment,
          professionalNotes: 'Nova observação clínica',
        },
      },
    }
    const assessSpy = vi
      .spyOn(studentService, 'updateStudentAssessment')
      .mockResolvedValue(updatedAssessment)
    historySpy.mockResolvedValueOnce([makeHistoryItem(detail)]).mockResolvedValueOnce([
      makeHistoryItem(updatedAssessment),
    ])

    const statusSpy = vi
      .spyOn(studentService, 'updateStudentStatus')
      .mockResolvedValue({ ...updatedAssessment, status: 'ACTIVE' })

    const updateStudentSpy = vi
      .spyOn(studentService, 'updateStudent')
      .mockResolvedValue({ ...updatedAssessment, status: 'ACTIVE', fullName: 'Maria Souza' })

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')

    const notesInput = screen.getByLabelText(/observações do profissional responsável/i)
    await user.clear(notesInput)
    await user.type(notesInput, 'Nova observação clínica')
    await user.click(screen.getByRole('button', { name: /salvar avaliação/i }))

    await waitFor(() => {
      expect(assessSpy).toHaveBeenCalledWith(
        detail.id,
        'anamnesis-1',
        expect.objectContaining({ professionalNotes: 'Nova observação clínica' }),
      )
      expect(screen.getByText('Avaliação salva com sucesso')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /^Ativo$/i }))
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(detail.id, 'ACTIVE')
    })

    await user.click(screen.getByRole('tab', { name: /cadastro & emergência/i }))
    await user.click(screen.getByRole('button', { name: /editar/i }))

    const nameInput = screen.getByLabelText(/nome completo/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Maria Souza')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(updateStudentSpy).toHaveBeenCalledWith(
        detail.id,
        expect.objectContaining({ fullName: 'Maria Souza' }),
      )
      expect(screen.getByText('Maria Souza')).toBeInTheDocument()
    })
  })

  it('exporta a ficha em PDF ao clicar no botão do cabeçalho', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    const exportSpy = vi.spyOn(studentService, 'exportStudentPdf').mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'anamnese-maria-silva-abc123.pdf',
    })

    const createObjectUrlSpy = vi.fn().mockReturnValue('blob:mock-pdf')
    const revokeObjectUrlSpy = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('button', { name: /exportar ficha em pdf/i }))

    await waitFor(() => {
      expect(exportSpy).toHaveBeenCalledWith(detail.id)
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1)
      expect(anchorClickSpy).toHaveBeenCalledTimes(1)
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-pdf')
      expect(screen.getByText('Ficha PDF exportada')).toBeInTheDocument()
    })
  })

  it('exibe histórico de avaliações e registra nova reavaliação com delta', async () => {
    const detail = makeStudentDetail()
    const initialHistory = makeHistoryItem(detail)
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)

    const reassessmentDetail: StudentDetail = {
      ...detail,
      latestAnamnesis: {
        ...detail.latestAnamnesis!,
        id: 'anamnesis-2',
        physicalAssessment: {
          ...detail.latestAnamnesis!.physicalAssessment,
          weightKg: 62.8,
          professionalNotes: 'Boa resposta no primeiro mês',
        },
        createdAt: '2026-12-12T12:00:00Z',
        updatedAt: '2026-12-12T12:00:00Z',
      },
    }
    const reassessmentHistory = makeHistoryItem(reassessmentDetail)

    const historySpy = vi
      .spyOn(studentService, 'fetchStudentAnamnesisHistory')
      .mockResolvedValueOnce([initialHistory])
      .mockResolvedValueOnce([reassessmentHistory, initialHistory])

    const createSpy = vi
      .spyOn(studentService, 'createStudentReassessment')
      .mockResolvedValue(reassessmentDetail)

    const user = userEvent.setup()
    renderDetail(detail.id)

    expect(await screen.findByText('Histórico de Reavaliações')).toBeInTheDocument()
    expect(screen.getByText('1 registro')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /nova reavaliação/i }))

    const newWeightInput = screen.getByLabelText(/novo peso \(kg\)/i)
    await user.type(newWeightInput, '62.8')

    const reassessmentNotes = screen.getByLabelText(/observações da reavaliação/i)
    await user.type(reassessmentNotes, 'Boa resposta no primeiro mês')

    await user.click(screen.getByRole('button', { name: /registrar reavaliação/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        detail.id,
        expect.objectContaining({
          weightKg: 62.8,
          professionalNotes: 'Boa resposta no primeiro mês',
        }),
      )
      expect(historySpy).toHaveBeenCalledTimes(2)
      expect(screen.getByText('Reavaliação registrada com sucesso')).toBeInTheDocument()
      expect(screen.getByText('2 registros')).toBeInTheDocument()
      expect(screen.getAllByText('-1.7 kg').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByRole('img', { name: /gráfico de evolução de peso/i })).toBeInTheDocument()
    })
  })

  it('exporta dados do titular em JSON pela aba Termo & Assinatura', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    const exportJsonSpy = vi.spyOn(studentService, 'exportStudentDataJson').mockResolvedValue({
      blob: new Blob(['{"schemaVersion":"1.0"}'], { type: 'application/json' }),
      filename: 'dados-titular-maria-silva-abc123.json',
    })

    const createObjectUrlSpy = vi.fn().mockReturnValue('blob:mock-json')
    const revokeObjectUrlSpy = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    })
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /termo & assinatura/i }))
    await user.click(screen.getByRole('button', { name: /exportar dados do titular em json/i }))

    await waitFor(() => {
      expect(exportJsonSpy).toHaveBeenCalledWith(detail.id)
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1)
      expect(anchorClickSpy).toHaveBeenCalledTimes(1)
      expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-json')
      expect(screen.getByText('Dados do titular exportados (JSON)')).toBeInTheDocument()
    })
  })

  it('permite navegar pelas abas via teclado e associa rótulos em PersonalTab', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')

    expect(screen.getByRole('button', { name: /^Novo$/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^Ativo$/i })).toHaveAttribute('aria-pressed', 'false')

    const assessmentTab = screen.getByRole('tab', { name: /avaliação & notas/i })
    const trainingTab = screen.getByRole('tab', { name: /treinos & notas/i })
    const billingTab = screen.getByRole('tab', { name: /financeiro/i })
    const medicalTab = screen.getByRole('tab', { name: /histórico médico/i })
    const consentTab = screen.getByRole('tab', { name: /termo & assinatura/i })

    expect(assessmentTab).toHaveAttribute('aria-selected', 'true')

    assessmentTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(trainingTab).toHaveAttribute('aria-selected', 'true')
    expect(trainingTab).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: /treinos & notas/i })).toBeInTheDocument()

    await user.keyboard('{ArrowRight}')
    expect(billingTab).toHaveAttribute('aria-selected', 'true')
    expect(billingTab).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: /financeiro/i })).toBeInTheDocument()

    await user.keyboard('{ArrowRight}')
    expect(medicalTab).toHaveAttribute('aria-selected', 'true')
    expect(medicalTab).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: /histórico médico/i })).toBeInTheDocument()

    await user.keyboard('{End}')
    expect(consentTab).toHaveAttribute('aria-selected', 'true')
    expect(consentTab).toHaveFocus()

    await user.keyboard('{Home}')
    expect(assessmentTab).toHaveAttribute('aria-selected', 'true')
    expect(assessmentTab).toHaveFocus()

    await user.click(screen.getByRole('tab', { name: /cadastro & emergência/i }))
    const editButton = screen.getByRole('button', { name: /editar/i })
    expect(editButton).toHaveAttribute('aria-expanded', 'false')

    await user.click(editButton)
    expect(screen.getByRole('button', { name: /cancelar/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText(/nome completo/i)).toHaveValue('Maria Silva')
    expect(screen.getByLabelText(/^whatsapp$/i)).toHaveValue('(11) 98765-4321')
    expect(screen.getByLabelText(/data de nascimento/i)).toHaveValue('1995-05-10')
    expect(screen.getByLabelText(/^sexo$/i)).toHaveValue('FEMALE')
    expect(screen.getByLabelText(/contato de emergência/i)).toHaveValue('João Silva')
    expect(screen.getByLabelText(/parentesco/i)).toHaveValue('Cônjuge')
    expect(screen.getByLabelText(/telefone emergência/i)).toHaveValue('(11) 3333-4444')
  })

  it('gerencia anotações datadas de treino na aba Treinos & Notas com filtro por categoria', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])

    const existingNote = {
      id: 'note-1',
      studentId: detail.id,
      sessionDate: '2026-12-01',
      category: 'PAIN_RESTRICTION' as const,
      title: 'Atenção no joelho',
      notes: 'Reduzir amplitude no leg press',
      createdByName: 'Personal MK',
      createdAt: '2026-12-01T14:00:00Z',
      updatedAt: '2026-12-01T14:00:00Z',
    }
    const createdNote = {
      id: 'note-2',
      studentId: detail.id,
      sessionDate: '2026-12-13',
      category: 'WORKOUT' as const,
      title: 'Treino A - Adaptação',
      notes: 'Agachamento 3x12 e remada 3x12',
      createdByName: 'Personal MK',
      createdAt: '2026-12-13T14:00:00Z',
      updatedAt: '2026-12-13T14:00:00Z',
    }
    const updatedNote = {
      ...createdNote,
      category: 'PROGRESSION' as const,
      title: 'Treino A - Carga 30kg',
    }

    vi.spyOn(studentService, 'fetchStudentTrainingNotes').mockResolvedValue([existingNote])
    const createSpy = vi
      .spyOn(studentService, 'createStudentTrainingNote')
      .mockResolvedValue(createdNote)
    const updateSpy = vi
      .spyOn(studentService, 'updateStudentTrainingNote')
      .mockResolvedValue(updatedNote)
    const deleteSpy = vi
      .spyOn(studentService, 'deleteStudentTrainingNote')
      .mockResolvedValue(undefined)

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /treinos & notas/i }))

    expect(screen.getByText('Atenção no joelho')).toBeInTheDocument()
    expect(screen.getByText('1 registro')).toBeInTheDocument()

    // Cria nova anotação
    await user.click(screen.getByRole('button', { name: /nova anotação/i }))
    await user.clear(screen.getByLabelText(/data da sessão/i))
    await user.type(screen.getByLabelText(/data da sessão/i), '2026-12-13')
    await user.selectOptions(screen.getByLabelText(/^categoria$/i), 'WORKOUT')
    await user.type(screen.getByLabelText(/título/i), 'Treino A - Adaptação')
    await user.type(
      screen.getByLabelText(/detalhes do treino/i),
      'Agachamento 3x12 e remada 3x12',
    )
    await user.click(screen.getByRole('button', { name: /registrar anotação/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(detail.id, {
        sessionDate: '2026-12-13',
        category: 'WORKOUT',
        title: 'Treino A - Adaptação',
        notes: 'Agachamento 3x12 e remada 3x12',
      })
      expect(screen.getByText('Treino A - Adaptação')).toBeInTheDocument()
      expect(screen.getByText('2 registros')).toBeInTheDocument()
    })

    // Filtro por categoria
    await user.click(screen.getByRole('button', { name: 'Dor / Restrição' }))
    expect(screen.getByText('Atenção no joelho')).toBeInTheDocument()
    expect(screen.queryByText('Treino A - Adaptação')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Todas' }))
    expect(screen.getByText('Treino A - Adaptação')).toBeInTheDocument()

    // Edita anotação criada
    await user.click(screen.getByRole('button', { name: /editar anotação treino a - adaptação/i }))
    await user.selectOptions(screen.getByLabelText(/^categoria$/i), 'PROGRESSION')
    await user.clear(screen.getByLabelText(/título/i))
    await user.type(screen.getByLabelText(/título/i), 'Treino A - Carga 30kg')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        detail.id,
        'note-2',
        expect.objectContaining({
          category: 'PROGRESSION',
          title: 'Treino A - Carga 30kg',
        }),
      )
      expect(screen.getByText('Treino A - Carga 30kg')).toBeInTheDocument()
    })

    // Exclui anotação editada
    await user.click(screen.getByRole('button', { name: /excluir anotação treino a - carga 30kg/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(detail.id, 'note-2')
      expect(screen.queryByText('Treino A - Carga 30kg')).not.toBeInTheDocument()
      expect(screen.getByText('1 registro')).toBeInTheDocument()
    })
  })

  it('oculta ações administrativas para usuário com papel INSTRUCTOR e mantém criação de treinos', async () => {
    localStorage.setItem(
      'mk_studio_admin_user',
      JSON.stringify({
        id: 'user-inst-1',
        name: 'Camila Instrutora',
        email: 'camila@mkstudio.local',
        role: 'INSTRUCTOR',
      }),
    )

    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    vi.spyOn(studentService, 'fetchStudentTrainingNotes').mockResolvedValue([
      {
        id: 'note-1',
        studentId: detail.id,
        sessionDate: '2026-12-10',
        category: 'WORKOUT',
        title: 'Treino Base',
        notes: 'Aquecimento 10min',
        createdByName: 'Camila Instrutora',
        createdAt: '2026-12-10T10:00:00Z',
        updatedAt: '2026-12-10T10:00:00Z',
      },
    ])

    const user = userEvent.setup()
    renderDetail(detail.id)

    expect(await screen.findByText('Maria Silva')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /exportar ficha em pdf/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Status Cadastral')).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /financeiro/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /salvar avaliação/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /nova reavaliação/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /treinos & notas/i }))
    expect(screen.getByText('Frequência e Sessões')).toBeInTheDocument()
    expect(screen.getAllByText('100%').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button', { name: /nova anotação/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /editar anotação treino base/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir anotação treino base/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /cadastro & emergência/i }))
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir cadastro do aluno/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Mensalidades e Pagamentos')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /termo & assinatura/i }))
    expect(screen.queryByRole('button', { name: /exportar dados do titular em json/i })).not.toBeInTheDocument()
  })

  it('exibe onboarding ao ativar aluno NEW, agenda sessão inline e abre nota na data da sessão', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    vi.spyOn(studentService, 'updateStudentStatus').mockResolvedValue({
      ...detail,
      status: 'ACTIVE',
    })
    const createdSession = {
      id: 'session-new-1',
      studentId: detail.id,
      studentFullName: detail.fullName,
      studentPhone: detail.phone,
      instructorId: 'user-inst-1',
      instructorName: 'Camila Souza',
      sessionDate: '2026-12-22',
      startTime: '09:00:00',
      endTime: '10:00:00',
      status: 'SCHEDULED' as const,
      notes: 'Avaliação inicial',
      checkedInAt: null,
      createdByName: 'Personal MK',
      createdAt: '2026-12-21T10:00:00Z',
      updatedAt: '2026-12-21T10:00:00Z',
    }
    const createSessionSpy = vi
      .spyOn(scheduleService, 'createTrainingSession')
      .mockResolvedValue(createdSession)
    vi.spyOn(scheduleService, 'fetchStudentAttendance')
      .mockResolvedValueOnce({
        scheduledCount: 0,
        completedCount: 0,
        missedCount: 0,
        canceledCount: 0,
        attendanceRatePercent: 0,
        sessions: [],
      })
      .mockResolvedValueOnce({
        scheduledCount: 1,
        completedCount: 0,
        missedCount: 0,
        canceledCount: 0,
        attendanceRatePercent: 0,
        sessions: [createdSession],
      })

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('button', { name: /^Ativo$/i }))

    expect(
      await screen.findByText('Aluno ativado! Próximos passos recomendados'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /agendar primeira sessão/i }))
    await user.clear(screen.getByLabelText(/^data$/i))
    await user.type(screen.getByLabelText(/^data$/i), '2026-12-22')
    await user.selectOptions(screen.getByLabelText(/instrutor/i), 'user-inst-1')
    await user.click(screen.getByRole('button', { name: /confirmar sessão/i }))

    await waitFor(() => {
      expect(createSessionSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: detail.id,
          instructorId: 'user-inst-1',
          sessionDate: '2026-12-22',
        }),
      )
      expect(screen.getByRole('button', { name: /registrar nota em 22\/12\/2026/i })).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /registrar nota em 22\/12\/2026/i }))
    expect(screen.getByLabelText(/data da sessão/i)).toHaveValue('2026-12-22')
  })

  it('permite criar cobrança inline e dar baixa pela aba Financeiro', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])

    const createdPayment = {
      id: 'pay-2',
      studentId: detail.id,
      studentFullName: detail.fullName,
      studentPhone: detail.phone,
      description: 'Mensalidade Janeiro',
      referenceMonth: '2027-01',
      amountCents: 40000,
      dueDate: '2027-01-10',
      status: 'PENDING' as const,
      overdue: false,
      paymentMethod: null,
      paidAt: null,
      notes: null,
      createdByName: 'Personal MK',
      createdAt: '2026-12-21T10:00:00Z',
      updatedAt: '2026-12-21T10:00:00Z',
    }
    const createPaySpy = vi
      .spyOn(billingService, 'createPayment')
      .mockResolvedValue(createdPayment)
    const markPaidSpy = vi
      .spyOn(billingService, 'markPaymentPaid')
      .mockResolvedValue({ ...createdPayment, status: 'PAID', paymentMethod: 'CASH' })
    vi.spyOn(billingService, 'fetchStudentPayments')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([createdPayment])
      .mockResolvedValueOnce([{ ...createdPayment, status: 'PAID', paymentMethod: 'CASH' }])

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /financeiro/i }))
    await user.click(screen.getByRole('button', { name: /nova cobrança/i }))

    const descInput = screen.getByLabelText(/descrição/i)
    await user.clear(descInput)
    await user.type(descInput, 'Mensalidade Janeiro')
    await user.type(screen.getByLabelText(/valor \(r\$\)/i), '400,00')
    await user.click(screen.getByRole('button', { name: /confirmar cobrança/i }))

    await waitFor(() => {
      expect(createPaySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: detail.id,
          description: 'Mensalidade Janeiro',
          amountCents: 40000,
        }),
      )
      expect(screen.getByText('Mensalidade Janeiro')).toBeInTheDocument()
    })

    await user.selectOptions(
      screen.getByLabelText(/forma de pagamento de mensalidade janeiro/i),
      'CASH',
    )
    await user.click(screen.getByRole('button', { name: /dar baixa em mensalidade janeiro/i }))

    await waitFor(() => {
      expect(markPaidSpy).toHaveBeenCalledWith('pay-2', { paymentMethod: 'CASH' })
      expect(screen.getByText('Pago')).toBeInTheDocument()
    })
  })

  it('permite agendar série recorrente inline na aba Treinos & Notas sugerindo a frequência da anamnese', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    const createdItem = {
      id: 'session-rec-1',
      studentId: detail.id,
      studentFullName: detail.fullName,
      studentPhone: detail.phone,
      instructorId: 'user-inst-1',
      instructorName: 'Camila Souza',
      recurrenceGroupId: 'group-1',
      sessionDate: '2026-12-22',
      startTime: '08:00:00',
      endTime: '09:00:00',
      status: 'SCHEDULED' as const,
      notes: null,
      checkedInAt: null,
      createdByName: 'Personal MK',
      createdAt: '2026-12-21T10:00:00Z',
      updatedAt: '2026-12-21T10:00:00Z',
    }
    const recurringSpy = vi
      .spyOn(scheduleService, 'createRecurringTrainingSessions')
      .mockResolvedValue({
        recurrenceGroupId: 'group-1',
        createdCount: 16,
        skippedCount: 0,
        skippedDates: [],
        sessions: [createdItem],
      })
    vi.spyOn(scheduleService, 'fetchStudentAttendance')
      .mockResolvedValueOnce({
        scheduledCount: 0,
        completedCount: 0,
        missedCount: 0,
        canceledCount: 0,
        attendanceRatePercent: 0,
        sessions: [],
      })
      .mockResolvedValueOnce({
        scheduledCount: 1,
        completedCount: 0,
        missedCount: 0,
        canceledCount: 0,
        attendanceRatePercent: 0,
        sessions: [createdItem],
      })

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /treinos & notas/i }))
    await user.click(screen.getByRole('button', { name: /agendar sessão/i }))
    await user.click(screen.getByLabelText(/repetir semanalmente/i))

    expect(screen.getByText(/sugestão da anamnese/i)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(/semanas/i), '4')
    await user.click(screen.getByRole('button', { name: /agendar série/i }))

    await waitFor(() => {
      expect(recurringSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          studentId: detail.id,
          weeks: 4,
          skipConflicts: true,
        }),
      )
      expect(screen.getByText('Recorrente')).toBeInTheDocument()
    })
  })

  it('permite configurar e salvar o plano mensal padrão na aba Financeiro', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    const planSpy = vi
      .spyOn(studentService, 'updateStudentBillingPlan')
      .mockResolvedValue({
        ...detail,
        planName: 'Plano Hipertrofia 3x',
        monthlyFeeCents: 42000,
        billingDueDay: 15,
      })

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /financeiro/i }))
    await user.click(screen.getByRole('button', { name: /configurar plano/i }))

    await user.type(screen.getByLabelText(/nome do plano/i), 'Plano Hipertrofia 3x')
    await user.type(screen.getByLabelText(/valor mensal \(r\$\)/i), '420,00')
    const dueDayInput = screen.getByLabelText(/dia de vencimento/i)
    await user.clear(dueDayInput)
    await user.type(dueDayInput, '15')
    await user.click(screen.getByRole('button', { name: /salvar plano/i }))

    await waitFor(() => {
      expect(planSpy).toHaveBeenCalledWith(detail.id, {
        planName: 'Plano Hipertrofia 3x',
        monthlyFeeCents: 42000,
        billingDueDay: 15,
      })
      expect(screen.getAllByText(/Plano Hipertrofia 3x/).length).toBeGreaterThanOrEqual(1)
    })
  })

  it('exibe a seção de ficha de treino estruturada na aba Treinos & Notas', async () => {
    const detail = makeStudentDetail()
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])
    vi.spyOn(workoutService, 'fetchStudentWorkouts').mockResolvedValue([
      {
        id: 'plan-a',
        studentId: detail.id,
        divisionLabel: 'A',
        title: 'Inferiores',
        goalNotes: null,
        active: true,
        displayOrder: 0,
        createdByName: 'Personal MK',
        createdAt: '2026-12-10T10:00:00Z',
        updatedAt: '2026-12-10T10:00:00Z',
        exercises: [
          {
            id: 'ex-1',
            exerciseOrder: 0,
            name: 'Leg press 45°',
            muscleGroup: 'Quadríceps',
            setsCount: 4,
            repsTarget: '10-12',
            targetLoadKg: 120,
            restSeconds: 90,
            notes: null,
            latestLoadKg: 120,
            latestPerformedDate: '2026-12-18',
            previousLoadKg: null,
            loadDeltaKg: null,
            logsCount: 1,
          },
        ],
      },
    ])

    const user = userEvent.setup()
    renderDetail(detail.id)

    await screen.findByText('Maria Silva')
    await user.click(screen.getByRole('tab', { name: /treinos & notas/i }))

    expect(await screen.findByText('Ficha de Treino Estruturada')).toBeInTheDocument()
    expect(screen.getByText('Treino A — Inferiores')).toBeInTheDocument()
    expect(screen.getByText('Leg press 45°')).toBeInTheDocument()
  })

  it('exibe alerta de reavaliação vencida para aluno ATIVO e abre formulário de reavaliação', async () => {
    const oldDate = new Date(Date.now() - 80 * 86_400_000).toISOString()
    const base = makeStudentDetail()
    const detail: StudentDetail = {
      ...base,
      status: 'ACTIVE',
      latestAnamnesis: {
        ...base.latestAnamnesis!,
        createdAt: oldDate,
        updatedAt: oldDate,
      },
    }
    vi.spyOn(studentService, 'fetchStudentDetail').mockResolvedValue(detail)
    vi.spyOn(studentService, 'fetchStudentAnamnesisHistory').mockResolvedValue([
      makeHistoryItem(detail),
    ])

    const user = userEvent.setup()
    renderDetail(detail.id)

    expect(await screen.findByText(/reavaliação física vencida/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /registrar reavaliação/i }))
    expect(screen.getByLabelText(/novo peso \(kg\)/i)).toBeInTheDocument()
  })
})
