import type { Page, Route } from '@playwright/test'
import type {
  AnamnesisHistoryItem,
  CreateReassessmentPayload,
  PublicRegistrationPayload,
  StudentDetail,
  StudentListItem,
  StudentStatus,
  TrainingNoteItem,
  TrainingNotePayload,
  UpdateAssessmentPayload,
  UpdateStudentPayload,
} from '../src/types/anamnesis'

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

export function makeValidJwt(expOffsetSeconds = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      sub: '00000000-0000-0000-0000-000000000001',
      email: 'personal@mkstudio.com',
      name: 'Personal MK',
      scope: 'ADMIN',
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
    }),
  ).toString('base64url')
  return `${header}.${payload}.e2e-signature`
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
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
  options?: { forceAdminUnauthorized?: boolean },
): Promise<void> {
  const students = new Map<string, StudentDetail>()
  const anamnesisHistoryByStudent = new Map<string, AnamnesisHistoryItem[]>()
  const trainingNotesByStudent = new Map<string, TrainingNoteItem[]>()
  let nextSeq = 1
  let adminPassword = 'senha123'
  let authenticatedSession = false
  const csrfToken = 'e2e-csrf-token'
  const validResetTokens = new Set<string>(['e2e-reset-token'])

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
      const latest = detail.latestAnamnesis!
      anamnesisHistoryByStudent.set(studentId, [
        {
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
        },
      ])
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
      if (email === 'personal@mkstudio.com' && password === adminPassword) {
        authenticatedSession = true
        return jsonResponse(
          route,
          200,
          {
            accessToken: makeValidJwt(),
            tokenType: 'Bearer',
            expiresIn: 900,
            user: {
              id: '00000000-0000-0000-0000-000000000001',
              name: 'Personal MK',
              email,
              role: 'ADMIN',
            },
          },
          {
            'Set-Cookie': `mk_csrf_token=${csrfToken}; Path=/`,
          },
        )
      }
      return jsonResponse(route, 401, {
        status: 401,
        message: 'E-mail ou senha inválidos.',
      })
    }

    if (method === 'POST' && path === '/auth/refresh') {
      if (!authenticatedSession || options?.forceAdminUnauthorized) {
        return jsonResponse(route, 401, { status: 401, message: 'Sessão expirada.' })
      }
      return jsonResponse(
        route,
        200,
        {
          accessToken: makeValidJwt(),
          tokenType: 'Bearer',
          expiresIn: 900,
          user: {
            id: '00000000-0000-0000-0000-000000000001',
            name: 'Personal MK',
            email: 'personal@mkstudio.com',
            role: 'ADMIN',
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
        id: '00000000-0000-0000-0000-000000000001',
        name: 'Personal MK',
        email: 'personal@mkstudio.com',
        role: 'ADMIN',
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
            createdByName: 'Personal MK',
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
          const historyItem: AnamnesisHistoryItem = {
            id: nextAnamnesis.id,
            primaryGoal: nextAnamnesis.primaryGoal,
            primaryGoalOther: nextAnamnesis.primaryGoalOther,
            secondaryGoal: nextAnamnesis.secondaryGoal,
            focusBodyArea: nextAnamnesis.focusBodyArea,
            weeklyAvailability: nextAnamnesis.weeklyAvailability,
            intendedWeeklyFrequency: nextAnamnesis.intendedWeeklyFrequency,
            physicalAssessment: nextAnamnesis.physicalAssessment,
            hasHealthAlerts: nextAnamnesis.hasHealthAlerts,
            healthAlertsCount: nextAnamnesis.healthAlertsCount,
            healthAlerts: nextAnamnesis.healthAlerts,
            termsVersion: nextAnamnesis.consent.termsVersion,
            signedAt: nextAnamnesis.consent.signedAt,
            createdAt: now,
            updatedAt: now,
          }
          const existingHistory = anamnesisHistoryByStudent.get(student.id) ?? []
          anamnesisHistoryByStudent.set(student.id, [historyItem, ...existingHistory])
          return jsonResponse(route, 201, updated)
        }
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

    return jsonResponse(route, 404, { status: 404, message: `Mock route not found: ${path}` })
  })
}
