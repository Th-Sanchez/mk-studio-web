import type { Page, Route } from '@playwright/test'
import type {
  PublicRegistrationPayload,
  StudentDetail,
  StudentListItem,
  StudentStatus,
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

function jsonResponse(route: Route, status: number, body: unknown) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

export async function installMockApi(
  page: Page,
  options?: { forceAdminUnauthorized?: boolean },
): Promise<void> {
  const students = new Map<string, StudentDetail>()
  let nextSeq = 1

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
      if (email === 'personal@mkstudio.com' && password === 'senha123') {
        return jsonResponse(route, 200, {
          accessToken: makeValidJwt(),
          tokenType: 'Bearer',
          expiresIn: 3600,
          user: {
            id: '00000000-0000-0000-0000-000000000001',
            name: 'Personal MK',
            email,
            role: 'ADMIN',
          },
        })
      }
      return jsonResponse(route, 401, {
        status: 401,
        message: 'E-mail ou senha inválidos.',
      })
    }

    if (path.startsWith('/admin/')) {
      const auth = request.headers()['authorization']
      if (options?.forceAdminUnauthorized || !auth || !auth.startsWith('Bearer ')) {
        return jsonResponse(route, 401, { status: 401, message: 'Não autorizado.' })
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
          return route.fulfill({ status: 204 })
        }
      }
    }

    return jsonResponse(route, 404, { status: 404, message: `Mock route not found: ${path}` })
  })
}
