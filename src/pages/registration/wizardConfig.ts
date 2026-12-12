import {
  createDefaultRegistrationPayload,
  type PublicRegistrationPayload,
} from '../../types/anamnesis'
import { calculateAge, digitsOnly } from '../../utils/formatters'

export const DRAFT_STORAGE_KEY = 'mk_studio_registration_draft_v1'

export const STEPS = [
  { number: 1, title: 'Dados Pessoais' },
  { number: 2, title: 'Contato de Emergência' },
  { number: 3, title: 'Histórico Médico e Saúde' },
  { number: 4, title: 'Atividade Física' },
  { number: 5, title: 'Objetivos e Expectativas' },
  { number: 6, title: 'Informações Físicas' },
  { number: 7, title: 'Termo, LGPD e Assinatura' },
] as const

export const INPUT_CLASS =
  'w-full rounded-[4px] border border-mk-hairline bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-mk-stone/50 focus:border-black focus:outline-none dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:placeholder:text-mk-stone-dark/50 dark:focus:border-mk-gold'

export const READONLY_INPUT_CLASS =
  'w-full rounded-[4px] border border-mk-hairline bg-[#F3EFE7] px-3.5 py-2.5 text-sm text-mk-stone dark:border-white/10 dark:bg-white/5 dark:text-mk-stone-dark'

export const LABEL_CLASS =
  'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-mk-stone dark:text-mk-stone-dark'

export function loadDraft(): PublicRegistrationPayload {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return createDefaultRegistrationPayload()
    const parsed = JSON.parse(raw) as Partial<PublicRegistrationPayload>
    const defaults = createDefaultRegistrationPayload()
    return {
      ...defaults,
      ...parsed,
      personalData: {
        ...defaults.personalData,
        ...parsed.personalData,
        address: {
          ...defaults.personalData.address,
          ...parsed.personalData?.address,
        },
      },
      emergencyContact: { ...defaults.emergencyContact, ...parsed.emergencyContact },
      medicalHistory: {
        currentConditions: {
          ...defaults.medicalHistory.currentConditions,
          ...parsed.medicalHistory?.currentConditions,
        },
        familyHistory: {
          ...defaults.medicalHistory.familyHistory,
          ...parsed.medicalHistory?.familyHistory,
        },
        lifestyleHabits: {
          ...defaults.medicalHistory.lifestyleHabits,
          ...parsed.medicalHistory?.lifestyleHabits,
        },
        injuryHistory: {
          ...defaults.medicalHistory.injuryHistory,
          ...parsed.medicalHistory?.injuryHistory,
        },
        medicationsAndCare: {
          ...defaults.medicalHistory.medicationsAndCare,
          ...parsed.medicalHistory?.medicationsAndCare,
        },
      },
      physicalActivityHistory: {
        ...defaults.physicalActivityHistory,
        ...parsed.physicalActivityHistory,
      },
      goalsAndExpectations: {
        ...defaults.goalsAndExpectations,
        ...parsed.goalsAndExpectations,
      },
      physicalAssessment: {
        ...defaults.physicalAssessment,
        ...parsed.physicalAssessment,
      },
      consent: {
        ...defaults.consent,
        ...parsed.consent,
      },
    }
  } catch {
    return createDefaultRegistrationPayload()
  }
}

export function validateStep(currentStep: number, form: PublicRegistrationPayload): string | null {
  if (currentStep === 1) {
    const p = form.personalData
    if (p.fullName.trim().length < 3) return 'Informe seu nome completo (mínimo 3 caracteres).'
    if (!p.birthDate || calculateAge(p.birthDate) === null) {
      return 'Informe uma data de nascimento válida.'
    }
    const phoneDigits = digitsOnly(p.phone)
    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      return 'Informe um WhatsApp válido com DDD (10 ou 11 dígitos).'
    }
    if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
      return 'Informe um e-mail válido ou deixe o campo em branco.'
    }
    const a = p.address
    if (digitsOnly(a.zipCode).length !== 8) return 'Informe um CEP válido com 8 dígitos.'
    if (!a.street.trim()) return 'Informe o endereço (rua/avenida).'
    if (!a.number.trim()) return 'Informe o número do endereço.'
    if (!a.neighborhood.trim()) return 'Informe o bairro.'
    if (!a.city.trim()) return 'Informe a cidade.'
    if (!/^[A-Za-z]{2}$/.test(a.state.trim())) return 'Informe a sigla do estado (ex.: SP).'
  }

  if (currentStep === 2) {
    const e = form.emergencyContact
    if (e.fullName.trim().length < 2) return 'Informe o nome completo do contato de emergência.'
    if (!e.relationship.trim()) return 'Informe o grau de parentesco do contato de emergência.'
    const phoneDigits = digitsOnly(e.phone)
    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      return 'Informe um telefone de emergência válido com DDD.'
    }
  }

  if (currentStep === 3) {
    const hours = form.medicalHistory.lifestyleHabits.sleepHoursPerNight
    if (Number.isNaN(hours) || hours < 0 || hours > 24) {
      return 'Informe uma quantidade válida de horas de sono por noite.'
    }
  }

  if (currentStep === 5) {
    const g = form.goalsAndExpectations
    if (g.primaryGoal === 'OTHER' && !g.primaryGoalOther?.trim()) {
      return 'Descreva qual é o seu objetivo principal.'
    }
    if (!g.weeklyAvailability.trim()) {
      return 'Informe sua disponibilidade semanal de dias/horários para treinar.'
    }
    if (g.intendedWeeklyFrequency < 1 || g.intendedWeeklyFrequency > 7) {
      return 'Selecione quantas vezes por semana pretende treinar (1 a 7).'
    }
  }

  if (currentStep === 7) {
    const c = form.consent
    if (!c.termsAccepted) return 'Você precisa concordar com o Termo de Responsabilidade.'
    if (!c.lgpdConsentAccepted) {
      return 'Você precisa autorizar o tratamento de dados conforme a LGPD.'
    }
    if (c.signerName.trim().length < 3) return 'Informe o nome completo do assinante.'
    if (!c.signatureImage.startsWith('data:image/')) {
      return 'Faça sua assinatura no quadro antes de finalizar.'
    }
  }

  return null
}
