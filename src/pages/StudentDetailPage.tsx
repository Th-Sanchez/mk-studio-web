import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Contact,
  Dumbbell,
  FileDown,
  FileSignature,
  Loader2,
  MessageCircle,
  NotebookPen,
  Plus,
  ShieldCheck,
  Stethoscope,
  Target,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import { getStoredAdminUser, isInstructorUser } from '../services/authService'
import {
  cancelPayment,
  createPayment,
  fetchStudentPayments,
  formatCurrencyBRL,
  issuePaymentPix,
  markPaymentPaid,
  reopenPayment,
  type CreatePaymentPayload,
  type PaymentItem,
  type PaymentMethod,
} from '../services/billingService'
import {
  adjustStudentCredits,
  cancelStudentPackage,
  createStudentPackage,
  fetchStudentCredits,
  type StudentCreditsSummary,
} from '../services/creditsService'
import {
  fetchStudentEvolutionPhotos,
  type EvolutionPhotoItem,
} from '../services/evolutionPhotoService'
import {
  createRecurringTrainingSessions,
  createTrainingSession,
  fetchStudentAttendance,
  updateSessionAttendance,
  type CreateRecurringSessionsPayload,
  type RecurringSessionsResponse,
  type StudentAttendanceSummary,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../services/scheduleService'
import { listPlanTemplates, type PlanTemplateItem } from '../services/settingsService'
import {
  createStudentReassessment,
  createStudentTrainingNote,
  deleteStudent,
  deleteStudentTrainingNote,
  exportStudentDataJson,
  exportStudentPdf,
  fetchStudentAnamnesisHistory,
  fetchStudentDetail,
  fetchStudentTrainingNotes,
  updateStudent,
  updateStudentAssessment,
  updateStudentBillingPlan,
  updateStudentCommunicationsOptIn,
  updateStudentStatus,
  updateStudentTrainingNote,
} from '../services/studentService'
import { listTeamUsers, type TeamUser } from '../services/userService'
import {
  createStudentWorkout,
  deleteStudentWorkout,
  duplicateStudentWorkout,
  fetchStudentWorkouts,
  updateStudentWorkout,
  type WorkoutPlanItem,
  type WorkoutPlanPayload,
} from '../services/workoutService'
import {
  GENDER_LABELS,
  PRIMARY_GOAL_LABELS,
  STATUS_LABELS,
  type AnamnesisHistoryItem,
  type CreateReassessmentPayload,
  type StudentDetail,
  type StudentStatus,
  type TrainingNoteItem,
  type TrainingNotePayload,
  type UpdateAssessmentPayload,
  type UpdateStudentBillingPlanPayload,
  type UpdateStudentPayload,
} from '../types/anamnesis'
import {
  buildWhatsAppUrl,
  formatDateBR,
  formatDateTimeBR,
  formatPhone,
  formatZipCode,
} from '../utils/formatters'
import { ActivityTab } from './student-detail/ActivityTab'
import { AssessmentTab } from './student-detail/AssessmentTab'
import { ConsentTab } from './student-detail/ConsentTab'
import type { DetailTab } from './student-detail/constants'
import { EvolutionPhotosSection } from './student-detail/EvolutionPhotosSection'
import { MedicalTab } from './student-detail/MedicalTab'
import { PersonalTab } from './student-detail/PersonalTab'
import { PhysicalEvolutionSection } from './student-detail/PhysicalEvolutionSection'
import { ReassessmentHistorySection } from './student-detail/ReassessmentHistorySection'
import {
  StudentAttendanceSection,
  type InlineCreateSessionPayload,
} from './student-detail/StudentAttendanceSection'
import { StudentBillingSection } from './student-detail/StudentBillingSection'
import { StudentCreditsSection } from './student-detail/StudentCreditsSection'
import { TrainingNotesTab } from './student-detail/TrainingNotesTab'
import { WorkoutPlansSection } from './student-detail/WorkoutPlansSection'

const ALL_DETAIL_TABS = [
  { id: 'assessment', label: 'Avaliação & Notas', Icon: Activity, adminOnly: false },
  { id: 'training', label: 'Treinos & Notas', Icon: NotebookPen, adminOnly: false },
  { id: 'billing', label: 'Financeiro', Icon: CircleDollarSign, adminOnly: true },
  { id: 'medical', label: 'Histórico Médico', Icon: Stethoscope, adminOnly: false },
  { id: 'activity', label: 'Atividade & Objetivos', Icon: Target, adminOnly: false },
  { id: 'personal', label: 'Cadastro & Emergência', Icon: Contact, adminOnly: false },
  { id: 'consent', label: 'Termo & Assinatura', Icon: FileSignature, adminOnly: false },
] as const

function sortTrainingNotes(items: TrainingNoteItem[]): TrainingNoteItem[] {
  return [...items].sort((a, b) => {
    const byDate = b.sessionDate.localeCompare(a.sessionDate)
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt)
  })
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AL'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function resolveInitialTab(rawTab: string | null, isInstructor: boolean): DetailTab {
  if (!rawTab) return 'assessment'
  const match = ALL_DETAIL_TABS.find((tab) => tab.id === rawTab)
  if (!match) return 'assessment'
  if (match.adminOnly && isInstructor) return 'assessment'
  return match.id
}

function getTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isInstructor = isInstructorUser(getStoredAdminUser())

  const visibleTabs = useMemo(
    () => ALL_DETAIL_TABS.filter((tab) => !tab.adminOnly || !isInstructor),
    [isInstructor],
  )

  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [anamnesisHistory, setAnamnesisHistory] = useState<AnamnesisHistoryItem[]>([])
  const [trainingNotes, setTrainingNotes] = useState<TrainingNoteItem[]>([])
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlanItem[]>([])
  const [evolutionPhotos, setEvolutionPhotos] = useState<EvolutionPhotoItem[]>([])
  const [attendanceSummary, setAttendanceSummary] = useState<StudentAttendanceSummary | null>(null)
  const [creditsSummary, setCreditsSummary] = useState<StudentCreditsSummary | null>(null)
  const [instructors, setInstructors] = useState<TeamUser[]>([])
  const [updatingAttendanceId, setUpdatingAttendanceId] = useState<string | null>(null)
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [planTemplates, setPlanTemplates] = useState<PlanTemplateItem[]>([])
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<DetailTab>(() =>
    resolveInitialTab(searchParams.get('tab'), isInstructor),
  )
  const [noteDraft, setNoteDraft] = useState<{
    key: number
    open: boolean
    sessionDate?: string
  }>(() => ({
    key: 0,
    open: searchParams.get('newNote') === '1',
    sessionDate: searchParams.get('sessionDate') || undefined,
  }))
  const [sessionFormState, setSessionFormState] = useState<{ key: number; open: boolean }>(() => ({
    key: 0,
    open: !isInstructor && searchParams.get('newSession') === '1',
  }))
  const [paymentFormState, setPaymentFormState] = useState<{
    key: number
    open: boolean
    openPlan: boolean
  }>(() => ({
    key: 0,
    open: !isInstructor && searchParams.get('newPayment') === '1',
    openPlan: false,
  }))
  const [reassessmentFormState, setReassessmentFormState] = useState<{
    key: number
    open: boolean
  }>(() => ({
    key: 0,
    open: !isInstructor && searchParams.get('newReassessment') === '1',
  }))
  const [showActivationNextSteps, setShowActivationNextSteps] = useState(false)
  const [renderedAtMs] = useState(() => Date.now())

  const [loadedId, setLoadedId] = useState<string | null>(null)
  const loading = Boolean(id) && loadedId !== id
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const [assessmentForm, setAssessmentForm] = useState<UpdateAssessmentPayload>({
    weightKg: null,
    heightCm: null,
    bodyFatPercentage: null,
    muscleMassKg: null,
    bloodPressure: null,
    restingHeartRate: null,
    professionalNotes: null,
    perimetry: null,
  })
  const [savingAssessment, setSavingAssessment] = useState(false)
  const [creatingReassessment, setCreatingReassessment] = useState(false)
  const [savingTrainingNote, setSavingTrainingNote] = useState(false)
  const [deletingTrainingNoteId, setDeletingTrainingNoteId] = useState<string | null>(null)

  const [editingStudent, setEditingStudent] = useState(false)
  const [studentForm, setStudentForm] = useState<UpdateStudentPayload | null>(null)
  const [savingStudent, setSavingStudent] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportingDataJson, setExportingDataJson] = useState(false)

  const syncForms = useCallback((detail: StudentDetail) => {
    if (detail.latestAnamnesis) {
      const a = detail.latestAnamnesis.physicalAssessment
      setAssessmentForm({
        weightKg: a.weightKg,
        heightCm: a.heightCm,
        bodyFatPercentage: a.bodyFatPercentage,
        muscleMassKg: a.muscleMassKg,
        bloodPressure: a.bloodPressure,
        restingHeartRate: a.restingHeartRate,
        professionalNotes: a.professionalNotes,
        perimetry: a.perimetry ?? null,
      })
    }
    setStudentForm({
      fullName: detail.fullName,
      birthDate: detail.birthDate,
      gender: detail.gender,
      phone: formatPhone(detail.phone),
      email: detail.email,
      address: {
        ...detail.address,
        zipCode: formatZipCode(detail.address.zipCode),
      },
      emergencyContact: {
        ...detail.emergencyContact,
        phone: formatPhone(detail.emergencyContact.phone),
      },
      status: detail.status,
    })
  }, [])

  useEffect(() => {
    if (!id) return
    let cancelled = false

    Promise.all([
      fetchStudentDetail(id),
      fetchStudentAnamnesisHistory(id),
      fetchStudentTrainingNotes(id),
      fetchStudentWorkouts(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) throw err
        return [] as WorkoutPlanItem[]
      }),
      fetchStudentEvolutionPhotos(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) throw err
        return [] as EvolutionPhotoItem[]
      }),
      fetchStudentAttendance(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) throw err
        return null
      }),
      fetchStudentCredits(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) throw err
        return null
      }),
      isInstructor
        ? Promise.resolve([])
        : fetchStudentPayments(id).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as PaymentItem[]
          }),
      isInstructor
        ? Promise.resolve([])
        : listTeamUsers().catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as TeamUser[]
          }),
      isInstructor
        ? Promise.resolve([])
        : listPlanTemplates(true).catch(() => [] as PlanTemplateItem[]),
    ])
      .then(([detail, history, notes, workouts, photos, attendance, credits, studentPayments, teamUsers, activeTemplates]) => {
        if (cancelled) return
        setStudent(detail)
        setAnamnesisHistory(history)
        setTrainingNotes(sortTrainingNotes(notes))
        setWorkoutPlans(workouts)
        setEvolutionPhotos(photos)
        setAttendanceSummary(attendance)
        setCreditsSummary(credits)
        setPayments(studentPayments)
        setInstructors(teamUsers)
        setPlanTemplates(activeTemplates)
        syncForms(detail)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          return
        }
        setError(err instanceof Error ? err.message : 'Erro ao carregar ficha do aluno.')
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedId(id)
        }
      })

    return () => {
      cancelled = true
    }
  }, [id, isInstructor, syncForms])

  const nextScheduledSession = useMemo(() => {
    if (!attendanceSummary) return null
    const todayIso = getTodayIso()
    return (
      attendanceSummary.sessions
        .filter((s) => s.status === 'SCHEDULED' && s.sessionDate >= todayIso)
        .sort((a, b) => {
          const byDate = a.sessionDate.localeCompare(b.sessionDate)
          return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
        })[0] ?? null
    )
  }, [attendanceSummary])

  const billingOverview = useMemo(() => {
    const overdue = payments.filter((p) => p.overdue)
    if (overdue.length > 0) {
      const total = overdue.reduce((acc, p) => acc + p.amountCents, 0)
      return {
        dotClass: 'bg-mk-crimson',
        label: `${overdue.length} em atraso`,
        value: formatCurrencyBRL(total),
        detail: `Venc. ${formatDateBR(overdue[0].dueDate)}`,
      }
    }
    const pending = payments.filter((p) => p.status === 'PENDING')
    if (pending.length > 0) {
      const next = [...pending].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
      return {
        dotClass: 'bg-mk-gold',
        label: `${pending.length} pendente${pending.length > 1 ? 's' : ''}`,
        value: formatCurrencyBRL(next.amountCents),
        detail: `Próx. venc. ${formatDateBR(next.dueDate)}`,
      }
    }
    if (payments.some((p) => p.status === 'PAID')) {
      return {
        dotClass: 'bg-mk-emerald',
        label: 'Em dia',
        value: formatCurrencyBRL(payments.find((p) => p.status === 'PAID')!.amountCents),
        detail: 'Sem cobranças em aberto',
      }
    }
    return {
      dotClass: 'bg-mk-muted/60',
      label: 'Sem cobranças',
      value: '—',
      detail: 'Nenhuma mensalidade lançada',
    }
  }, [payments])

  function showToast(msg: string) {
    setFeedback(msg)
    window.setTimeout(() => setFeedback(null), 3000)
  }

  function handleOpenScheduleInline() {
    setActiveTab('training')
    setSessionFormState((prev) => ({ key: prev.key + 1, open: true }))
  }

  function handleOpenPaymentInline() {
    setActiveTab('billing')
    setPaymentFormState((prev) => ({ key: prev.key + 1, open: true, openPlan: false }))
  }

  function handleOpenPlanInline() {
    setActiveTab('billing')
    setPaymentFormState((prev) => ({ key: prev.key + 1, open: false, openPlan: true }))
  }

  async function handleSaveBillingPlan(payload: UpdateStudentBillingPlanPayload) {
    if (!student) return
    setError(null)
    try {
      const updated = await updateStudentBillingPlan(student.id, payload)
      setStudent(updated)
      showToast(
        updated.monthlyFeeCents ? 'Plano mensal atualizado' : 'Plano mensal removido',
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao salvar plano mensal.')
      throw err
    }
  }

  function handleOpenNoteForDate(sessionDate: string) {
    setActiveTab('training')
    setNoteDraft((prev) => ({ key: prev.key + 1, open: true, sessionDate }))
  }

  async function handleStatusChange(nextStatus: StudentStatus) {
    if (!student || student.status === nextStatus) return
    const previousStatus = student.status
    setUpdatingStatus(true)
    try {
      const updated = await updateStudentStatus(student.id, nextStatus)
      setStudent(updated)
      syncForms(updated)
      if (previousStatus === 'NEW' && nextStatus === 'ACTIVE') {
        setShowActivationNextSteps(true)
      }
      showToast(`Status alterado para ${STATUS_LABELS[nextStatus]}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status.')
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handleSaveAssessment(e: FormEvent) {
    e.preventDefault()
    if (!student?.latestAnamnesis) return
    setSavingAssessment(true)
    setError(null)
    try {
      const updated = await updateStudentAssessment(
        student.id,
        student.latestAnamnesis.id,
        assessmentForm,
      )
      setStudent(updated)
      syncForms(updated)
      const history = await fetchStudentAnamnesisHistory(student.id)
      setAnamnesisHistory(history)
      showToast('Avaliação salva com sucesso')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar avaliação.')
    } finally {
      setSavingAssessment(false)
    }
  }

  async function handleCreateReassessment(payload: CreateReassessmentPayload) {
    if (!student) return
    setCreatingReassessment(true)
    setError(null)
    try {
      const updated = await createStudentReassessment(student.id, payload)
      setStudent(updated)
      syncForms(updated)
      const history = await fetchStudentAnamnesisHistory(student.id)
      setAnamnesisHistory(history)
      showToast('Reavaliação registrada com sucesso')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao registrar reavaliação.')
      throw err
    } finally {
      setCreatingReassessment(false)
    }
  }

  async function handleCreateSession(payload: InlineCreateSessionPayload) {
    if (!student) return
    setError(null)
    try {
      await createTrainingSession({
        studentId: student.id,
        instructorId: payload.instructorId || null,
        sessionDate: payload.sessionDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        notes: payload.notes || null,
      })
      const refreshed = await fetchStudentAttendance(student.id)
      setAttendanceSummary(refreshed)
      showToast('Sessão agendada com sucesso')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao agendar sessão.')
      throw err
    }
  }

  async function handleCreateRecurringSessions(
    payload: Omit<CreateRecurringSessionsPayload, 'studentId'>,
  ): Promise<RecurringSessionsResponse> {
    if (!student) {
      throw new Error('Aluno não carregado.')
    }
    setError(null)
    try {
      const created = await createRecurringTrainingSessions({
        studentId: student.id,
        ...payload,
      })
      const refreshed = await fetchStudentAttendance(student.id)
      setAttendanceSummary(refreshed)
      const skippedSuffix =
        created.skippedCount > 0
          ? ` (${created.skippedCount} ${created.skippedCount === 1 ? 'conflito pulado' : 'conflitos pulados'})`
          : ''
      showToast(
        `${created.createdCount} ${created.createdCount === 1 ? 'sessão recorrente agendada' : 'sessões recorrentes agendadas'}${skippedSuffix}`,
      )
      return created
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        throw err
      }
      setError(err instanceof Error ? err.message : 'Erro ao agendar série recorrente.')
      throw err
    }
  }

  async function handleCreatePayment(payload: Omit<CreatePaymentPayload, 'studentId'>) {
    if (!student) return
    setError(null)
    try {
      await createPayment({
        studentId: student.id,
        ...payload,
      })
      const refreshed = await fetchStudentPayments(student.id)
      setPayments(refreshed)
      showToast('Cobrança registrada com sucesso')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao registrar cobrança.')
      throw err
    }
  }

  async function handleMarkPaid(payment: PaymentItem, method: PaymentMethod) {
    if (!student) return
    setUpdatingPaymentId(payment.id)
    setError(null)
    try {
      await markPaymentPaid(payment.id, { paymentMethod: method })
      const refreshed = await fetchStudentPayments(student.id)
      setPayments(refreshed)
      showToast('Pagamento registrado')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar pagamento.')
    } finally {
      setUpdatingPaymentId(null)
    }
  }

  async function handleReopenPayment(payment: PaymentItem) {
    if (!student) return
    setUpdatingPaymentId(payment.id)
    setError(null)
    try {
      await reopenPayment(payment.id)
      const refreshed = await fetchStudentPayments(student.id)
      setPayments(refreshed)
      showToast('Cobrança reaberta como pendente')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao reabrir cobrança.')
    } finally {
      setUpdatingPaymentId(null)
    }
  }

  async function handleIssuePix(payment: PaymentItem): Promise<PaymentItem | void> {
    if (!student) return
    setUpdatingPaymentId(payment.id)
    setError(null)
    try {
      const updated = await issuePaymentPix(payment.id)
      const refreshed = await fetchStudentPayments(student.id)
      setPayments(refreshed)
      showToast('QR Code Pix atualizado')
      return updated
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao emitir cobrança Pix.')
    } finally {
      setUpdatingPaymentId(null)
    }
  }

  async function handleCancelPayment(payment: PaymentItem) {
    if (!student) return
    setUpdatingPaymentId(payment.id)
    setError(null)
    try {
      await cancelPayment(payment.id)
      const refreshed = await fetchStudentPayments(student.id)
      setPayments(refreshed)
      showToast('Cobrança cancelada')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cancelar cobrança.')
    } finally {
      setUpdatingPaymentId(null)
    }
  }

  async function handleCreateTrainingNote(payload: TrainingNotePayload) {
    if (!student) return
    setSavingTrainingNote(true)
    setError(null)
    try {
      const created = await createStudentTrainingNote(student.id, payload)
      setTrainingNotes((prev) => sortTrainingNotes([created, ...prev]))
      showToast('Anotação de treino registrada')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao registrar anotação de treino.')
      throw err
    } finally {
      setSavingTrainingNote(false)
    }
  }

  async function handleUpdateTrainingNote(noteId: string, payload: TrainingNotePayload) {
    if (!student) return
    setSavingTrainingNote(true)
    setError(null)
    try {
      const updated = await updateStudentTrainingNote(student.id, noteId, payload)
      setTrainingNotes((prev) =>
        sortTrainingNotes(prev.map((item) => (item.id === noteId ? updated : item))),
      )
      showToast('Anotação de treino atualizada')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao atualizar anotação de treino.')
      throw err
    } finally {
      setSavingTrainingNote(false)
    }
  }

  async function handleDeleteTrainingNote(noteId: string) {
    if (!student) return
    setDeletingTrainingNoteId(noteId)
    setError(null)
    try {
      await deleteStudentTrainingNote(student.id, noteId)
      setTrainingNotes((prev) => prev.filter((item) => item.id !== noteId))
      showToast('Anotação de treino excluída')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao excluir anotação de treino.')
    } finally {
      setDeletingTrainingNoteId(null)
    }
  }

  async function handleSaveStudent(e: FormEvent) {
    e.preventDefault()
    if (!student || !studentForm) return
    setSavingStudent(true)
    setError(null)
    try {
      const updated = await updateStudent(student.id, studentForm)
      setStudent(updated)
      syncForms(updated)
      setEditingStudent(false)
      showToast('Dados cadastrais atualizados')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar dados do aluno.')
    } finally {
      setSavingStudent(false)
    }
  }

  function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async function handleExportPdf() {
    if (!student) return
    setExportingPdf(true)
    setError(null)
    try {
      const { blob, filename } = await exportStudentPdf(student.id)
      triggerBlobDownload(blob, filename || `anamnese-${student.id.slice(0, 6)}.pdf`)
      showToast('Ficha PDF exportada')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao exportar ficha em PDF.')
    } finally {
      setExportingPdf(false)
    }
  }

  async function handleExportDataJson() {
    if (!student) return
    setExportingDataJson(true)
    setError(null)
    try {
      const { blob, filename } = await exportStudentDataJson(student.id)
      triggerBlobDownload(blob, filename || `dados-titular-${student.id.slice(0, 6)}.json`)
      showToast('Dados do titular exportados (JSON)')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return
      }
      setError(err instanceof Error ? err.message : 'Erro ao exportar dados do titular.')
    } finally {
      setExportingDataJson(false)
    }
  }

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null
    if (e.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % visibleTabs.length
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + visibleTabs.length) % visibleTabs.length
    } else if (e.key === 'Home') {
      nextIndex = 0
    } else if (e.key === 'End') {
      nextIndex = visibleTabs.length - 1
    }

    if (nextIndex === null) return
    e.preventDefault()
    const nextTabId = visibleTabs[nextIndex].id
    setActiveTab(nextTabId)
    document.getElementById(`tab-${nextTabId}`)?.focus()
  }

  async function handleDelete() {
    if (!student) return
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir permanentemente o cadastro de "${student.fullName}" e sua anamnese?`,
    )
    if (!confirmed) return
    setDeleting(true)
    try {
      await deleteStudent(student.id)
      navigate('/alunos', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir aluno.')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-mk-paper text-mk-muted dark:bg-mk-dark-bg dark:text-mk-dark-muted">
        <Loader2 className="h-5 w-5 animate-spin text-mk-gold" aria-hidden="true" />
        <p className="mt-2.5 text-sm">Carregando dossiê...</p>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-mk-paper px-4 py-12 text-center dark:bg-mk-dark-bg">
        <p className="text-sm text-mk-crimson dark:text-rose-300">
          {error || 'Aluno não encontrado.'}
        </p>
        <Link
          to="/alunos"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white dark:bg-mk-ivory dark:text-mk-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar para lista
        </Link>
      </div>
    )
  }

  const anamnesis = student.latestAnamnesis
  const shortRegCode = `#MK-${student.id.slice(0, 6).toUpperCase()}`
  const availabilityHint = anamnesis
    ? `${anamnesis.weeklyAvailability ? `${anamnesis.weeklyAvailability} · ` : ''}${anamnesis.intendedWeeklyFrequency}x/semana`
    : null

  return (
    <AppShell
      backTo={{ to: '/alunos', label: 'Alunos' }}
      breadcrumb="Alunos › Dossiê"
      maxWidthClass="max-w-5xl"
      headerActions={
        <>
          {!isInstructor && (
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              aria-label="Exportar ficha em PDF"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface disabled:opacity-60 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
            >
              {exportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-mk-gold" aria-hidden="true" />
              ) : (
                <FileDown className="h-3.5 w-3.5 text-mk-muted dark:text-mk-gold" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">PDF</span>
            </button>
          )}
          <a
            href={buildWhatsAppUrl(
              student.phone,
              `Olá ${student.fullName.split(' ')[0]}, tudo bem? Aqui é do MK STUDIO!`,
            )}
            target="_blank"
            rel="noreferrer"
            aria-label="Abrir conversa no WhatsApp"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-white/25"
          >
            <MessageCircle className="h-3.5 w-3.5 text-mk-emerald" aria-hidden="true" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </>
      }
    >
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-sm items-center justify-between rounded-lg border border-mk-rule bg-mk-ink px-4 py-3 text-white lg:bottom-6 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
            <span className="text-xs font-medium">{feedback}</span>
          </div>
          <span className="font-mono text-[10px] tracking-widest text-mk-gold">MK · SYNC</span>
        </div>
      )}

      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        {/* Top Architectural Bento Row */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Card 1: Identidade */}
          <div
            className={`rounded-xl border border-mk-rule border-l-2 border-l-mk-gold bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface ${
              isInstructor ? 'lg:col-span-7' : 'lg:col-span-5'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-mk-rule bg-mk-surface font-display text-sm font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                {getInitials(student.fullName)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-medium tracking-tight text-mk-ink dark:text-mk-ivory">
                    {student.fullName}
                  </h2>
                  <span className="rounded border border-mk-rule bg-mk-surface px-1.5 py-0.5 font-mono text-[10px] text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                    {shortRegCode}
                  </span>
                </div>

                <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                  <span>{student.age} anos</span>
                  <span>·</span>
                  <span>{GENDER_LABELS[student.gender]}</span>
                  <span>·</span>
                  <span className="font-mono text-mk-ink dark:text-mk-ivory">
                    {formatPhone(student.phone)}
                  </span>
                </p>

                {anamnesis && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-mk-rule bg-mk-paper px-2.5 py-0.5 text-[11px] font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                      <Dumbbell className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                      {anamnesis.primaryGoal === 'OTHER' && anamnesis.primaryGoalOther
                        ? anamnesis.primaryGoalOther
                        : PRIMARY_GOAL_LABELS[anamnesis.primaryGoal]}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-mk-rule bg-mk-paper px-2.5 py-0.5 text-[11px] font-medium text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory">
                      <Calendar className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                      {anamnesis.intendedWeeklyFrequency}x / semana
                    </span>
                  </div>
                )}
              </div>
            </div>

            {!isInstructor && (
              <div className="mt-4 border-t border-mk-rule pt-3 dark:border-mk-dark-rule">
                <div className="mb-2 flex items-center justify-between">
                  <span
                    id="student-status-label"
                    className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted"
                  >
                    Status Cadastral
                  </span>
                  <span className="font-mono text-[10px] text-mk-muted dark:text-mk-dark-muted">
                    Atualizado {formatDateBR(student.updatedAt)}
                  </span>
                </div>
                <div
                  role="group"
                  aria-labelledby="student-status-label"
                  className="grid grid-cols-3 gap-1 rounded-lg border border-mk-rule bg-mk-surface/70 p-0.5 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                >
                  {(['NEW', 'ACTIVE', 'INACTIVE'] as StudentStatus[]).map((s) => {
                    const isSelected = student.status === s
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange(s)}
                        className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs transition ${
                          isSelected
                            ? 'bg-white font-medium text-mk-ink dark:bg-mk-dark-surface dark:text-mk-ivory'
                            : 'text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            s === 'NEW'
                              ? 'bg-mk-gold'
                              : s === 'ACTIVE'
                                ? 'bg-mk-emerald'
                                : 'bg-mk-muted/60'
                          }`}
                          aria-hidden="true"
                        />
                        {STATUS_LABELS[s]}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Frequência & agenda */}
          <div
            className={`flex flex-col justify-between rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface ${
              isInstructor ? 'lg:col-span-5' : 'lg:col-span-4'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
                  Frequência &amp; agenda
                </span>
                {!isInstructor && (
                  <button
                    type="button"
                    onClick={handleOpenScheduleInline}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-mk-input bg-white px-2 text-[11px] font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                  >
                    <Plus className="h-3 w-3 text-mk-gold" aria-hidden="true" />
                    Agendar
                  </button>
                )}
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
                  {attendanceSummary ? `${attendanceSummary.attendanceRatePercent.toFixed(0)}%` : '—'}
                </span>
                {attendanceSummary && (
                  <span className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    {attendanceSummary.completedCount} presenças · {attendanceSummary.missedCount} faltas
                  </span>
                )}
              </div>

              {creditsSummary && (creditsSummary.totalAvailableCredits > 0 || creditsSummary.packages.length > 0) && (
                <p className="mt-1.5 text-[11px] font-medium text-mk-gold-text dark:text-mk-gold">
                  {creditsSummary.totalAvailableCredits} crédito(s) disponíveis ({creditsSummary.packageCreditsRemaining} pacote · {creditsSummary.makeupCreditsRemaining} reposição)
                </p>
              )}

              <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-mk-surface dark:bg-mk-dark-rule">
                <div
                  className="h-full rounded-full bg-mk-emerald transition-all"
                  style={{
                    width: `${Math.min(100, attendanceSummary?.attendanceRatePercent ?? 0)}%`,
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('training')}
              className="mt-4 flex items-center justify-between border-t border-mk-rule pt-3 text-left text-xs transition hover:opacity-80 dark:border-mk-dark-rule"
            >
              <span className="inline-flex items-center gap-1.5 text-mk-muted dark:text-mk-dark-muted">
                <Calendar className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                {nextScheduledSession ? (
                  <>
                    Próxima:{' '}
                    <span className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                      {formatDateBR(nextScheduledSession.sessionDate)},{' '}
                      {nextScheduledSession.startTime.slice(0, 5)}
                    </span>
                  </>
                ) : (
                  'Sem sessão futura agendada'
                )}
              </span>
              <span className="text-mk-muted dark:text-mk-dark-muted">→</span>
            </button>
          </div>

          {/* Card 3: Financeiro (ADMIN) */}
          {!isInstructor && (
            <div className="flex flex-col justify-between rounded-xl border border-mk-rule bg-white p-5 lg:col-span-3 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-mk-muted dark:text-mk-dark-muted">
                    Financeiro
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-mk-ink dark:text-mk-ivory">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${billingOverview.dotClass}`}
                      aria-hidden="true"
                    />
                    {billingOverview.label}
                  </span>
                </div>

                <p className="mt-3 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
                  {billingOverview.value}
                </p>
                <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                  {billingOverview.detail}
                </p>
                {student.monthlyFeeCents && student.billingDueDay && (
                  <p className="mt-2 font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                    {student.planName || 'Plano Mensal'} ·{' '}
                    {formatCurrencyBRL(student.monthlyFeeCents)} · dia {student.billingDueDay}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('billing')}
                className="mt-4 flex items-center justify-between border-t border-mk-rule pt-3 text-xs font-medium text-mk-ink transition hover:opacity-75 dark:border-mk-dark-rule dark:text-mk-ivory"
              >
                <span>Ver cobranças</span>
                <span>→</span>
              </button>
            </div>
          )}
        </section>

        {/* Onboarding Banner (NEW -> ACTIVE) */}
        {!isInstructor && showActivationNextSteps && (
          <section
            role="status"
            className="flex flex-col justify-between gap-3 rounded-xl border border-mk-rule border-l-2 border-l-mk-gold bg-white p-4 sm:flex-row sm:items-center dark:border-mk-dark-rule dark:bg-mk-dark-surface"
          >
            <div>
              <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                Aluno ativado! Próximos passos recomendados
              </p>
              <p className="mt-0.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                {availabilityHint
                  ? `Disponibilidade informada na anamnese: ${availabilityHint}.`
                  : 'Organize a rotina de treinos e a primeira mensalidade direto da ficha.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowActivationNextSteps(false)
                  handleOpenScheduleInline()
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink"
              >
                <Calendar className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                Agendar primeira sessão
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowActivationNextSteps(false)
                  handleOpenPaymentInline()
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <CircleDollarSign className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                Lançar mensalidade
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowActivationNextSteps(false)
                  handleOpenPlanInline()
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-mk-input bg-white px-3 text-xs font-medium text-mk-ink transition hover:bg-mk-surface dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
              >
                <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                Configurar plano
              </button>
              <button
                type="button"
                aria-label="Dispensar próximos passos"
                onClick={() => setShowActivationNextSteps(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* Calm Clinical Alert Strip */}
        {anamnesis && anamnesis.healthAlerts.length > 0 && (
          <section className="rounded-xl border border-mk-rule border-l-2 border-l-mk-amber bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-mk-amber" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-mk-ink dark:text-mk-ivory">
                  Alertas de Saúde e Lesões ({anamnesis.healthAlerts.length})
                </h3>
              </div>
              <span className="text-[11px] font-medium text-mk-amber dark:text-amber-300">
                Atenção clínica
              </span>
            </div>

            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-6">
              {anamnesis.healthAlerts.map((alert, idx) => (
                <li
                  key={idx}
                  className="list-disc text-xs font-medium text-mk-ink dark:text-mk-ivory"
                >
                  {alert}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Clean Architectural Underline Tabs */}
        <nav
          aria-label="Abas do dossiê"
          className="-mx-4 overflow-x-auto border-b border-mk-rule px-4 sm:mx-0 sm:px-0 dark:border-mk-dark-rule"
        >
          <div role="tablist" aria-label="Seções do dossiê" className="flex min-w-max items-center gap-5">
            {visibleTabs.map(({ id: tabId, label, Icon }, index) => {
              const active = activeTab === tabId
              return (
                <button
                  key={tabId}
                  id={`tab-${tabId}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`tabpanel-${tabId}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(tabId)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`-mb-[1px] inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs transition ${
                    active
                      ? 'border-mk-gold font-medium text-mk-ink dark:text-mk-ivory'
                      : 'border-transparent font-normal text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-mk-gold' : 'text-mk-muted dark:text-mk-dark-muted'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </nav>

        <div
          id={`tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="space-y-4"
        >
          {activeTab === 'assessment' && anamnesis && (() => {
            const lastMs = Date.parse(anamnesis.createdAt)
            const daysSinceLastAssessment = Number.isNaN(lastMs)
              ? 0
              : Math.max(0, Math.floor((renderedAtMs - lastMs) / 86_400_000))
            const isOverdue = student.status === 'ACTIVE' && daysSinceLastAssessment >= 60
            const isOverdue90 = daysSinceLastAssessment >= 90
            return (
              <>
                {isOverdue && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                      isOverdue90
                        ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                        : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Reavaliação física vencida: última avaliação há{' '}
                        <strong className="font-mono">{daysSinceLastAssessment} dias</strong> (
                        {formatDateBR(anamnesis.createdAt)}).
                      </span>
                    </div>
                    {!isInstructor && (
                      <button
                        type="button"
                        onClick={() =>
                          setReassessmentFormState((prev) => ({ key: prev.key + 1, open: true }))
                        }
                        className="inline-flex h-8 shrink-0 items-center rounded-lg border border-current/25 bg-white px-2.5 text-xs font-medium text-mk-ink hover:bg-mk-surface dark:bg-mk-dark-surface dark:text-mk-ivory"
                      >
                        Registrar reavaliação
                      </button>
                    )}
                  </div>
                )}
                <AssessmentTab
                  anamnesis={anamnesis}
                  assessmentForm={assessmentForm}
                  onChange={setAssessmentForm}
                  onSubmit={handleSaveAssessment}
                  saving={savingAssessment}
                  readOnly={isInstructor}
                />
                <PhysicalEvolutionSection history={anamnesisHistory} />
                <ReassessmentHistorySection
                  key={`reassessment-${reassessmentFormState.key}`}
                  currentAnamnesis={anamnesis}
                  history={anamnesisHistory}
                  onCreateReassessment={handleCreateReassessment}
                  creating={creatingReassessment}
                  readOnly={isInstructor}
                  initialOpenForm={reassessmentFormState.open}
                />
                <EvolutionPhotosSection
                  studentId={student.id}
                  photos={evolutionPhotos}
                  allowDelete={!isInstructor}
                  onPhotosChanged={async () => {
                    const refreshed = await fetchStudentEvolutionPhotos(student.id)
                    setEvolutionPhotos(refreshed)
                  }}
                  onFeedback={showToast}
                  onError={(message) => setError(message)}
                />
              </>
            )
          })()}

          {activeTab === 'training' && (
            <>
              <WorkoutPlansSection
                studentId={student.id}
                plans={workoutPlans}
                allowDelete={!isInstructor}
                onCreatePlan={async (payload: WorkoutPlanPayload) => {
                  const created = await createStudentWorkout(student.id, payload)
                  const refreshed = await fetchStudentWorkouts(student.id)
                  setWorkoutPlans(refreshed)
                  return created
                }}
                onUpdatePlan={async (planId: string, payload: WorkoutPlanPayload) => {
                  const updated = await updateStudentWorkout(student.id, planId, payload)
                  const refreshed = await fetchStudentWorkouts(student.id)
                  setWorkoutPlans(refreshed)
                  return updated
                }}
                onDuplicatePlan={async (planId: string) => {
                  const copy = await duplicateStudentWorkout(student.id, planId)
                  const refreshed = await fetchStudentWorkouts(student.id)
                  setWorkoutPlans(refreshed)
                  return copy
                }}
                onDeletePlan={async (planId: string) => {
                  await deleteStudentWorkout(student.id, planId)
                  const refreshed = await fetchStudentWorkouts(student.id)
                  setWorkoutPlans(refreshed)
                }}
                onWorkoutsChanged={async () => {
                  const refreshed = await fetchStudentWorkouts(student.id)
                  setWorkoutPlans(refreshed)
                }}
                onFeedback={showToast}
                onError={(message) => setError(message)}
              />
              <StudentCreditsSection
                summary={creditsSummary}
                readOnly={isInstructor}
                onCreatePackage={async (payload) => {
                  await createStudentPackage(student.id, payload)
                  const refreshed = await fetchStudentCredits(student.id)
                  setCreditsSummary(refreshed)
                  showToast('Pacote de aulas criado')
                }}
                onCancelPackage={async (pkg) => {
                  await cancelStudentPackage(student.id, pkg.id)
                  const refreshed = await fetchStudentCredits(student.id)
                  setCreditsSummary(refreshed)
                  showToast('Pacote cancelado')
                }}
                onAdjustCredits={async (payload) => {
                  const refreshed = await adjustStudentCredits(student.id, payload)
                  setCreditsSummary(refreshed)
                  showToast('Saldo de reposição atualizado')
                }}
              />
              <StudentAttendanceSection
                key={`attendance-${sessionFormState.key}`}
                studentId={student.id}
                summary={attendanceSummary}
                creditsSummary={creditsSummary}
                updatingSessionId={updatingAttendanceId}
                instructors={instructors}
                availabilityHint={availabilityHint}
                intendedWeeklyFrequency={student.latestAnamnesis?.intendedWeeklyFrequency ?? null}
                readOnly={isInstructor}
                initialOpenForm={sessionFormState.open}
                onCreateSession={handleCreateSession}
                onCreateRecurringSessions={!isInstructor ? handleCreateRecurringSessions : undefined}
                onOpenNoteForDate={handleOpenNoteForDate}
                onUpdateAttendance={async (
                  session: TrainingSessionItem,
                  nextStatus: TrainingSessionStatus,
                ) => {
                  setUpdatingAttendanceId(session.id)
                  try {
                    await updateSessionAttendance(session.id, { status: nextStatus })
                    const [refreshedAttendance, refreshedCredits] = await Promise.all([
                      fetchStudentAttendance(student.id),
                      fetchStudentCredits(student.id).catch(() => creditsSummary),
                    ])
                    setAttendanceSummary(refreshedAttendance)
                    setCreditsSummary(refreshedCredits)
                    showToast('Presença atualizada')
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : 'Erro ao atualizar presença.',
                    )
                  } finally {
                    setUpdatingAttendanceId(null)
                  }
                }}
              />
              <TrainingNotesTab
                key={`notes-${noteDraft.key}`}
                notes={trainingNotes}
                onCreateNote={handleCreateTrainingNote}
                onUpdateNote={handleUpdateTrainingNote}
                onDeleteNote={handleDeleteTrainingNote}
                submitting={savingTrainingNote}
                deletingId={deletingTrainingNoteId}
                allowDelete={!isInstructor}
                initialOpenForm={noteDraft.open}
                initialSessionDate={noteDraft.sessionDate}
              />
            </>
          )}

          {activeTab === 'billing' && !isInstructor && (
            <StudentBillingSection
              key={`billing-${paymentFormState.key}`}
              studentId={student.id}
              studentName={student.fullName}
              studentPhone={student.phone}
              payments={payments}
              planName={student.planName}
              monthlyFeeCents={student.monthlyFeeCents}
              billingDueDay={student.billingDueDay}
              planTemplates={planTemplates}
              updatingPaymentId={updatingPaymentId}
              initialOpenForm={paymentFormState.open}
              initialOpenPlanForm={paymentFormState.openPlan}
              onCreatePayment={handleCreatePayment}
              onMarkPaid={handleMarkPaid}
              onReopenPayment={handleReopenPayment}
              onCancelPayment={handleCancelPayment}
              onIssuePix={handleIssuePix}
              onSaveBillingPlan={handleSaveBillingPlan}
            />
          )}

          {activeTab === 'medical' && anamnesis && <MedicalTab anamnesis={anamnesis} />}

          {activeTab === 'activity' && anamnesis && <ActivityTab anamnesis={anamnesis} />}

          {activeTab === 'personal' && studentForm && (
            <PersonalTab
              student={student}
              studentForm={studentForm}
              editing={editingStudent}
              saving={savingStudent}
              deleting={deleting}
              onToggleEdit={() => setEditingStudent((prev) => !prev)}
              onChange={setStudentForm}
              onSubmit={handleSaveStudent}
              onDelete={handleDelete}
              readOnly={isInstructor}
            />
          )}

          {activeTab === 'consent' && anamnesis && (
            <ConsentTab
              anamnesis={anamnesis}
              onExportDataJson={handleExportDataJson}
              exportingDataJson={exportingDataJson}
              allowExport={!isInstructor}
              communicationsOptIn={student.communicationsOptIn ?? true}
              onToggleCommunicationsOptIn={async (optIn) => {
                try {
                  const updated = await updateStudentCommunicationsOptIn(student.id, optIn)
                  setStudent(updated)
                  showToast(
                    optIn
                      ? 'Lembretes automáticos ativados para o aluno'
                      : 'Lembretes automáticos pausados (opt-out LGPD)',
                  )
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : 'Erro ao atualizar preferência de lembretes.',
                  )
                }
              }}
            />
          )}
        </div>

        {anamnesis && (
          <section className="flex items-center justify-between rounded-xl border border-mk-rule bg-white px-5 py-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-mk-rule bg-mk-surface text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-gold">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-mk-ink dark:text-mk-ivory">
                  Última atualização da ficha
                </p>
                <p className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                  Sincronizada com a anamnese MK STUDIO
                </p>
              </div>
            </div>
            <span className="rounded border border-mk-rule bg-mk-surface px-2 py-0.5 font-mono text-[10px] text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
              {formatDateTimeBR(anamnesis.updatedAt)}
            </span>
          </section>
        )}

        <footer className="pb-2 pt-3 text-center">
          <p className="font-mono text-[10px] tracking-[0.12em] text-mk-muted dark:text-mk-dark-muted">
            MK STUDIO · Piracaia — SP
          </p>
        </footer>
      </div>
    </AppShell>
  )
}
