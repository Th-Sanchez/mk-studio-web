import type { Page, Route } from '@playwright/test'
import {
  createDefaultRegistrationPayload,
  type AnamnesisHistoryItem,
  type CreateReassessmentPayload,
  type PublicRegistrationPayload,
  type StudentDetail,
  type StudentListItem,
  type StudentStatus,
  type TrainingNoteItem,
  type TrainingNotePayload,
  type UpdateAssessmentPayload,
  type UpdateStudentBillingPlanPayload,
  type UpdateStudentPayload,
} from '../src/types/anamnesis'

type UserRole = 'ADMIN' | 'INSTRUCTOR'

interface TeamUser {
  id: string
  name: string
  email: string
  role: UserRole
  active: boolean
  createdAt: string
}

interface CreateTeamUserPayload {
  name: string
  email: string
  password: string
  role: UserRole
}

interface UpdateTeamUserPayload {
  role?: UserRole
  active?: boolean
}

type TrainingSessionStatus = 'SCHEDULED' | 'COMPLETED' | 'MISSED' | 'CANCELED'

interface TrainingSessionItem {
  id: string
  studentId: string
  studentFullName: string
  studentPhone: string
  instructorId: string | null
  instructorName: string | null
  recurrenceGroupId: string | null
  sessionDate: string
  startTime: string
  endTime: string
  status: TrainingSessionStatus
  notes: string | null
  checkedInAt: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
}

interface StudentAttendanceSummary {
  scheduledCount: number
  completedCount: number
  missedCount: number
  canceledCount: number
  attendanceRatePercent: number
  sessions: TrainingSessionItem[]
}

interface CreateTrainingSessionPayload {
  studentId: string
  instructorId?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  notes?: string | null
}

interface CreateRecurringSessionsPayload {
  studentId: string
  instructorId?: string | null
  startDate: string
  daysOfWeek: string[]
  weeks: number
  startTime: string
  endTime: string
  skipConflicts?: boolean
  notes?: string | null
}

interface UpdateTrainingSessionPayload {
  instructorId?: string | null
  sessionDate: string
  startTime: string
  endTime: string
  notes?: string | null
}

interface UpdateAttendancePayload {
  status: TrainingSessionStatus
  notes?: string | null
}

type PaymentStatus = 'PENDING' | 'PAID' | 'CANCELED'
type PaymentMethod =
  | 'PIX'
  | 'CASH'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'BANK_TRANSFER'
  | 'OTHER'

interface PaymentItem {
  id: string
  studentId: string
  studentFullName: string
  studentPhone: string
  description: string
  referenceMonth: string
  amountCents: number
  dueDate: string
  status: PaymentStatus
  overdue: boolean
  paymentMethod: PaymentMethod | null
  paidAt: string | null
  notes: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
  pixTxid?: string | null
  pixCopyPaste?: string | null
  pixQrCodeDataUrl?: string | null
}

interface MonthlyBillingSummary {
  referenceMonth: string
  totalCount: number
  paidCount: number
  pendingCount: number
  overdueCount: number
  canceledCount: number
  expectedAmountCents: number
  receivedAmountCents: number
  pendingAmountCents: number
  overdueAmountCents: number
  payments: PaymentItem[]
}

interface CreatePaymentPayload {
  studentId: string
  description: string
  referenceMonth: string
  amountCents: number
  dueDate: string
  paymentMethod?: PaymentMethod | null
  notes?: string | null
}

interface MarkPaymentPaidPayload {
  paymentMethod: PaymentMethod
  paidAt?: string | null
  notes?: string | null
}

interface AuditLogMockItem {
  id: string
  action: string
  studentId: string
  anamnesisId: string | null
  actorUserId: string | null
  actorEmail: string
  actorName: string
  actorIp: string | null
  details: string | null
  createdAt: string
}

interface RetentionCandidateMock {
  studentId: string
  fullName: string
  inactivatedAt: string
  daysInactive: number
}

interface RetentionPreviewMock {
  inactiveDays: number
  autoPurgeEnabled: boolean
  batchSize: number
  cutoffDate: string
  eligibleCount: number
  candidates: RetentionCandidateMock[]
}

interface WorkoutExerciseMock {
  id: string
  exerciseOrder: number
  name: string
  muscleGroup: string | null
  setsCount: number
  repsTarget: string
  targetLoadKg: number | null
  restSeconds: number | null
  notes: string | null
  latestLoadKg: number | null
  latestPerformedDate: string | null
  previousLoadKg: number | null
  loadDeltaKg: number | null
  logsCount: number
}

interface WorkoutPlanMock {
  id: string
  studentId: string
  divisionLabel: string
  title: string
  goalNotes: string | null
  active: boolean
  displayOrder: number
  createdByName: string | null
  createdAt: string
  updatedAt: string
  exercises: WorkoutExerciseMock[]
}

interface WorkoutExerciseLogMock {
  id: string
  workoutExerciseId: string
  exerciseName: string
  divisionLabel: string
  performedDate: string
  setsCompleted: number | null
  repsPerformed: string | null
  loadKg: number
  notes: string | null
  recordedByName: string | null
  createdAt: string
}

interface WorkoutExercisePayloadMock {
  id?: string
  name: string
  muscleGroup?: string | null
  setsCount: number
  repsTarget: string
  targetLoadKg?: number | null
  restSeconds?: number | null
  notes?: string | null
}

interface WorkoutPlanPayloadMock {
  divisionLabel: string
  title: string
  goalNotes?: string | null
  active?: boolean
  displayOrder?: number
  exercises: WorkoutExercisePayloadMock[]
}

interface WorkoutExerciseLogPayloadMock {
  performedDate: string
  setsCompleted?: number | null
  repsPerformed?: string | null
  loadKg: number
  notes?: string | null
}

interface EvolutionPhotoMock {
  id: string
  studentId: string
  takenDate: string
  angle: 'FRONT' | 'SIDE' | 'BACK' | 'OTHER'
  notes: string | null
  contentType: string
  sizeBytes: number
  uploadedByName: string | null
  createdAt: string
  signedUrl: string
  signedUrlExpiresAt: string
}

export const MOCK_TERMS = {
  version: 'v1',
  title: 'TERMO DE RESPONSABILIDADE – MK STUDIO',
  paragraphs: [
    'Declaro que todas as informações fornecidas nesta anamnese são verdadeiras e completas.',
  ],
  termsAcceptanceLabel: 'Declaro que li e concordo com as informações acima.',
  lgpdConsentLabel:
    'Autorizo o tratamento dos meus dados pessoais e dados de saúde conforme a LGPD.',
}

const ADMIN_ID = '00000000-0000-0000-0000-000000000001'
const INSTRUCTOR_ID = '00000000-0000-0000-0000-000000000002'

export function makeValidJwt(
  expOffsetSeconds = 3600,
  user: Pick<TeamUser, 'id' | 'email' | 'name' | 'role'> = {
    id: ADMIN_ID,
    email: 'personal@mkstudio.com',
    name: 'Personal MK',
    role: 'ADMIN',
  },
): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      scope: user.role,
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
    }),
  ).toString('base64url')
  return `${header}.${payload}.e2e-signature`
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

function todayLocalIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function currentMonthLocal(): string {
  return todayLocalIso().slice(0, 7)
}

function normalizeTime(raw: string): string {
  return raw.length === 5 ? `${raw}:00` : raw
}

function computeOverdue(status: PaymentStatus, dueDate: string): boolean {
  return status === 'PENDING' && dueDate < todayLocalIso()
}

function buildMonthlySummary(referenceMonth: string, items: PaymentItem[]): MonthlyBillingSummary {
  let receivedAmountCents = 0
  let pendingAmountCents = 0
  let overdueAmountCents = 0
  let paidCount = 0
  let pendingCount = 0
  let overdueCount = 0
  let canceledCount = 0

  for (const item of items) {
    if (item.status === 'PAID') {
      paidCount++
      receivedAmountCents += item.amountCents
    } else if (item.status === 'PENDING') {
      pendingCount++
      pendingAmountCents += item.amountCents
      if (item.overdue) {
        overdueCount++
        overdueAmountCents += item.amountCents
      }
    } else if (item.status === 'CANCELED') {
      canceledCount++
    }
  }

  return {
    referenceMonth,
    totalCount: items.length,
    paidCount,
    pendingCount,
    overdueCount,
    canceledCount,
    expectedAmountCents: receivedAmountCents + pendingAmountCents,
    receivedAmountCents,
    pendingAmountCents,
    overdueAmountCents,
    payments: items,
  }
}

function makeSeedStudent(params: {
  id: string
  anamnesisId: string
  fullName: string
  phone: string
  status: StudentStatus
  healthAlerts: string[]
}): StudentDetail {
  const base = createDefaultRegistrationPayload()
  const now = new Date().toISOString()
  return {
    id: params.id,
    fullName: params.fullName,
    birthDate: '1994-06-15',
    age: 32,
    gender: 'FEMALE',
    phone: params.phone,
    email: `${params.fullName.toLowerCase().replace(/\s+/g, '.')}@exemplo.com`,
    address: {
      zipCode: '12970000',
      street: 'Rua das Flores',
      number: '100',
      complement: null,
      neighborhood: 'Centro',
      city: 'Piracaia',
      state: 'SP',
    },
    emergencyContact: {
      fullName: 'Contato Emergência',
      relationship: 'Cônjuge',
      phone: '1133334444',
    },
    status: params.status,
    createdAt: now,
    updatedAt: now,
    latestAnamnesis: {
      id: params.anamnesisId,
      medicalHistory: base.medicalHistory,
      physicalActivityHistory: base.physicalActivityHistory,
      primaryGoal: 'MUSCLE_HYPERTROPHY',
      primaryGoalOther: null,
      secondaryGoal: null,
      focusBodyArea: 'Inferiores',
      weeklyAvailability: 'Manhãs',
      intendedWeeklyFrequency: 3,
      physicalAssessment: {
        weightKg: 64.5,
        heightCm: 168,
        bodyFatPercentage: 22,
        muscleMassKg: 28,
        bloodPressure: '120/80',
        restingHeartRate: 64,
        professionalNotes: null,
      },
      hasHealthAlerts: params.healthAlerts.length > 0,
      healthAlertsCount: params.healthAlerts.length,
      healthAlerts: params.healthAlerts,
      consent: {
        termsVersion: 'v1',
        termsAccepted: true,
        lgpdConsentAccepted: true,
        signerName: params.fullName,
        signatureImage: 'data:image/png;base64,AAAA',
        signedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    },
  }
}

function toHistoryItem(latest: NonNullable<StudentDetail['latestAnamnesis']>): AnamnesisHistoryItem {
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
  }
}

function jsonResponse(
  route: Route,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: extraHeaders,
    body: JSON.stringify(body),
  })
}

export async function installMockApi(
  page: Page,
  options?: { forceAdminUnauthorized?: boolean; seedOperationalData?: boolean },
): Promise<void> {
  const students = new Map<string, StudentDetail>()
  const anamnesisHistoryByStudent = new Map<string, AnamnesisHistoryItem[]>()
  const trainingNotesByStudent = new Map<string, TrainingNoteItem[]>()
  const workoutsByStudent = new Map<string, WorkoutPlanMock[]>()
  const exerciseLogsById = new Map<string, WorkoutExerciseLogMock[]>()
  const photosByStudent = new Map<string, EvolutionPhotoMock[]>()
  const sessions = new Map<string, TrainingSessionItem>()
  const payments = new Map<string, PaymentItem>()

  const users: TeamUser[] = [
    {
      id: ADMIN_ID,
      name: 'Personal MK',
      email: 'personal@mkstudio.com',
      role: 'ADMIN',
      active: true,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: INSTRUCTOR_ID,
      name: 'Camila Souza',
      email: 'camila@mkstudio.com',
      role: 'INSTRUCTOR',
      active: true,
      createdAt: '2026-11-02T10:00:00Z',
    },
  ]

  if (options?.seedOperationalData) {
    const maria = makeSeedStudent({
      id: '00000000-0000-0000-0000-000000000101',
      anamnesisId: '10000000-0000-0000-0000-000000000101',
      fullName: 'Maria Silva',
      phone: '11987654321',
      status: 'NEW',
      healthAlerts: ['Problema articular: Joelho direito'],
    })
    const pedro = makeSeedStudent({
      id: '00000000-0000-0000-0000-000000000102',
      anamnesisId: '10000000-0000-0000-0000-000000000102',
      fullName: 'Pedro Lima',
      phone: '11977776666',
      status: 'ACTIVE',
      healthAlerts: [],
    })
    students.set(maria.id, maria)
    students.set(pedro.id, pedro)
    anamnesisHistoryByStudent.set(maria.id, [toHistoryItem(maria.latestAnamnesis!)])
    anamnesisHistoryByStudent.set(pedro.id, [toHistoryItem(pedro.latestAnamnesis!)])
  }

  let nextSeq = 1
  let adminPassword = 'senha123'
  const instructorPassword = 'instrutor123'
  let authenticatedSession = false
  let currentAuthUser: TeamUser = users[0]
  let studentPortalAuthenticatedId: string | null = null
  const studioPixSettings = {
    pixKey: 'pix@mkstudio.com.br',
    pixKeyType: 'EMAIL',
    recipientName: 'MK STUDIO PERSONAL TRAINING',
    city: 'PIRACAIA',
    instructions: 'Após realizar o Pix, envie o comprovante ao estúdio.',
  }
  const validStudentOtp = '123456'
  const validStudentMagicTokens = new Set<string>(['e2e-student-magic-token'])
  const csrfToken = 'e2e-csrf-token'
  const validResetTokens = new Set<string>(['e2e-reset-token'])
  const packagesByStudent = new Map<
    string,
    Array<{
      id: string
      studentId: string
      name: string
      totalCredits: number
      remainingCredits: number
      usedCredits: number
      priceCents: number | null
      expiresAt: string | null
      status: 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'CANCELED'
      notes: string | null
      createdByName: string | null
      createdAt: string
    }>
  >()
  const creditTxsByStudent = new Map<
    string,
    Array<{
      id: string
      studentId: string
      packageId: string | null
      packageName: string | null
      sessionId: string | null
      bucket: 'PACKAGE' | 'MAKEUP'
      transactionType:
        | 'PACKAGE_PURCHASE'
        | 'PACKAGE_CANCELED'
        | 'SESSION_CONSUMED'
        | 'SESSION_REFUND'
        | 'MAKEUP_GRANTED'
        | 'MAKEUP_REVERSED'
        | 'MANUAL_CREDIT'
        | 'MANUAL_DEBIT'
      delta: number
      balanceAfter: number
      reason: string | null
      createdByName: string | null
      createdAt: string
    }>
  >()
  const buildCreditsSummary = (studentId: string) => {
    const pkgs = packagesByStudent.get(studentId) ?? []
    const txs = creditTxsByStudent.get(studentId) ?? []
    const activePkgs = pkgs.filter((p) => p.status === 'ACTIVE' && p.remainingCredits > 0)
    const packageCreditsRemaining = activePkgs.reduce((acc, p) => acc + p.remainingCredits, 0)
    const makeupCreditsRemaining = Math.max(
      0,
      txs.filter((t) => t.bucket === 'MAKEUP').reduce((acc, t) => acc + t.delta, 0),
    )
    return {
      studentId,
      packageCreditsRemaining,
      makeupCreditsRemaining,
      totalAvailableCredits: packageCreditsRemaining + makeupCreditsRemaining,
      activePackagesCount: activePkgs.length,
      cancellationNoticeHours: 12,
      packages: pkgs,
      transactions: txs,
    }
  }

  await page.route('https://viacep.com.br/ws/*/json/', (route) =>
    jsonResponse(route, 200, {
      logradouro: 'Rua das Flores',
      bairro: 'Centro',
      localidade: 'Piracaia',
      uf: 'SP',
    }),
  )

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace(/^\/api/, '')
    const method = request.method()

    if (method === 'GET' && path === '/health') {
      return jsonResponse(route, 200, { status: 'UP', service: 'mk-studio-api' })
    }

    if (method === 'GET' && path === '/public/terms/current') {
      return jsonResponse(route, 200, MOCK_TERMS)
    }

    if (method === 'POST' && path === '/public/registrations') {
      const payload = request.postDataJSON() as PublicRegistrationPayload
      const now = new Date().toISOString()
      const studentId = `00000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`
      const anamnesisId = `10000000-0000-0000-0000-${String(nextSeq).padStart(12, '0')}`

      const alerts: string[] = []
      if (payload.medicalHistory.currentConditions.jointProblem.answer) {
        alerts.push('Problema articular')
      }
      if (payload.medicalHistory.medicationsAndCare.usesMedication) {
        alerts.push('Usa medicamento')
      }

      const detail: StudentDetail = {
        id: studentId,
        fullName: payload.personalData.fullName.trim(),
        birthDate: payload.personalData.birthDate,
        age: 31,
        gender: payload.personalData.gender,
        phone: digitsOnly(payload.personalData.phone),
        email: payload.personalData.email,
        address: {
          ...payload.personalData.address,
          zipCode: digitsOnly(payload.personalData.address.zipCode),
        },
        emergencyContact: {
          ...payload.emergencyContact,
          phone: digitsOnly(payload.emergencyContact.phone),
        },
        status: 'NEW',
        createdAt: now,
        updatedAt: now,
        latestAnamnesis: {
          id: anamnesisId,
          medicalHistory: payload.medicalHistory,
          physicalActivityHistory: payload.physicalActivityHistory,
          primaryGoal: payload.goalsAndExpectations.primaryGoal,
          primaryGoalOther: payload.goalsAndExpectations.primaryGoalOther,
          secondaryGoal: payload.goalsAndExpectations.secondaryGoal,
          focusBodyArea: payload.goalsAndExpectations.focusBodyArea,
          weeklyAvailability: payload.goalsAndExpectations.weeklyAvailability,
          intendedWeeklyFrequency: payload.goalsAndExpectations.intendedWeeklyFrequency,
          physicalAssessment: {
            ...payload.physicalAssessment,
            professionalNotes: null,
          },
          hasHealthAlerts: alerts.length > 0,
          healthAlertsCount: alerts.length,
          healthAlerts: alerts,
          consent: {
            termsVersion: payload.consent.termsVersion,
            termsAccepted: payload.consent.termsAccepted,
            lgpdConsentAccepted: payload.consent.lgpdConsentAccepted,
            signerName: payload.consent.signerName,
            signatureImage: payload.consent.signatureImage,
            signedAt: now,
          },
          createdAt: now,
          updatedAt: now,
        },
      }

      students.set(studentId, detail)
      anamnesisHistoryByStudent.set(studentId, [toHistoryItem(detail.latestAnamnesis!)])
      return jsonResponse(route, 201, {
        studentId,
        anamnesisId,
        fullName: detail.fullName,
        status: detail.status,
        signedAt: now,
      })
    }

    if (method === 'POST' && path === '/auth/login') {
      const { email, password } = request.postDataJSON() as { email: string; password: string }
      const adminUser = users.find((u) => u.email === 'personal@mkstudio.com')!
      const instructorUser = users.find((u) => u.email === 'camila@mkstudio.com')!

      if (email === adminUser.email && password === adminPassword) {
        authenticatedSession = true
        currentAuthUser = adminUser
      } else if (email === instructorUser.email && password === instructorPassword) {
        authenticatedSession = true
        currentAuthUser = instructorUser
      } else {
        return jsonResponse(route, 401, {
          status: 401,
          message: 'E-mail ou senha inválidos.',
        })
      }

      return jsonResponse(
        route,
        200,
        {
          accessToken: makeValidJwt(3600, currentAuthUser),
          tokenType: 'Bearer',
          expiresIn: 900,
          user: {
            id: currentAuthUser.id,
            name: currentAuthUser.name,
            email: currentAuthUser.email,
            role: currentAuthUser.role,
          },
        },
        {
          'Set-Cookie': `mk_csrf_token=${csrfToken}; Path=/`,
        },
      )
    }

    if (method === 'POST' && path === '/auth/refresh') {
      if (!authenticatedSession || options?.forceAdminUnauthorized) {
        return jsonResponse(route, 401, { status: 401, message: 'Sessão expirada.' })
      }
      return jsonResponse(
        route,
        200,
        {
          accessToken: makeValidJwt(3600, currentAuthUser),
          tokenType: 'Bearer',
          expiresIn: 900,
          user: {
            id: currentAuthUser.id,
            name: currentAuthUser.name,
            email: currentAuthUser.email,
            role: currentAuthUser.role,
          },
        },
        {
          'Set-Cookie': `mk_csrf_token=${csrfToken}; Path=/`,
        },
      )
    }

    if (method === 'POST' && path === '/auth/logout') {
      authenticatedSession = false
      return jsonResponse(route, 200, { message: 'Sessão encerrada com sucesso.' })
    }

    if (method === 'GET' && path === '/auth/me') {
      if (!authenticatedSession || options?.forceAdminUnauthorized) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autorizado.' })
      }
      return jsonResponse(route, 200, {
        id: currentAuthUser.id,
        name: currentAuthUser.name,
        email: currentAuthUser.email,
        role: currentAuthUser.role,
      })
    }

    if (method === 'POST' && path === '/auth/forgot-password') {
      validResetTokens.add('e2e-reset-token')
      return jsonResponse(route, 200, {
        message: 'Se o e-mail estiver cadastrado, enviaremos as instruções para redefinição de senha.',
      })
    }

    if (method === 'POST' && path === '/auth/reset-password') {
      const { token, newPassword } = request.postDataJSON() as {
        token: string
        newPassword: string
      }
      if (!validResetTokens.has(token)) {
        return jsonResponse(route, 400, {
          status: 400,
          message: 'Link de recuperação inválido ou expirado.',
        })
      }
      adminPassword = newPassword
      validResetTokens.delete(token)
      return jsonResponse(route, 200, {
        message: 'Senha redefinida com sucesso. Faça login com sua nova senha.',
      })
    }

    if (method === 'POST' && path === '/auth/change-password') {
      if (options?.forceAdminUnauthorized || !authenticatedSession) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autorizado.' })
      }
      if (request.headers()['x-xsrf-token'] !== csrfToken) {
        return jsonResponse(route, 403, { status: 403, message: 'Falha na validação CSRF.' })
      }
      const { currentPassword, newPassword } = request.postDataJSON() as {
        currentPassword: string
        newPassword: string
      }
      if (currentPassword !== adminPassword) {
        return jsonResponse(route, 400, { status: 400, message: 'Senha atual incorreta.' })
      }
      adminPassword = newPassword
      return jsonResponse(route, 200, { message: 'Senha alterada com sucesso.' })
    }

    if (path.startsWith('/admin/')) {
      if (options?.forceAdminUnauthorized || !authenticatedSession) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autorizado.' })
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        if (request.headers()['x-xsrf-token'] !== csrfToken) {
          return jsonResponse(route, 403, { status: 403, message: 'Falha na validação CSRF.' })
        }
      }

      // --- Equipe (/admin/users) — ADMIN only ---
      if (path === '/admin/users') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        if (method === 'GET') {
          return jsonResponse(route, 200, users)
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as CreateTeamUserPayload
          const created: TeamUser = {
            id: `00000000-0000-0000-0000-${String(1000 + nextSeq++).padStart(12, '0')}`,
            name: body.name.trim(),
            email: body.email.trim().toLowerCase(),
            role: body.role,
            active: true,
            createdAt: new Date().toISOString(),
          }
          users.push(created)
          return jsonResponse(route, 201, created)
        }
      }

      const userItemMatch = /^\/admin\/users\/([^/]+)$/.exec(path)
      if (userItemMatch && method === 'PATCH') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const target = users.find((u) => u.id === userItemMatch[1])
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Usuário não encontrado.' })
        }
        const body = request.postDataJSON() as UpdateTeamUserPayload
        if (body.role !== undefined) target.role = body.role
        if (body.active !== undefined) target.active = body.active
        return jsonResponse(route, 200, target)
      }

      // --- Governança LGPD (/admin/audit-logs, /admin/retention/**) ---
      if (path === '/admin/audit-logs' && method === 'GET') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const studentId = url.searchParams.get('studentId')
        const actionFilter = url.searchParams.get('action')
        const pageParam = Number(url.searchParams.get('page') ?? '0')
        const sizeParam = Number(url.searchParams.get('size') ?? '20')
        const allLogs: AuditLogMockItem[] = Array.from(students.values()).map((s, idx) => ({
          id: `90000000-0000-0000-0000-${String(idx + 1).padStart(12, '0')}`,
          action: 'STUDENT_VIEWED',
          studentId: s.id,
          anamnesisId: s.latestAnamnesis?.id ?? null,
          actorUserId: currentAuthUser.id,
          actorEmail: currentAuthUser.email,
          actorName: currentAuthUser.name,
          actorIp: '127.0.0.1',
          details: 'Acesso registrado na simulação E2E',
          createdAt: s.updatedAt,
        }))
        const filtered = allLogs
          .filter((log) => !studentId || log.studentId === studentId)
          .filter((log) => !actionFilter || log.action === actionFilter)
        const start = pageParam * sizeParam
        const content = filtered.slice(start, start + sizeParam)
        return jsonResponse(route, 200, {
          content,
          page: pageParam,
          size: sizeParam,
          totalElements: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / sizeParam)),
        })
      }

      if (path === '/admin/retention/preview' && method === 'GET') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const cutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()
        const preview: RetentionPreviewMock = {
          inactiveDays: 365,
          autoPurgeEnabled: false,
          batchSize: 50,
          cutoffDate: cutoff,
          eligibleCount: 0,
          candidates: [],
        }
        return jsonResponse(route, 200, preview)
      }

      if (path === '/admin/retention/execute' && method === 'POST') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const dryRun = (url.searchParams.get('dryRun') ?? 'true') !== 'false'
        const cutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()
        return jsonResponse(route, 200, {
          dryRun,
          inactiveDays: 365,
          cutoffDate: cutoff,
          eligibleCount: 0,
          purgedCount: 0,
          purgedStudentIds: [],
          executedAt: new Date().toISOString(),
        })
      }

      // --- Lembretes automáticos & Risco de evasão (/admin/reminders/**) ---
      if (path === '/admin/reminders/churn-risk' && method === 'GET') {
        const days = Number(url.searchParams.get('days') ?? '14')
        const firstStudent = Array.from(students.values()).find((s) => s.status === 'ACTIVE')
        const riskList =
          firstStudent && days <= 18
            ? [
                {
                  studentId: firstStudent.id,
                  fullName: firstStudent.fullName,
                  phone: firstStudent.phone,
                  lastCompletedSessionDate: new Date(Date.now() - 18 * 86_400_000)
                    .toISOString()
                    .slice(0, 10),
                  daysWithoutAttendance: 18,
                  hasUpcomingSession: false,
                  communicationsOptIn: firstStudent.communicationsOptIn ?? true,
                },
              ]
            : []
        return jsonResponse(route, 200, riskList)
      }

      if (path === '/admin/reminders/dispatches' && method === 'GET') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const pageParam = Number(url.searchParams.get('page') ?? '0')
        const sizeParam = Number(url.searchParams.get('size') ?? '20')
        return jsonResponse(route, 200, {
          content: [],
          page: pageParam,
          size: sizeParam,
          totalElements: 0,
          totalPages: 0,
        })
      }

      if (path === '/admin/reminders/run' && method === 'POST') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const dryRun = (url.searchParams.get('dryRun') ?? 'true') !== 'false'
        return jsonResponse(route, 200, {
          dryRun,
          referenceDate: new Date().toISOString().slice(0, 10),
          sentCount: 1,
          skippedOptOutCount: 0,
          skippedDuplicateCount: 0,
          failedCount: 0,
          churnRiskCount: 1,
        })
      }

      // --- Relatórios gerenciais (/admin/reports/**) — ADMIN only ---
      if (path.startsWith('/admin/reports/')) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        if (path === '/admin/reports/overview' && method === 'GET') {
          const monthsCount = Math.min(24, Math.max(1, Number(url.searchParams.get('months') ?? '6') || 6))
          const now = new Date()
          const series: Array<{
            month: string
            expectedCents: number
            receivedCents: number
            overdueCents: number
            delinquencyRatePercent: number
            newStudentsCount: number
            churnedStudentsCount: number
            activeBaseEstimate: number
            churnRatePercent: number
            retentionRatePercent: number
            completedSessionsCount: number
            missedSessionsCount: number
          }> = []
          for (let i = monthsCount - 1; i >= 0; i--) {
            const dt = new Date(now.getFullYear(), now.getMonth() - i, 1)
            const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
            series.push({
              month: ym,
              expectedCents: 100000,
              receivedCents: 80000,
              overdueCents: 10000,
              delinquencyRatePercent: 10.0,
              newStudentsCount: 1,
              churnedStudentsCount: 0,
              activeBaseEstimate: 5,
              churnRatePercent: 0.0,
              retentionRatePercent: 100.0,
              completedSessionsCount: 12,
              missedSessionsCount: 1,
            })
          }
          const heatmap: Array<{
            dayOfWeek: number
            dayLabel: string
            hour: number
            sessionCount: number
            completedCount: number
            intensityPercent: number
          }> = []
          const dayShort = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
          for (let d = 1; d <= 7; d++) {
            for (let h = 6; h <= 21; h++) {
              const isPeak = d === 1 && h === 8
              heatmap.push({
                dayOfWeek: d,
                dayLabel: dayShort[d - 1],
                hour: h,
                sessionCount: isPeak ? 4 : 0,
                completedCount: isPeak ? 3 : 0,
                intensityPercent: isPeak ? 100 : 0,
              })
            }
          }
          return jsonResponse(route, 200, {
            fromMonth: series[0].month,
            toMonth: series[series.length - 1].month,
            monthsCount,
            generatedAt: now.toISOString(),
            summary: {
              totalExpectedCents: monthsCount * 100000,
              totalReceivedCents: monthsCount * 80000,
              totalPendingCents: monthsCount * 20000,
              totalOverdueCents: monthsCount * 10000,
              collectionRatePercent: 80.0,
              delinquencyRatePercent: 10.0,
              activeStudentsNow: 5,
              newStudentsInPeriod: monthsCount,
              churnedStudentsInPeriod: 0,
              averageRetentionRatePercent: 100.0,
              totalSessionsInPeriod: monthsCount * 13,
              completedSessionsInPeriod: monthsCount * 12,
              attendanceRatePercent: 92.3,
              peakDayLabel: 'Segunda',
              peakHourSlot: '08:00–09:00',
            },
            monthlySeries: series,
            maxCellSessions: 4,
            occupancyHeatmap: heatmap,
          })
        }
        if (path === '/admin/reports/export.csv' && method === 'GET') {
          return route.fulfill({
            status: 200,
            headers: {
              'Content-Type': 'text/csv; charset=UTF-8',
              'Content-Disposition': 'attachment; filename="relatorio-gerencial.csv"',
              'Access-Control-Expose-Headers': 'Content-Disposition',
            },
            body: '\uFEFFMK STUDIO — RELATORIO GERENCIAL\n',
          })
        }
        if (path === '/admin/reports/export.pdf' && method === 'GET') {
          return route.fulfill({
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': 'attachment; filename="relatorio-gerencial.pdf"',
              'Access-Control-Expose-Headers': 'Content-Disposition',
            },
            body: Buffer.from('%PDF-1.4\n%%EOF'),
          })
        }
      }

      // --- Repasses e fechamento mensal (/admin/payouts/**) — ADMIN only ---
      if (path.startsWith('/admin/payouts/')) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        if (path === '/admin/payouts/monthly' && method === 'GET') {
          const month = url.searchParams.get('month') || new Date().toISOString().slice(0, 7)
          return jsonResponse(route, 200, {
            referenceMonth: month,
            totalCompletedSessions: 0,
            totalPayoutCents: 0,
            closedCount: 0,
            paidCount: 0,
            instructors: users.map((u) => ({
              instructorId: u.id,
              instructorName: u.name,
              instructorEmail: u.email,
              role: u.role,
              active: u.active,
              payoutModel: 'NONE',
              payoutFixedCents: null,
              payoutPercentage: null,
              completedSessionsCount: 0,
              ignoredSessionsCount: 0,
              baseRevenueCents: 0,
              totalPayoutCents: 0,
              closing: null,
              sessions: [],
            })),
          })
        }
        const ruleMatch = /^\/admin\/payouts\/instructors\/([^/]+)\/rule$/.exec(path)
        if (ruleMatch && method === 'PUT') {
          const target = users.find((u) => u.id === ruleMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Profissional não encontrado.' })
          }
          const body = request.postDataJSON() as Record<string, unknown>
          return jsonResponse(route, 200, { ...target, ...body })
        }
        if (path === '/admin/payouts/closings' && method === 'POST') {
          const body = request.postDataJSON() as { instructorId: string; referenceMonth: string; notes?: string | null }
          const target = users.find((u) => u.id === body.instructorId)
          return jsonResponse(route, 201, {
            id: `96000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            instructorId: body.instructorId,
            instructorName: target?.name ?? 'Instrutor',
            referenceMonth: body.referenceMonth,
            payoutModel: 'NONE',
            payoutFixedCents: null,
            payoutPercentage: null,
            completedSessionsCount: 0,
            baseRevenueCents: 0,
            totalPayoutCents: 0,
            status: 'CLOSED',
            notes: body.notes ?? null,
            closedByName: currentAuthUser.name,
            closedByEmail: currentAuthUser.email,
            closedAt: new Date().toISOString(),
            paidAt: null,
            paidByName: null,
          })
        }
        if (/^\/admin\/payouts\/closings\/[^/]+\/pay$/.test(path) && method === 'PATCH') {
          return jsonResponse(route, 200, { status: 'PAID', paidAt: new Date().toISOString(), paidByName: currentAuthUser.name })
        }
        if (/^\/admin\/payouts\/closings\/[^/]+$/.test(path) && method === 'DELETE') {
          return route.fulfill({ status: 204, body: '' })
        }
        if (/\/export\.csv$/.test(path) && method === 'GET') {
          return route.fulfill({
            status: 200,
            headers: {
              'Content-Type': 'text/csv; charset=UTF-8',
              'Content-Disposition': 'attachment; filename="repasse.csv"',
            },
            body: '\uFEFFMK STUDIO — DEMONSTRATIVO DE REPASSE\n',
          })
        }
        if (/\/export\.pdf$/.test(path) && method === 'GET') {
          return route.fulfill({
            status: 200,
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': 'attachment; filename="repasse.pdf"',
            },
            body: Buffer.from('%PDF-1.4\n%%EOF'),
          })
        }
      }

      // --- Configurações do Estúdio & Catálogo de Planos (/admin/settings/**) — ADMIN only ---
      if (path === '/admin/settings' || path.startsWith('/admin/settings/')) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        if (path === '/admin/settings' && method === 'GET') {
          return jsonResponse(route, 200, {
            studioName: 'MK Studio Personal Training',
            openingTime: '06:00:00',
            closingTime: '21:00:00',
            defaultSessionDurationMinutes: 60,
            operatingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
            cancellationNoticeHours: 12,
            reassessmentDueDays: 60,
            timezone: 'America/Sao_Paulo',
            updatedAt: new Date().toISOString(),
          })
        }
        if (path === '/admin/settings' && method === 'PUT') {
          const body = request.postDataJSON() as Record<string, unknown>
          return jsonResponse(route, 200, {
            ...body,
            timezone: 'America/Sao_Paulo',
            updatedAt: new Date().toISOString(),
          })
        }
        if (path === '/admin/settings/plans' && method === 'GET') {
          return jsonResponse(route, 200, [])
        }
        if (path === '/admin/settings/plans' && method === 'POST') {
          const body = request.postDataJSON() as Record<string, unknown>
          return jsonResponse(route, 201, {
            id: `97000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            active: true,
            displayOrder: 0,
            ...body,
            createdAt: new Date().toISOString(),
          })
        }
        if (/^\/admin\/settings\/plans\/[^/]+$/.test(path) && method === 'PUT') {
          const id = path.split('/').pop()
          const body = request.postDataJSON() as Record<string, unknown>
          return jsonResponse(route, 200, { id, ...body, createdAt: new Date().toISOString() })
        }
        if (/^\/admin\/settings\/plans\/[^/]+$/.test(path) && method === 'DELETE') {
          return route.fulfill({ status: 204, body: '' })
        }
      }

      // --- Agenda (/admin/sessions/**) ---
      if (path === '/admin/sessions') {
        if (method === 'GET') {
          const from = url.searchParams.get('from')
          const to = url.searchParams.get('to')
          const studentId = url.searchParams.get('studentId')
          const status = url.searchParams.get('status') as TrainingSessionStatus | null
          const list = Array.from(sessions.values())
            .filter((s) => !from || s.sessionDate >= from)
            .filter((s) => !to || s.sessionDate <= to)
            .filter((s) => !studentId || s.studentId === studentId)
            .filter((s) => !status || s.status === status)
            .sort((a, b) => {
              const byDate = a.sessionDate.localeCompare(b.sessionDate)
              return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
            })
          return jsonResponse(route, 200, list)
        }
        if (method === 'POST') {
          if (currentAuthUser.role !== 'ADMIN') {
            return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
          }
          const body = request.postDataJSON() as CreateTrainingSessionPayload
          const student = students.get(body.studentId)
          if (!student) {
            return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
          }
          const instructor = body.instructorId
            ? users.find((u) => u.id === body.instructorId) ?? null
            : null
          const now = new Date().toISOString()
          const created: TrainingSessionItem = {
            id: `40000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId: student.id,
            studentFullName: student.fullName,
            studentPhone: student.phone,
            instructorId: instructor?.id ?? null,
            instructorName: instructor?.name ?? null,
            recurrenceGroupId: null,
            sessionDate: body.sessionDate,
            startTime: normalizeTime(body.startTime),
            endTime: normalizeTime(body.endTime),
            status: 'SCHEDULED',
            notes: body.notes ?? null,
            checkedInAt: null,
            createdByName: currentAuthUser.name,
            createdAt: now,
            updatedAt: now,
          }
          sessions.set(created.id, created)
          return jsonResponse(route, 201, created)
        }
      }

      if (method === 'POST' && path === '/admin/sessions/recurring') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const body = request.postDataJSON() as CreateRecurringSessionsPayload
        const student = students.get(body.studentId)
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const instructor = body.instructorId
          ? users.find((u) => u.id === body.instructorId) ?? null
          : null
        const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
        const [y, m, d] = body.startDate.split('-').map(Number)
        const start = new Date(y, m - 1, d)
        const totalDays = body.weeks * 7
        const groupId = `60000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`
        const created: TrainingSessionItem[] = []
        const skippedDates: string[] = []
        const startTimeNorm = normalizeTime(body.startTime)
        const endTimeNorm = normalizeTime(body.endTime)
        const now = new Date().toISOString()

        for (let i = 0; i < totalDays; i++) {
          const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
          if (!body.daysOfWeek.includes(dayNames[dt.getDay()])) continue
          const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
          const hasConflict = Array.from(sessions.values()).some(
            (s) =>
              s.studentId === student.id &&
              s.sessionDate === iso &&
              s.status !== 'CANCELED' &&
              s.startTime < endTimeNorm &&
              s.endTime > startTimeNorm,
          )
          if (hasConflict) {
            skippedDates.push(iso)
            continue
          }
          const item: TrainingSessionItem = {
            id: `40000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId: student.id,
            studentFullName: student.fullName,
            studentPhone: student.phone,
            instructorId: instructor?.id ?? null,
            instructorName: instructor?.name ?? null,
            recurrenceGroupId: groupId,
            sessionDate: iso,
            startTime: startTimeNorm,
            endTime: endTimeNorm,
            status: 'SCHEDULED',
            notes: body.notes ?? null,
            checkedInAt: null,
            createdByName: currentAuthUser.name,
            createdAt: now,
            updatedAt: now,
          }
          sessions.set(item.id, item)
          created.push(item)
        }
        if (skippedDates.length > 0 && !body.skipConflicts) {
          for (const item of created) sessions.delete(item.id)
          return jsonResponse(route, 409, {
            status: 409,
            message: `Conflito de horário nas datas: ${skippedDates.join(', ')}.`,
          })
        }
        return jsonResponse(route, 201, {
          recurrenceGroupId: groupId,
          createdCount: created.length,
          skippedCount: skippedDates.length,
          skippedDates,
          sessions: created,
        })
      }

      const cancelFutureMatch = /^\/admin\/sessions\/([^/]+)\/cancel-future$/.exec(path)
      if (method === 'POST' && cancelFutureMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const pivot = sessions.get(cancelFutureMatch[1])
        if (!pivot) {
          return jsonResponse(route, 404, { status: 404, message: 'Sessão não encontrada.' })
        }
        const targets = pivot.recurrenceGroupId
          ? Array.from(sessions.values()).filter(
              (s) =>
                s.recurrenceGroupId === pivot.recurrenceGroupId &&
                s.sessionDate >= pivot.sessionDate &&
                (s.status === 'SCHEDULED' || (s.id === pivot.id && s.status !== 'COMPLETED')),
            )
          : pivot.status !== 'COMPLETED'
            ? [pivot]
            : []
        const now = new Date().toISOString()
        const updated = targets.map((s) => {
          const next: TrainingSessionItem = { ...s, status: 'CANCELED', checkedInAt: null, updatedAt: now }
          sessions.set(s.id, next)
          return next
        })
        return jsonResponse(route, 200, {
          recurrenceGroupId: pivot.recurrenceGroupId,
          canceledCount: updated.length,
          sessions: updated,
        })
      }

      const studentSessionsMatch = /^\/admin\/sessions\/students\/([^/]+)$/.exec(path)
      if (method === 'GET' && studentSessionsMatch) {
        const list = Array.from(sessions.values())
          .filter((s) => s.studentId === studentSessionsMatch[1])
          .sort((a, b) => {
            const byDate = b.sessionDate.localeCompare(a.sessionDate)
            return byDate !== 0 ? byDate : b.startTime.localeCompare(a.startTime)
          })
        let scheduledCount = 0
        let completedCount = 0
        let missedCount = 0
        let canceledCount = 0
        for (const s of list) {
          if (s.status === 'SCHEDULED') scheduledCount++
          else if (s.status === 'COMPLETED') completedCount++
          else if (s.status === 'MISSED') missedCount++
          else if (s.status === 'CANCELED') canceledCount++
        }
        const denom = completedCount + missedCount
        const attendanceRatePercent =
          denom === 0 ? 0 : Math.round((completedCount * 1000) / denom) / 10
        const summary: StudentAttendanceSummary = {
          scheduledCount,
          completedCount,
          missedCount,
          canceledCount,
          attendanceRatePercent,
          sessions: list,
        }
        return jsonResponse(route, 200, summary)
      }

      const attendanceMatch = /^\/admin\/sessions\/([^/]+)\/attendance$/.exec(path)
      if (method === 'PATCH' && attendanceMatch) {
        const target = sessions.get(attendanceMatch[1])
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Sessão não encontrada.' })
        }
        const body = request.postDataJSON() as UpdateAttendancePayload
        const now = new Date().toISOString()
        const updated: TrainingSessionItem = {
          ...target,
          status: body.status,
          notes: body.notes !== undefined ? body.notes : target.notes,
          checkedInAt: body.status === 'COMPLETED' ? now : target.checkedInAt,
          updatedAt: now,
        }
        sessions.set(updated.id, updated)
        if (target.status !== 'COMPLETED' && body.status === 'COMPLETED') {
          const pkgs = packagesByStudent.get(target.studentId) ?? []
          const activePkg = pkgs.find((p) => p.status === 'ACTIVE' && p.remainingCredits > 0)
          if (activePkg) {
            activePkg.remainingCredits -= 1
            activePkg.usedCredits += 1
            if (activePkg.remainingCredits === 0) activePkg.status = 'EXHAUSTED'
            const txs = creditTxsByStudent.get(target.studentId) ?? []
            const summary = buildCreditsSummary(target.studentId)
            creditTxsByStudent.set(target.studentId, [
              {
                id: `95000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
                studentId: target.studentId,
                packageId: activePkg.id,
                packageName: activePkg.name,
                sessionId: target.id,
                bucket: 'PACKAGE',
                transactionType: 'SESSION_CONSUMED',
                delta: -1,
                balanceAfter: summary.totalAvailableCredits,
                reason: `Baixa de aula do pacote ${activePkg.name}`,
                createdByName: currentAuthUser.name,
                createdAt: now,
              },
              ...txs,
            ])
          }
        }
        return jsonResponse(route, 200, updated)
      }

      const sessionItemMatch = /^\/admin\/sessions\/([^/]+)$/.exec(path)
      if (sessionItemMatch) {
        const target = sessions.get(sessionItemMatch[1])
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Sessão não encontrada.' })
        }
        if (method === 'PUT') {
          if (currentAuthUser.role !== 'ADMIN') {
            return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
          }
          const body = request.postDataJSON() as UpdateTrainingSessionPayload
          const instructor = body.instructorId
            ? users.find((u) => u.id === body.instructorId) ?? null
            : null
          const updated: TrainingSessionItem = {
            ...target,
            instructorId: instructor?.id ?? null,
            instructorName: instructor?.name ?? null,
            recurrenceGroupId: null,
            sessionDate: body.sessionDate,
            startTime: normalizeTime(body.startTime),
            endTime: normalizeTime(body.endTime),
            notes: body.notes ?? null,
            updatedAt: new Date().toISOString(),
          }
          sessions.set(updated.id, updated)
          return jsonResponse(route, 200, updated)
        }
        if (method === 'DELETE') {
          if (currentAuthUser.role !== 'ADMIN') {
            return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
          }
          const scope = url.searchParams.get('scope') || 'SINGLE'
          if (scope === 'FUTURE' && target.recurrenceGroupId) {
            for (const [id, item] of Array.from(sessions.entries())) {
              if (
                item.recurrenceGroupId === target.recurrenceGroupId &&
                item.sessionDate >= target.sessionDate &&
                (item.id === target.id || item.status !== 'COMPLETED')
              ) {
                sessions.delete(id)
              }
            }
          } else {
            sessions.delete(target.id)
          }
          return route.fulfill({ status: 204, body: '' })
        }
      }

      // --- Financeiro (/admin/payments/**) — ADMIN only ---
      if (path.startsWith('/admin/payments')) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }

        if (method === 'GET' && path === '/admin/payments/pix-settings') {
          return jsonResponse(route, 200, studioPixSettings)
        }

        if (method === 'PUT' && path === '/admin/payments/pix-settings') {
          const body = request.postDataJSON() as typeof studioPixSettings
          Object.assign(studioPixSettings, body)
          return jsonResponse(route, 200, studioPixSettings)
        }

        if (method === 'POST' && path === '/admin/payments/generate-monthly') {
          const body = (request.postDataJSON() ?? {}) as { referenceMonth?: string; dryRun?: boolean }
          const refMonth = body.referenceMonth || currentMonthLocal()
          const dryRun = Boolean(body.dryRun)
          const [yr, mo] = refMonth.split('-').map(Number)
          const monthDate = new Date(yr, mo - 1, 1)
          const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(monthDate)
          const monthLabel = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${yr}`
          const billedIds = new Set(
            Array.from(payments.values())
              .filter((p) => p.referenceMonth === refMonth && p.status !== 'CANCELED')
              .map((p) => p.studentId),
          )
          let alreadyBilledCount = 0
          let missingPlanCount = 0
          let totalAmountCents = 0
          const candidates: Array<{
            studentId: string
            studentFullName: string
            planName: string
            amountCents: number
            dueDate: string
          }> = []
          const generatedPayments: PaymentItem[] = []
          for (const student of students.values()) {
            if (student.status !== 'ACTIVE') continue
            if (billedIds.has(student.id)) {
              alreadyBilledCount++
              continue
            }
            if (!student.monthlyFeeCents || !student.billingDueDay) {
              missingPlanCount++
              continue
            }
            const planName = student.planName || 'Plano Mensal'
            const dueDate = `${refMonth}-${String(student.billingDueDay).padStart(2, '0')}`
            candidates.push({
              studentId: student.id,
              studentFullName: student.fullName,
              planName,
              amountCents: student.monthlyFeeCents,
              dueDate,
            })
            totalAmountCents += student.monthlyFeeCents
            if (!dryRun) {
              const now = new Date().toISOString()
              const created: PaymentItem = {
                id: `50000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
                studentId: student.id,
                studentFullName: student.fullName,
                studentPhone: student.phone,
                description: `${planName} — ${monthLabel}`,
                referenceMonth: refMonth,
                amountCents: student.monthlyFeeCents,
                dueDate,
                status: 'PENDING',
                overdue: computeOverdue('PENDING', dueDate),
                paymentMethod: null,
                paidAt: null,
                notes: null,
                createdByName: currentAuthUser.name,
                createdAt: now,
                updatedAt: now,
              }
              payments.set(created.id, created)
              generatedPayments.push(created)
            }
          }
          return jsonResponse(route, 200, {
            referenceMonth: refMonth,
            dryRun,
            eligibleCount: candidates.length,
            generatedCount: generatedPayments.length,
            alreadyBilledCount,
            missingPlanCount,
            totalAmountCents,
            candidates,
            generatedPayments,
          })
        }

        if (path === '/admin/payments') {
          if (method === 'GET') {
            const refMonth = url.searchParams.get('referenceMonth') || currentMonthLocal()
            const studentId = url.searchParams.get('studentId')
            const statusFilter = url.searchParams.get('status')
            const list = Array.from(payments.values())
              .filter((p) => !url.searchParams.get('referenceMonth') || p.referenceMonth === refMonth)
              .filter((p) => !studentId || p.studentId === studentId)
              .filter((p) => {
                if (!statusFilter) return true
                if (statusFilter === 'OVERDUE') return p.overdue
                return p.status === statusFilter
              })
              .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
            return jsonResponse(route, 200, buildMonthlySummary(refMonth, list))
          }
          if (method === 'POST') {
            const body = request.postDataJSON() as CreatePaymentPayload
            const student = students.get(body.studentId)
            if (!student) {
              return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
            }
            const now = new Date().toISOString()
            const created: PaymentItem = {
              id: `50000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
              studentId: student.id,
              studentFullName: student.fullName,
              studentPhone: student.phone,
              description: body.description.trim(),
              referenceMonth: body.referenceMonth,
              amountCents: body.amountCents,
              dueDate: body.dueDate,
              status: 'PENDING',
              overdue: computeOverdue('PENDING', body.dueDate),
              paymentMethod: body.paymentMethod ?? null,
              paidAt: null,
              notes: body.notes ?? null,
              createdByName: currentAuthUser.name,
              createdAt: now,
              updatedAt: now,
              pixTxid: `MKE2E${nextSeq}`,
              pixCopyPaste: '00020126400014br.gov.bcb.pix0118pix@mkstudio.com.br6304ABCD',
              pixQrCodeDataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
            }
            payments.set(created.id, created)
            return jsonResponse(route, 201, created)
          }
        }

        const studentPaymentsMatch = /^\/admin\/payments\/students\/([^/]+)$/.exec(path)
        if (method === 'GET' && studentPaymentsMatch) {
          const list = Array.from(payments.values())
            .filter((p) => p.studentId === studentPaymentsMatch[1])
            .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
          return jsonResponse(route, 200, list)
        }

        const pixIssueMatch = /^\/admin\/payments\/([^/]+)\/pix$/.exec(path)
        if (method === 'POST' && pixIssueMatch) {
          const target = payments.get(pixIssueMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Cobrança não encontrada.' })
          }
          const updated: PaymentItem = {
            ...target,
            paymentMethod: 'PIX',
            pixTxid: `MKRENEW${nextSeq++}`,
            pixCopyPaste: '00020126400014br.gov.bcb.pix0118pix@mkstudio.com.br6304EFGH',
            pixQrCodeDataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
            updatedAt: new Date().toISOString(),
          }
          payments.set(updated.id, updated)
          return jsonResponse(route, 200, updated)
        }

        const payMatch = /^\/admin\/payments\/([^/]+)\/pay$/.exec(path)
        if (method === 'PATCH' && payMatch) {
          const target = payments.get(payMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Cobrança não encontrada.' })
          }
          const body = request.postDataJSON() as MarkPaymentPaidPayload
          const now = new Date().toISOString()
          const updated: PaymentItem = {
            ...target,
            status: 'PAID',
            overdue: false,
            paymentMethod: body.paymentMethod,
            paidAt: body.paidAt ?? now,
            notes: body.notes !== undefined ? body.notes : target.notes,
            updatedAt: now,
          }
          payments.set(updated.id, updated)
          return jsonResponse(route, 200, updated)
        }

        const reopenMatch = /^\/admin\/payments\/([^/]+)\/reopen$/.exec(path)
        if (method === 'PATCH' && reopenMatch) {
          const target = payments.get(reopenMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Cobrança não encontrada.' })
          }
          const updated: PaymentItem = {
            ...target,
            status: 'PENDING',
            overdue: computeOverdue('PENDING', target.dueDate),
            paymentMethod: null,
            paidAt: null,
            updatedAt: new Date().toISOString(),
          }
          payments.set(updated.id, updated)
          return jsonResponse(route, 200, updated)
        }

        const cancelMatch = /^\/admin\/payments\/([^/]+)\/cancel$/.exec(path)
        if (method === 'PATCH' && cancelMatch) {
          const target = payments.get(cancelMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Cobrança não encontrada.' })
          }
          const updated: PaymentItem = {
            ...target,
            status: 'CANCELED',
            overdue: false,
            updatedAt: new Date().toISOString(),
          }
          payments.set(updated.id, updated)
          return jsonResponse(route, 200, updated)
        }

        const paymentItemMatch = /^\/admin\/payments\/([^/]+)$/.exec(path)
        if (method === 'DELETE' && paymentItemMatch) {
          const target = payments.get(paymentItemMatch[1])
          if (!target) {
            return jsonResponse(route, 404, { status: 404, message: 'Cobrança não encontrada.' })
          }
          payments.delete(target.id)
          return route.fulfill({ status: 204, body: '' })
        }
      }

      if (method === 'GET' && path === '/admin/students/summary') {
        const all = Array.from(students.values())
        return jsonResponse(route, 200, {
          total: all.length,
          newCount: all.filter((s) => s.status === 'NEW').length,
          activeCount: all.filter((s) => s.status === 'ACTIVE').length,
          inactiveCount: all.filter((s) => s.status === 'INACTIVE').length,
          withHealthAlertsCount: all.filter((s) => s.latestAnamnesis?.hasHealthAlerts).length,
        })
      }

      if (method === 'GET' && path === '/admin/students') {
        const search = url.searchParams.get('search')?.toLowerCase().trim() || ''
        const statusFilter = url.searchParams.get('status') || ''
        const onlyHealthAlerts = url.searchParams.get('onlyHealthAlerts') === 'true'

        const filtered: StudentListItem[] = Array.from(students.values())
          .filter((s) => !statusFilter || s.status === statusFilter)
          .filter((s) => !onlyHealthAlerts || Boolean(s.latestAnamnesis?.hasHealthAlerts))
          .filter(
            (s) =>
              !search ||
              s.fullName.toLowerCase().includes(search) ||
              s.phone.includes(digitsOnly(search) || search),
          )
          .map((s) => ({
            id: s.id,
            fullName: s.fullName,
            age: s.age,
            phone: s.phone,
            primaryGoal: s.latestAnamnesis?.primaryGoal ?? null,
            primaryGoalOther: s.latestAnamnesis?.primaryGoalOther ?? null,
            weeklyAvailability: s.latestAnamnesis?.weeklyAvailability ?? null,
            intendedWeeklyFrequency: s.latestAnamnesis?.intendedWeeklyFrequency ?? null,
            hasHealthAlerts: Boolean(s.latestAnamnesis?.hasHealthAlerts),
            healthAlertsCount: s.latestAnamnesis?.healthAlertsCount ?? 0,
            healthAlerts: s.latestAnamnesis?.healthAlerts ?? [],
            status: s.status,
            createdAt: s.createdAt,
            planName: s.planName ?? null,
            monthlyFeeCents: s.monthlyFeeCents ?? null,
            billingDueDay: s.billingDueDay ?? null,
            communicationsOptIn: s.communicationsOptIn ?? true,
          }))

        return jsonResponse(route, 200, {
          content: filtered,
          page: 0,
          size: 20,
          totalElements: filtered.length,
          totalPages: filtered.length > 0 ? 1 : 0,
        })
      }

      const pdfMatch = /^\/admin\/students\/([^/]+)\/pdf$/.exec(path)
      if (method === 'GET' && pdfMatch) {
        const student = students.get(pdfMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        return route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="anamnese-maria-silva.pdf"',
            'Access-Control-Expose-Headers': 'Content-Disposition',
          },
          body: Buffer.from('%PDF-1.4\n%%EOF'),
        })
      }

      const exportMatch = /^\/admin\/students\/([^/]+)\/export$/.exec(path)
      if (method === 'GET' && exportMatch) {
        const student = students.get(exportMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        return route.fulfill({
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': 'attachment; filename="dados-titular-maria-silva.json"',
            'Access-Control-Expose-Headers': 'Content-Disposition',
          },
          body: JSON.stringify({
            schemaVersion: '1.0',
            student: { id: student.id, fullName: student.fullName },
            anamneses: anamnesisHistoryByStudent.get(student.id) ?? [],
            trainingNotes: trainingNotesByStudent.get(student.id) ?? [],
          }),
        })
      }

      // --- Reavaliações físicas vencidas (/admin/students/reassessments-due) ---
      if (path === '/admin/students/reassessments-due' && method === 'GET') {
        const threshold = Math.min(
          365,
          Math.max(1, Number(url.searchParams.get('days') ?? '60') || 60),
        )
        const nowMs = Date.now()
        const due = Array.from(students.values())
          .filter((s) => s.status === 'ACTIVE')
          .map((s) => {
            const lastAt = s.latestAnamnesis?.createdAt ?? s.createdAt
            const daysSince = Math.max(0, Math.floor((nowMs - Date.parse(lastAt)) / 86_400_000))
            return {
              studentId: s.id,
              fullName: s.fullName,
              phone: s.phone,
              lastAssessmentAt: lastAt,
              daysSinceLastAssessment: daysSince,
              thresholdDays: threshold,
              overdue90Days: daysSince >= 90,
            }
          })
          .filter((item) => item.daysSinceLastAssessment >= threshold)
          .sort((a, b) => b.daysSinceLastAssessment - a.daysSinceLastAssessment)
        return jsonResponse(route, 200, due)
      }

      // --- Fotos de evolução privadas (/admin/students/:id/evolution-photos/**) ---
      const photoDeleteMatch =
        /^\/admin\/students\/([^/]+)\/evolution-photos\/([^/]+)$/.exec(path)
      if (photoDeleteMatch && method === 'DELETE') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const [, studentId, photoId] = photoDeleteMatch
        const existing = photosByStudent.get(studentId) ?? []
        photosByStudent.set(
          studentId,
          existing.filter((p) => p.id !== photoId),
        )
        return route.fulfill({ status: 204, body: '' })
      }

      const photoCollectionMatch = /^\/admin\/students\/([^/]+)\/evolution-photos$/.exec(path)
      if (photoCollectionMatch) {
        const studentId = photoCollectionMatch[1]
        if (!students.get(studentId)) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        if (method === 'GET') {
          return jsonResponse(route, 200, photosByStudent.get(studentId) ?? [])
        }
        if (method === 'POST') {
          const photoId = `91000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`
          const now = new Date().toISOString()
          const created: EvolutionPhotoMock = {
            id: photoId,
            studentId,
            takenDate: now.slice(0, 10),
            angle: 'FRONT',
            notes: null,
            contentType: 'image/png',
            sizeBytes: 1024,
            uploadedByName: currentAuthUser.name,
            createdAt: now,
            signedUrl: `/admin/students/${studentId}/evolution-photos/${photoId}/content?expires=9999999999&sig=mock`,
            signedUrlExpiresAt: new Date(Date.now() + 300_000).toISOString(),
          }
          photosByStudent.set(studentId, [created, ...(photosByStudent.get(studentId) ?? [])])
          return jsonResponse(route, 201, created)
        }
      }

      // --- Ficha de treino estruturada (/admin/students/:id/workouts/**) ---
      const workoutLogItemMatch =
        /^\/admin\/students\/([^/]+)\/workouts\/([^/]+)\/exercises\/([^/]+)\/logs\/([^/]+)$/.exec(
          path,
        )
      if (workoutLogItemMatch && method === 'DELETE') {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const [, , , exerciseId, logId] = workoutLogItemMatch
        const existingLogs = exerciseLogsById.get(exerciseId) ?? []
        exerciseLogsById.set(
          exerciseId,
          existingLogs.filter((l) => l.id !== logId),
        )
        return route.fulfill({ status: 204, body: '' })
      }

      const workoutLogsMatch =
        /^\/admin\/students\/([^/]+)\/workouts\/([^/]+)\/exercises\/([^/]+)\/logs$/.exec(path)
      if (workoutLogsMatch) {
        const [, studentId, planId, exerciseId] = workoutLogsMatch
        const plans = workoutsByStudent.get(studentId) ?? []
        const plan = plans.find((p) => p.id === planId)
        const exercise = plan?.exercises.find((ex) => ex.id === exerciseId)
        if (!plan || !exercise) {
          return jsonResponse(route, 404, { status: 404, message: 'Exercício não encontrado.' })
        }
        if (method === 'GET') {
          return jsonResponse(route, 200, exerciseLogsById.get(exerciseId) ?? [])
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as WorkoutExerciseLogPayloadMock
          const newLog: WorkoutExerciseLogMock = {
            id: `80000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            workoutExerciseId: exerciseId,
            exerciseName: exercise.name,
            divisionLabel: plan.divisionLabel,
            performedDate: body.performedDate,
            setsCompleted: body.setsCompleted ?? null,
            repsPerformed: body.repsPerformed ?? null,
            loadKg: body.loadKg,
            notes: body.notes ?? null,
            recordedByName: currentAuthUser.name,
            createdAt: new Date().toISOString(),
          }
          const updatedLogs = [newLog, ...(exerciseLogsById.get(exerciseId) ?? [])].sort((a, b) =>
            b.performedDate.localeCompare(a.performedDate),
          )
          exerciseLogsById.set(exerciseId, updatedLogs)
          return jsonResponse(route, 201, newLog)
        }
      }

      const workoutDuplicateMatch =
        /^\/admin\/students\/([^/]+)\/workouts\/([^/]+)\/duplicate$/.exec(path)
      if (workoutDuplicateMatch && method === 'POST') {
        const [, studentId, planId] = workoutDuplicateMatch
        const plans = workoutsByStudent.get(studentId) ?? []
        const source = plans.find((p) => p.id === planId)
        if (!source) {
          return jsonResponse(route, 404, { status: 404, message: 'Divisão não encontrada.' })
        }
        const used = new Set(plans.map((p) => p.divisionLabel.toUpperCase()))
        const nextLabel = ['A', 'B', 'C', 'D', 'E', 'F'].find((l) => !used.has(l)) ?? `${source.divisionLabel}2`
        const now = new Date().toISOString()
        const copy: WorkoutPlanMock = {
          ...source,
          id: `70000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
          divisionLabel: nextLabel,
          title: `${source.title} (Cópia)`,
          displayOrder: plans.length,
          createdAt: now,
          updatedAt: now,
          exercises: source.exercises.map((ex, idx) => ({
            ...ex,
            id: `71000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            exerciseOrder: idx,
            latestLoadKg: null,
            latestPerformedDate: null,
            previousLoadKg: null,
            loadDeltaKg: null,
            logsCount: 0,
          })),
        }
        workoutsByStudent.set(studentId, [...plans, copy])
        return jsonResponse(route, 201, copy)
      }

      const workoutItemMatch = /^\/admin\/students\/([^/]+)\/workouts\/([^/]+)$/.exec(path)
      if (workoutItemMatch) {
        const [, studentId, planId] = workoutItemMatch
        const plans = workoutsByStudent.get(studentId) ?? []
        const target = plans.find((p) => p.id === planId)
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Divisão não encontrada.' })
        }
        if (method === 'PUT') {
          const body = request.postDataJSON() as WorkoutPlanPayloadMock
          const now = new Date().toISOString()
          const updated: WorkoutPlanMock = {
            ...target,
            divisionLabel: body.divisionLabel.trim().toUpperCase(),
            title: body.title.trim(),
            goalNotes: body.goalNotes ?? null,
            updatedAt: now,
            exercises: body.exercises.map((ex, idx) => {
              const id = ex.id ?? `71000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`
              const logs = exerciseLogsById.get(id) ?? []
              const latest = logs[0]?.loadKg ?? null
              const prev = logs[1]?.loadKg ?? null
              return {
                id,
                exerciseOrder: idx,
                name: ex.name.trim(),
                muscleGroup: ex.muscleGroup ?? null,
                setsCount: ex.setsCount,
                repsTarget: ex.repsTarget.trim(),
                targetLoadKg: ex.targetLoadKg ?? null,
                restSeconds: ex.restSeconds ?? null,
                notes: ex.notes ?? null,
                latestLoadKg: latest,
                latestPerformedDate: logs[0]?.performedDate ?? null,
                previousLoadKg: prev,
                loadDeltaKg: latest !== null && prev !== null ? latest - prev : null,
                logsCount: logs.length,
              }
            }),
          }
          workoutsByStudent.set(
            studentId,
            plans.map((p) => (p.id === planId ? updated : p)),
          )
          return jsonResponse(route, 200, updated)
        }
        if (method === 'DELETE') {
          if (currentAuthUser.role !== 'ADMIN') {
            return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
          }
          workoutsByStudent.set(
            studentId,
            plans.filter((p) => p.id !== planId),
          )
          return route.fulfill({ status: 204, body: '' })
        }
      }

      const workoutsCollectionMatch = /^\/admin\/students\/([^/]+)\/workouts$/.exec(path)
      if (workoutsCollectionMatch) {
        const studentId = workoutsCollectionMatch[1]
        const student = students.get(studentId)
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        if (method === 'GET') {
          const plans = (workoutsByStudent.get(studentId) ?? []).map((plan) => ({
            ...plan,
            exercises: plan.exercises.map((ex) => {
              const logs = exerciseLogsById.get(ex.id) ?? []
              const latest = logs[0]?.loadKg ?? null
              const prev = logs[1]?.loadKg ?? null
              return {
                ...ex,
                latestLoadKg: latest,
                latestPerformedDate: logs[0]?.performedDate ?? null,
                previousLoadKg: prev,
                loadDeltaKg: latest !== null && prev !== null ? latest - prev : null,
                logsCount: logs.length,
              }
            }),
          }))
          return jsonResponse(route, 200, plans)
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as WorkoutPlanPayloadMock
          const plans = workoutsByStudent.get(studentId) ?? []
          const now = new Date().toISOString()
          const created: WorkoutPlanMock = {
            id: `70000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId,
            divisionLabel: body.divisionLabel.trim().toUpperCase(),
            title: body.title.trim(),
            goalNotes: body.goalNotes ?? null,
            active: true,
            displayOrder: plans.length,
            createdByName: currentAuthUser.name,
            createdAt: now,
            updatedAt: now,
            exercises: body.exercises.map((ex, idx) => ({
              id: `71000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
              exerciseOrder: idx,
              name: ex.name.trim(),
              muscleGroup: ex.muscleGroup ?? null,
              setsCount: ex.setsCount,
              repsTarget: ex.repsTarget.trim(),
              targetLoadKg: ex.targetLoadKg ?? null,
              restSeconds: ex.restSeconds ?? null,
              notes: ex.notes ?? null,
              latestLoadKg: null,
              latestPerformedDate: null,
              previousLoadKg: null,
              loadDeltaKg: null,
              logsCount: 0,
            })),
          }
          workoutsByStudent.set(studentId, [...plans, created])
          return jsonResponse(route, 201, created)
        }
      }

      const trainingNoteItemMatch = /^\/admin\/students\/([^/]+)\/training-notes\/([^/]+)$/.exec(
        path,
      )
      if (trainingNoteItemMatch) {
        const [, studentId, noteId] = trainingNoteItemMatch
        const existingNotes = trainingNotesByStudent.get(studentId) ?? []
        const target = existingNotes.find((n) => n.id === noteId)
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Anotação não encontrada.' })
        }
        if (method === 'PUT') {
          const body = request.postDataJSON() as TrainingNotePayload
          const updatedNote: TrainingNoteItem = {
            ...target,
            sessionDate: body.sessionDate,
            category: body.category,
            title: body.title.trim(),
            notes: body.notes.trim(),
            updatedAt: new Date().toISOString(),
          }
          trainingNotesByStudent.set(
            studentId,
            existingNotes.map((n) => (n.id === noteId ? updatedNote : n)),
          )
          return jsonResponse(route, 200, updatedNote)
        }
        if (method === 'DELETE') {
          trainingNotesByStudent.set(
            studentId,
            existingNotes.filter((n) => n.id !== noteId),
          )
          return route.fulfill({ status: 204, body: '' })
        }
      }

      const trainingNotesCollectionMatch = /^\/admin\/students\/([^/]+)\/training-notes$/.exec(
        path,
      )
      if (trainingNotesCollectionMatch) {
        const student = students.get(trainingNotesCollectionMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const currentNotes = trainingNotesByStudent.get(student.id) ?? []
        if (method === 'GET') {
          return jsonResponse(route, 200, currentNotes)
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as TrainingNotePayload
          const now = new Date().toISOString()
          const createdNote: TrainingNoteItem = {
            id: `30000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId: student.id,
            sessionDate: body.sessionDate,
            category: body.category,
            title: body.title.trim(),
            notes: body.notes.trim(),
            createdByName: currentAuthUser.name,
            createdAt: now,
            updatedAt: now,
          }
          trainingNotesByStudent.set(student.id, [createdNote, ...currentNotes])
          return jsonResponse(route, 201, createdNote)
        }
      }

      const assessmentMatch = /^\/admin\/students\/([^/]+)\/anamnesis\/([^/]+)\/assessment$/.exec(
        path,
      )
      if (method === 'PUT' && assessmentMatch) {
        const student = students.get(assessmentMatch[1])
        if (!student || !student.latestAnamnesis) {
          return jsonResponse(route, 404, { status: 404, message: 'Anamnese não encontrada.' })
        }
        const body = request.postDataJSON() as UpdateAssessmentPayload
        const updated: StudentDetail = {
          ...student,
          updatedAt: new Date().toISOString(),
          latestAnamnesis: {
            ...student.latestAnamnesis,
            physicalAssessment: { ...body },
            updatedAt: new Date().toISOString(),
          },
        }
        students.set(student.id, updated)
        const history = anamnesisHistoryByStudent.get(student.id) ?? []
        anamnesisHistoryByStudent.set(
          student.id,
          history.map((item) =>
            item.id === assessmentMatch[2]
              ? {
                  ...item,
                  physicalAssessment: { ...body },
                  updatedAt: updated.updatedAt,
                }
              : item,
          ),
        )
        return jsonResponse(route, 200, updated)
      }

      const anamnesisCollectionMatch = /^\/admin\/students\/([^/]+)\/anamnesis$/.exec(path)
      if (anamnesisCollectionMatch) {
        const student = students.get(anamnesisCollectionMatch[1])
        if (!student || !student.latestAnamnesis) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        if (method === 'GET') {
          return jsonResponse(route, 200, anamnesisHistoryByStudent.get(student.id) ?? [])
        }
        if (method === 'POST') {
          const body = request.postDataJSON() as CreateReassessmentPayload
          const now = new Date().toISOString()
          const prev = student.latestAnamnesis
          const newId = `20000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`
          const nextGoal = body.primaryGoal ?? prev.primaryGoal
          const nextAnamnesis: NonNullable<StudentDetail['latestAnamnesis']> = {
            ...prev,
            id: newId,
            primaryGoal: nextGoal,
            primaryGoalOther:
              nextGoal === 'OTHER' ? (body.primaryGoalOther ?? prev.primaryGoalOther) : null,
            secondaryGoal: body.secondaryGoal ?? prev.secondaryGoal,
            focusBodyArea: body.focusBodyArea ?? prev.focusBodyArea,
            weeklyAvailability: body.weeklyAvailability ?? prev.weeklyAvailability,
            intendedWeeklyFrequency: body.intendedWeeklyFrequency ?? prev.intendedWeeklyFrequency,
            physicalAssessment: {
              weightKg: body.weightKg,
              heightCm: body.heightCm,
              bodyFatPercentage: body.bodyFatPercentage,
              muscleMassKg: body.muscleMassKg,
              bloodPressure: body.bloodPressure,
              restingHeartRate: body.restingHeartRate,
              professionalNotes: body.professionalNotes,
            },
            createdAt: now,
            updatedAt: now,
          }
          const updated: StudentDetail = {
            ...student,
            updatedAt: now,
            latestAnamnesis: nextAnamnesis,
          }
          students.set(student.id, updated)
          const existingHistory = anamnesisHistoryByStudent.get(student.id) ?? []
          anamnesisHistoryByStudent.set(student.id, [
            toHistoryItem(nextAnamnesis),
            ...existingHistory,
          ])
          return jsonResponse(route, 201, updated)
        }
      }

      // --- Pacotes e créditos de aula (/admin/students/:id/credits, /packages) ---
      const creditsMatch = /^\/admin\/students\/([^/]+)\/credits$/.exec(path)
      if (method === 'GET' && creditsMatch) {
        const studentId = creditsMatch[1]
        if (!students.get(studentId)) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        return jsonResponse(route, 200, buildCreditsSummary(studentId))
      }

      const creditsAdjustMatch = /^\/admin\/students\/([^/]+)\/credits\/adjust$/.exec(path)
      if (method === 'POST' && creditsAdjustMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const studentId = creditsAdjustMatch[1]
        if (!students.get(studentId)) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const body = request.postDataJSON() as { delta: number; reason: string }
        const txs = creditTxsByStudent.get(studentId) ?? []
        const currentSummary = buildCreditsSummary(studentId)
        const nextBalance = Math.max(0, currentSummary.totalAvailableCredits + body.delta)
        creditTxsByStudent.set(studentId, [
          {
            id: `95000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId,
            packageId: null,
            packageName: null,
            sessionId: null,
            bucket: 'MAKEUP',
            transactionType: body.delta > 0 ? 'MANUAL_CREDIT' : 'MANUAL_DEBIT',
            delta: body.delta,
            balanceAfter: nextBalance,
            reason: body.reason,
            createdByName: currentAuthUser.name,
            createdAt: new Date().toISOString(),
          },
          ...txs,
        ])
        return jsonResponse(route, 200, buildCreditsSummary(studentId))
      }

      const packageCancelMatch = /^\/admin\/students\/([^/]+)\/packages\/([^/]+)\/cancel$/.exec(path)
      if (method === 'PATCH' && packageCancelMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const [, studentId, pkgId] = packageCancelMatch
        const pkgs = packagesByStudent.get(studentId) ?? []
        const target = pkgs.find((p) => p.id === pkgId)
        if (!target) {
          return jsonResponse(route, 404, { status: 404, message: 'Pacote não encontrado.' })
        }
        const remaining = target.remainingCredits
        target.status = 'CANCELED'
        target.remainingCredits = 0
        if (remaining > 0) {
          const txs = creditTxsByStudent.get(studentId) ?? []
          creditTxsByStudent.set(studentId, [
            {
              id: `95000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
              studentId,
              packageId: target.id,
              packageName: target.name,
              sessionId: null,
              bucket: 'PACKAGE',
              transactionType: 'PACKAGE_CANCELED',
              delta: -remaining,
              balanceAfter: buildCreditsSummary(studentId).totalAvailableCredits,
              reason: `Cancelamento do pacote: ${target.name}`,
              createdByName: currentAuthUser.name,
              createdAt: new Date().toISOString(),
            },
            ...txs,
          ])
        }
        return jsonResponse(route, 200, target)
      }

      const packagesMatch = /^\/admin\/students\/([^/]+)\/packages$/.exec(path)
      if (method === 'POST' && packagesMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const studentId = packagesMatch[1]
        if (!students.get(studentId)) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const body = request.postDataJSON() as {
          name: string
          totalCredits: number
          priceCents?: number | null
          expiresAt?: string | null
          notes?: string | null
        }
        const now = new Date().toISOString()
        const created = {
          id: `94000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
          studentId,
          name: body.name,
          totalCredits: body.totalCredits,
          remainingCredits: body.totalCredits,
          usedCredits: 0,
          priceCents: body.priceCents ?? null,
          expiresAt: body.expiresAt ?? null,
          status: 'ACTIVE' as const,
          notes: body.notes ?? null,
          createdByName: currentAuthUser.name,
          createdAt: now,
        }
        packagesByStudent.set(studentId, [created, ...(packagesByStudent.get(studentId) ?? [])])
        const txs = creditTxsByStudent.get(studentId) ?? []
        creditTxsByStudent.set(studentId, [
          {
            id: `95000000-0000-0000-0000-${String(nextSeq++).padStart(12, '0')}`,
            studentId,
            packageId: created.id,
            packageName: created.name,
            sessionId: null,
            bucket: 'PACKAGE',
            transactionType: 'PACKAGE_PURCHASE',
            delta: created.totalCredits,
            balanceAfter: buildCreditsSummary(studentId).totalAvailableCredits,
            reason: `Pacote contratado: ${created.name}`,
            createdByName: currentAuthUser.name,
            createdAt: now,
          },
          ...txs,
        ])
        return jsonResponse(route, 201, created)
      }

      const billingPlanMatch = /^\/admin\/students\/([^/]+)\/billing-plan$/.exec(path)
      if (method === 'PATCH' && billingPlanMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const student = students.get(billingPlanMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const body = request.postDataJSON() as UpdateStudentBillingPlanPayload
        const updated: StudentDetail = {
          ...student,
          planName: body.monthlyFeeCents ? (body.planName?.trim() || 'Plano Mensal') : null,
          monthlyFeeCents: body.monthlyFeeCents ?? null,
          billingDueDay: body.billingDueDay ?? null,
          updatedAt: new Date().toISOString(),
        }
        students.set(student.id, updated)
        return jsonResponse(route, 200, updated)
      }

      const optInMatch = /^\/admin\/students\/([^/]+)\/communications-opt-in$/.exec(path)
      if (method === 'PATCH' && optInMatch) {
        if (currentAuthUser.role !== 'ADMIN') {
          return jsonResponse(route, 403, { status: 403, message: 'Acesso restrito a administradores.' })
        }
        const student = students.get(optInMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const body = request.postDataJSON() as { optIn: boolean }
        const updated: StudentDetail = {
          ...student,
          communicationsOptIn: Boolean(body.optIn),
          updatedAt: new Date().toISOString(),
        }
        students.set(student.id, updated)
        return jsonResponse(route, 200, updated)
      }

      const statusMatch = /^\/admin\/students\/([^/]+)\/status$/.exec(path)
      if (method === 'PATCH' && statusMatch) {
        const student = students.get(statusMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        const { status } = request.postDataJSON() as { status: StudentStatus }
        const updated: StudentDetail = { ...student, status, updatedAt: new Date().toISOString() }
        students.set(student.id, updated)
        return jsonResponse(route, 200, updated)
      }

      const detailMatch = /^\/admin\/students\/([^/]+)$/.exec(path)
      if (detailMatch) {
        const student = students.get(detailMatch[1])
        if (!student) {
          return jsonResponse(route, 404, { status: 404, message: 'Aluno não encontrado.' })
        }
        if (method === 'GET') {
          return jsonResponse(route, 200, student)
        }
        if (method === 'PUT') {
          const body = request.postDataJSON() as UpdateStudentPayload
          const updated: StudentDetail = {
            ...student,
            ...body,
            phone: digitsOnly(body.phone),
            updatedAt: new Date().toISOString(),
          }
          students.set(student.id, updated)
          return jsonResponse(route, 200, updated)
        }
        if (method === 'DELETE') {
          students.delete(student.id)
          anamnesisHistoryByStudent.delete(student.id)
          return route.fulfill({ status: 204 })
        }
      }
    }

    if (method === 'POST' && path === '/student/auth/request-otp') {
      return jsonResponse(route, 200, {
        message:
          'Se encontrarmos um cadastro ativo com esse contato, enviaremos um código e um link de acesso.',
      })
    }

    if (method === 'POST' && path === '/student/auth/verify-otp') {
      const { identifier, code } = request.postDataJSON() as {
        identifier: string
        code: string
      }
      const normalized = digitsOnly(identifier)
      const matched = Array.from(students.values()).find(
        (s) =>
          s.status !== 'INACTIVE' &&
          (s.phone === normalized ||
            (s.email && s.email.toLowerCase() === identifier.trim().toLowerCase())),
      )
      if (!matched || code !== validStudentOtp) {
        return jsonResponse(route, 401, {
          status: 401,
          message: 'Código inválido ou expirado. Solicite um novo código.',
        })
      }
      studentPortalAuthenticatedId = matched.id
      return jsonResponse(route, 200, {
        accessToken: 'e2e-student-jwt',
        tokenType: 'Bearer',
        expiresIn: 900,
        student: {
          studentId: matched.id,
          fullName: matched.fullName,
          phone: matched.phone,
          email: matched.email ?? null,
          status: matched.status,
          planName: matched.planName ?? null,
          monthlyFeeCents: matched.monthlyFeeCents ?? null,
          billingDueDay: matched.billingDueDay ?? null,
          role: 'STUDENT',
        },
      })
    }

    if (method === 'POST' && path === '/student/auth/verify-magic-link') {
      const { token } = request.postDataJSON() as { token: string }
      const firstActive = Array.from(students.values()).find((s) => s.status !== 'INACTIVE')
      if (!firstActive || !validStudentMagicTokens.has(token)) {
        return jsonResponse(route, 401, {
          status: 401,
          message: 'Link de acesso inválido ou expirado. Solicite um novo link.',
        })
      }
      validStudentMagicTokens.delete(token)
      studentPortalAuthenticatedId = firstActive.id
      return jsonResponse(route, 200, {
        accessToken: 'e2e-student-jwt',
        tokenType: 'Bearer',
        expiresIn: 900,
        student: {
          studentId: firstActive.id,
          fullName: firstActive.fullName,
          phone: firstActive.phone,
          email: firstActive.email ?? null,
          status: firstActive.status,
          planName: firstActive.planName ?? null,
          monthlyFeeCents: firstActive.monthlyFeeCents ?? null,
          billingDueDay: firstActive.billingDueDay ?? null,
          role: 'STUDENT',
        },
      })
    }

    if (method === 'POST' && path === '/student/auth/refresh') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, {
          status: 401,
          message: 'Sessão expirada. Entre novamente.',
        })
      }
      const matched = students.get(studentPortalAuthenticatedId)
      if (!matched) {
        studentPortalAuthenticatedId = null
        return jsonResponse(route, 401, { status: 401, message: 'Sessão expirada.' })
      }
      return jsonResponse(route, 200, {
        accessToken: 'e2e-student-jwt-refreshed',
        tokenType: 'Bearer',
        expiresIn: 900,
        student: {
          studentId: matched.id,
          fullName: matched.fullName,
          phone: matched.phone,
          email: matched.email ?? null,
          status: matched.status,
          planName: matched.planName ?? null,
          monthlyFeeCents: matched.monthlyFeeCents ?? null,
          billingDueDay: matched.billingDueDay ?? null,
          role: 'STUDENT',
        },
      })
    }

    if (method === 'POST' && path === '/student/auth/logout') {
      studentPortalAuthenticatedId = null
      return jsonResponse(route, 200, { message: 'Sessão encerrada com sucesso.' })
    }

    if (method === 'GET' && path === '/student/me') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      const matched = students.get(studentPortalAuthenticatedId)
      if (!matched || matched.status === 'INACTIVE') {
        return jsonResponse(route, 401, { status: 401, message: 'Cadastro inativo.' })
      }
      return jsonResponse(route, 200, {
        studentId: matched.id,
        fullName: matched.fullName,
        phone: matched.phone,
        email: matched.email ?? null,
        status: matched.status,
        planName: matched.planName ?? null,
        monthlyFeeCents: matched.monthlyFeeCents ?? null,
        billingDueDay: matched.billingDueDay ?? null,
        role: 'STUDENT',
      })
    }

    if (method === 'GET' && path === '/student/workouts') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      return jsonResponse(route, 200, {
        plans: [
          {
            id: 'e2e-plan-a',
            studentId: studentPortalAuthenticatedId,
            divisionLabel: 'A',
            title: 'Inferiores & Core',
            goalNotes: 'Foco em execução controlada',
            active: true,
            displayOrder: 0,
            createdByName: 'Personal MK',
            createdAt: '2026-12-01T10:00:00Z',
            updatedAt: '2026-12-01T10:00:00Z',
            exercises: [
              {
                id: 'e2e-ex-1',
                exerciseOrder: 0,
                name: 'Agachamento Livre',
                muscleGroup: 'Quadríceps',
                setsCount: 4,
                repsTarget: '8-10',
                targetLoadKg: 50,
                restSeconds: 90,
                notes: 'Cadência 3-1-1',
                latestLoadKg: 55,
                latestPerformedDate: '2026-12-18',
                previousLoadKg: 50,
                loadDeltaKg: 5,
                logsCount: 2,
              },
              {
                id: 'e2e-ex-2',
                exerciseOrder: 1,
                name: 'Prancha Isométrica',
                muscleGroup: 'Core',
                setsCount: 3,
                repsTarget: '45s',
                targetLoadKg: null,
                restSeconds: 45,
                notes: null,
                latestLoadKg: null,
                latestPerformedDate: null,
                previousLoadKg: null,
                loadDeltaKg: null,
                logsCount: 0,
              },
            ],
          },
        ],
        recentCompletions: [],
      })
    }

    const completeWorkoutMatch = /^\/student\/workouts\/([^/]+)\/completions$/.exec(path)
    if (method === 'POST' && completeWorkoutMatch) {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      const body = (request.postDataJSON() ?? {}) as {
        completedExerciseIds?: string[]
        notes?: string | null
      }
      const ids = body.completedExerciseIds ?? ['e2e-ex-1', 'e2e-ex-2']
      return jsonResponse(route, 201, {
        id: 'e2e-completion-1',
        workoutPlanId: completeWorkoutMatch[1],
        divisionLabel: 'A',
        planTitle: 'Inferiores & Core',
        completedDate: '2026-12-24',
        completedExerciseIds: ids,
        completedExercisesCount: ids.length,
        totalExercisesCount: 2,
        notes: body.notes ?? null,
        completedAt: '2026-12-24T12:00:00Z',
      })
    }

    if (method === 'GET' && path === '/student/sessions') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      return jsonResponse(route, 200, {
        noticeWindowHours: 12,
        scheduledCount: 1,
        completedCount: 6,
        missedCount: 1,
        attendanceRatePercent: 86,
        upcomingSessions: [
          {
            id: 'e2e-session-future',
            sessionDate: '2026-12-28',
            startTime: '18:00:00',
            endTime: '19:00:00',
            status: 'SCHEDULED',
            instructorName: 'Camila Souza',
            notes: null,
            canRequestChange: true,
            noticeDeadline: '2026-12-28T09:00:00Z',
            activeRequest: null,
          },
        ],
        recentSessions: [
          {
            id: 'e2e-session-past',
            sessionDate: '2026-12-20',
            startTime: '18:00:00',
            endTime: '19:00:00',
            status: 'COMPLETED',
            instructorName: 'Camila Souza',
            notes: null,
            canRequestChange: false,
            noticeDeadline: '2026-12-20T09:00:00Z',
            activeRequest: null,
          },
        ],
      })
    }

    const sessionReqMatch = /^\/student\/sessions\/([^/]+)\/request$/.exec(path)
    if (method === 'POST' && sessionReqMatch) {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      const body = request.postDataJSON() as {
        requestType: 'ABSENCE_NOTICE' | 'RESCHEDULE'
        reason: string
        preferredDate?: string | null
        preferredTime?: string | null
      }
      return jsonResponse(route, 201, {
        id: 'e2e-session-req-1',
        sessionId: sessionReqMatch[1],
        requestType: body.requestType,
        status: 'PENDING',
        reason: body.reason,
        preferredDate: body.preferredDate ?? null,
        preferredTime: body.preferredTime ?? null,
        createdAt: '2026-12-24T12:00:00Z',
      })
    }

    if (method === 'GET' && path === '/student/evolution') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      return jsonResponse(route, 200, {
        assessments: [
          {
            id: 'e2e-ev-2',
            createdAt: '2026-12-15T12:00:00Z',
            weightKg: 62.5,
            heightCm: 168.0,
            bmi: 22.1,
            bodyFatPercentage: 21.0,
            muscleMassKg: 29.0,
            bloodPressure: '120/80',
            restingHeartRate: 64,
            perimetry: { waistCm: 71.0, hipCm: 98.5 },
          },
          {
            id: 'e2e-ev-1',
            createdAt: '2026-10-15T12:00:00Z',
            weightKg: 64.5,
            heightCm: 168.0,
            bmi: 22.9,
            bodyFatPercentage: 23.0,
            muscleMassKg: 28.0,
            bloodPressure: '120/80',
            restingHeartRate: 68,
            perimetry: { waistCm: 73.0, hipCm: 99.5 },
          },
        ],
      })
    }

    if (method === 'GET' && path === '/student/billing') {
      if (!studentPortalAuthenticatedId) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autenticado.' })
      }
      return jsonResponse(route, 200, {
        planName: 'Personal 3x',
        monthlyFeeCents: 45000,
        billingDueDay: 10,
        pixInfo: {
          pixKey: 'pix@mkstudio.com.br',
          pixKeyType: 'EMAIL',
          recipientName: 'MK STUDIO PERSONAL TRAINING',
          city: 'PIRACAIA',
          instructions: 'Após realizar o Pix, aguarde a confirmação do estúdio.',
        },
        pendingCount: 1,
        overdueCount: 0,
        paidCount: 1,
        pendingAmountCents: 45000,
        payments: [
          {
            id: 'e2e-pay-pending',
            description: 'Mensalidade 12/2026',
            referenceMonth: '2026-12',
            amountCents: 45000,
            dueDate: '2026-12-30',
            status: 'PENDING',
            overdue: false,
            paidAt: null,
            paymentMethod: null,
            receiptCode: null,
            pixPayload: '00020126400014br.gov.bcb.pix0118pix@mkstudio.com.br5204000053039865406450.005802BR5925MK STUDIO PERSONAL TRAIN6008PIRACAIA62160512MKTEST1234566304ABCD',
          },
          {
            id: 'e2e-pay-paid',
            description: 'Mensalidade 11/2026',
            referenceMonth: '2026-11',
            amountCents: 45000,
            dueDate: '2026-11-10',
            status: 'PAID',
            overdue: false,
            paidAt: '2026-11-09T14:00:00Z',
            paymentMethod: 'PIX',
            receiptCode: 'MK-E2EPAY01',
            pixPayload: null,
          },
        ],
      })
    }

    return jsonResponse(route, 404, { status: 404, message: `Mock route not found: ${path}` })
  })
}
