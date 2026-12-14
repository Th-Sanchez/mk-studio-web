import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Contact,
  Dumbbell,
  FileDown,
  FileSignature,
  Loader2,
  MessageCircle,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { ApiError } from '../services/api'
import { getStoredAdminUser, isInstructorUser } from '../services/authService'
import {
  fetchStudentPayments,
  markPaymentPaid,
  type PaymentItem,
} from '../services/billingService'
import {
  fetchStudentAttendance,
  updateSessionAttendance,
  type StudentAttendanceSummary,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../services/scheduleService'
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
  updateStudentStatus,
  updateStudentTrainingNote,
} from '../services/studentService'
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
import { MedicalTab } from './student-detail/MedicalTab'
import { PersonalTab } from './student-detail/PersonalTab'
import { PhysicalEvolutionSection } from './student-detail/PhysicalEvolutionSection'
import { ReassessmentHistorySection } from './student-detail/ReassessmentHistorySection'
import { StudentAttendanceSection } from './student-detail/StudentAttendanceSection'
import { StudentBillingSection } from './student-detail/StudentBillingSection'
import { TrainingNotesTab } from './student-detail/TrainingNotesTab'

const DETAIL_TABS = [
  { id: 'assessment', label: 'Avaliação & Notas', Icon: Activity },
  { id: 'training', label: 'Treinos & Notas', Icon: NotebookPen },
  { id: 'medical', label: 'Histórico Médico', Icon: Stethoscope },
  { id: 'activity', label: 'Atividade & Objetivos', Icon: Target },
  { id: 'personal', label: 'Cadastro & Emergência', Icon: Contact },
  { id: 'consent', label: 'Termo & Assinatura', Icon: FileSignature },
] as const

function sortTrainingNotes(items: TrainingNoteItem[]): TrainingNoteItem[] {
  return [...items].sort((a, b) => {
    const byDate = b.sessionDate.localeCompare(a.sessionDate)
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt)
  })
}

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isInstructor = isInstructorUser(getStoredAdminUser())

  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [anamnesisHistory, setAnamnesisHistory] = useState<AnamnesisHistoryItem[]>([])
  const [trainingNotes, setTrainingNotes] = useState<TrainingNoteItem[]>([])
  const [attendanceSummary, setAttendanceSummary] = useState<StudentAttendanceSummary | null>(null)
  const [updatingAttendanceId, setUpdatingAttendanceId] = useState<string | null>(null)
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<DetailTab>('assessment')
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
      fetchStudentAttendance(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) throw err
        return null
      }),
      isInstructor
        ? Promise.resolve([])
        : fetchStudentPayments(id).catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) throw err
            return [] as PaymentItem[]
          }),
    ])
      .then(([detail, history, notes, attendance, studentPayments]) => {
        if (cancelled) return
        setStudent(detail)
        setAnamnesisHistory(history)
        setTrainingNotes(sortTrainingNotes(notes))
        setAttendanceSummary(attendance)
        setPayments(studentPayments)
        syncForms(detail)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          // Logout e redirecionamento são feitos pelo SessionWatcher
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

  function showToast(msg: string) {
    setFeedback(msg)
    window.setTimeout(() => setFeedback(null), 3000)
  }

  async function handleStatusChange(nextStatus: StudentStatus) {
    if (!student || student.status === nextStatus) return
    setUpdatingStatus(true)
    try {
      const updated = await updateStudentStatus(student.id, nextStatus)
      setStudent(updated)
      syncForms(updated)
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
      nextIndex = (currentIndex + 1) % DETAIL_TABS.length
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + DETAIL_TABS.length) % DETAIL_TABS.length
    } else if (e.key === 'Home') {
      nextIndex = 0
    } else if (e.key === 'End') {
      nextIndex = DETAIL_TABS.length - 1
    }

    if (nextIndex === null) return
    e.preventDefault()
    const nextTabId = DETAIL_TABS[nextIndex].id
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-mk-alabaster text-mk-stone dark:bg-black dark:text-mk-stone-dark">
        <Loader2 className="h-6 w-6 animate-spin text-mk-gold" />
        <p className="mt-2 text-sm">Carregando dossiê...</p>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-mk-alabaster px-4 py-12 text-center dark:bg-black">
        <p className="text-sm text-rose-700 dark:text-rose-300">
          {error || 'Aluno não encontrado.'}
        </p>
        <Link
          to="/alunos"
          className="mt-4 inline-flex items-center gap-1.5 rounded-[4px] bg-mk-gold px-4 py-2 text-xs font-bold uppercase tracking-wider text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para lista
        </Link>
      </div>
    )
  }

  const anamnesis = student.latestAnamnesis
  const shortRegCode = `REG #MK-${student.id.slice(0, 6).toUpperCase()}`

  return (
    <div className="min-h-screen bg-mk-alabaster pb-16 transition-colors dark:bg-black">
      <header className="sticky top-0 z-30 border-b border-mk-hairline/70 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl dark:border-white/12 dark:bg-black/95">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-2 px-4">
          <Link
            to="/alunos"
            className="inline-flex h-10 items-center gap-1.5 rounded-[4px] px-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-black transition hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Alunos</span>
          </Link>

          <div className="flex flex-col items-center text-center">
            <span className="text-[9px] font-semibold uppercase leading-none tracking-[0.25em] text-mk-gold-text dark:text-mk-gold">
              MK STUDIO
            </span>
            <h1 className="mt-0.5 whitespace-nowrap font-serif text-xs font-semibold uppercase leading-tight tracking-[0.15em] text-black dark:text-mk-ivory">
              Dossiê do Aluno
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {!isInstructor && (
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exportingPdf}
                aria-label="Exportar ficha em PDF"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-mk-hairline bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-black transition hover:border-black disabled:opacity-60 dark:border-white/15 dark:bg-mk-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-mk-gold-text dark:text-mk-gold" />
                ) : (
                  <FileDown className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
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
              className="inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-[#15803D] px-3 text-[11px] font-semibold tracking-wider text-white shadow-[0_1px_4px_rgba(21,128,61,0.2)] transition hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-sm items-center justify-between rounded-[4px] bg-black px-4 py-3 text-white shadow-2xl dark:border dark:border-mk-gold/40 dark:bg-mk-charcoal"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-mk-gold" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wide">{feedback}</span>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-widest text-mk-gold">
            MK • SYNC
          </span>
        </div>
      )}

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {error && (
          <div
            role="alert"
            className="rounded-[4px] border border-rose-300 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        <section className="relative overflow-hidden rounded-[4px] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border dark:border-white/12 dark:bg-mk-charcoal">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-mk-gold via-mk-gold-text to-transparent" />

          <div className="mb-2 flex items-start justify-between gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-0.5 ${
                student.status === 'NEW'
                  ? 'bg-[#FFF8E7] text-mk-gold-text dark:bg-mk-gold/15 dark:text-mk-gold'
                  : student.status === 'ACTIVE'
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-mk-alabaster text-mk-stone dark:bg-white/10 dark:text-mk-stone-dark'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  student.status === 'NEW'
                    ? 'animate-pulse bg-mk-gold'
                    : student.status === 'ACTIVE'
                      ? 'bg-emerald-500'
                      : 'bg-mk-stone'
                }`}
              />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                {STATUS_LABELS[student.status]}
              </span>
            </div>

            <span className="font-mono text-[10px] uppercase tracking-wider text-mk-stone dark:text-mk-stone-dark">
              {shortRegCode}
            </span>
          </div>

          <h2 className="mb-1 font-serif text-[26px] font-semibold leading-tight tracking-tight text-black dark:text-mk-ivory">
            {student.fullName}
          </h2>

          <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mk-stone dark:text-mk-stone-dark">
            <span>
              {student.age} anos ({formatDateBR(student.birthDate)})
            </span>
            <span className="text-mk-hairline dark:text-white/20">•</span>
            <span>{GENDER_LABELS[student.gender]}</span>
            <span className="text-mk-hairline dark:text-white/20">•</span>
            <span className="font-medium text-black dark:text-mk-ivory">
              {formatPhone(student.phone)}
            </span>
          </p>

          {anamnesis && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-[3px] bg-mk-alabaster px-2.5 py-1 text-black dark:bg-white/8 dark:text-mk-ivory">
                <Dumbbell className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
                <span className="text-[11px] font-medium tracking-wide">
                  {anamnesis.primaryGoal === 'OTHER' && anamnesis.primaryGoalOther
                    ? anamnesis.primaryGoalOther
                    : PRIMARY_GOAL_LABELS[anamnesis.primaryGoal]}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-[3px] bg-mk-alabaster px-2.5 py-1 text-black dark:bg-white/8 dark:text-mk-ivory">
                <Calendar className="h-3.5 w-3.5 text-mk-gold-text dark:text-mk-gold" />
                <span className="text-[11px] font-medium tracking-wide">
                  {anamnesis.intendedWeeklyFrequency}x / semana
                </span>
              </div>
              <span className="ml-auto self-center text-[10px] uppercase tracking-widest text-mk-stone dark:text-mk-stone-dark">
                CAD. {formatDateBR(student.createdAt)}
              </span>
            </div>
          )}

          {!isInstructor && (
            <div className="-mx-5 -mb-5 bg-mk-alabaster/70 px-5 py-3 dark:bg-white/5">
              <div className="mb-2 flex items-center justify-between">
                <span
                  id="student-status-label"
                  className="text-[10px] font-bold uppercase tracking-[0.18em] text-mk-stone dark:text-mk-stone-dark"
                >
                  Status Cadastral
                </span>
                <span className="text-[9px] font-medium uppercase tracking-wider text-mk-gold-text dark:text-mk-gold">
                  Atualizado {formatDateBR(student.updatedAt)}
                </span>
              </div>
              <div
                role="group"
                aria-labelledby="student-status-label"
                className="grid grid-cols-3 gap-1 rounded-[4px] bg-white p-1 shadow-xs dark:bg-mk-elevated"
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
                      className={`flex items-center justify-center gap-1.5 rounded-[3px] py-1.5 text-[11px] uppercase tracking-wider transition-all ${
                        isSelected
                          ? 'bg-black font-bold text-white shadow-xs dark:bg-mk-gold dark:text-black'
                          : 'font-medium text-mk-stone hover:text-black dark:text-mk-stone-dark dark:hover:text-mk-ivory'
                      }`}
                    >
                      {isSelected && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            s === 'INACTIVE' ? 'bg-mk-stone' : 'bg-mk-gold dark:bg-black'
                          }`}
                        />
                      )}
                      {STATUS_LABELS[s]}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {anamnesis && anamnesis.healthAlerts.length > 0 && (
          <section className="relative overflow-hidden rounded-[4px] bg-[#FFFDF5] p-4 shadow-[0_1px_8px_rgba(221,164,34,0.08)] dark:border dark:border-amber-700/40 dark:bg-amber-950/30">
            <div className="absolute inset-y-0 left-0 w-[4px] bg-mk-gold" />
            <div className="pl-2">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-mk-gold-text dark:text-mk-gold" />
                  <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#92400E] dark:text-amber-300">
                    Alertas de Saúde e Lesões ({anamnesis.healthAlerts.length})
                  </h3>
                </div>
                <span className="shrink-0 rounded-[3px] bg-[#FEF3C7] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#92400E] dark:bg-amber-900/60 dark:text-amber-200">
                  Atenção Clínica
                </span>
              </div>

              <ul className="space-y-1.5">
                {anamnesis.healthAlerts.map((alert, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97706] dark:bg-mk-gold" />
                    <span className="text-xs font-semibold text-black dark:text-mk-ivory">
                      {alert}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <nav aria-label="Abas do dossiê" className="-mx-4 overflow-x-auto px-4 py-1">
          <div role="tablist" aria-label="Seções do dossiê" className="flex min-w-max items-center gap-2">
            {DETAIL_TABS.map(({ id: tabId, label, Icon }, index) => {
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
                  className={`flex items-center gap-1.5 rounded-[3px] px-3.5 py-2 text-[11px] uppercase tracking-wider transition-all ${
                    active
                      ? 'bg-black font-semibold text-white shadow-xs dark:bg-mk-gold dark:text-black'
                      : 'bg-white font-medium text-mk-stone shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:text-black dark:border dark:border-white/10 dark:bg-mk-charcoal dark:text-mk-stone-dark dark:hover:text-mk-ivory'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-mk-gold dark:text-black' : 'text-mk-stone dark:text-mk-stone-dark'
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
          {activeTab === 'assessment' && anamnesis && (
            <>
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
                currentAnamnesis={anamnesis}
                history={anamnesisHistory}
                onCreateReassessment={handleCreateReassessment}
                creating={creatingReassessment}
                readOnly={isInstructor}
              />
            </>
          )}

          {activeTab === 'training' && (
            <>
              <StudentAttendanceSection
                studentId={student.id}
                summary={attendanceSummary}
                updatingSessionId={updatingAttendanceId}
                onUpdateAttendance={async (
                  session: TrainingSessionItem,
                  nextStatus: TrainingSessionStatus,
                ) => {
                  setUpdatingAttendanceId(session.id)
                  try {
                    await updateSessionAttendance(session.id, { status: nextStatus })
                    const refreshed = await fetchStudentAttendance(student.id)
                    setAttendanceSummary(refreshed)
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
                notes={trainingNotes}
                onCreateNote={handleCreateTrainingNote}
                onUpdateNote={handleUpdateTrainingNote}
                onDeleteNote={handleDeleteTrainingNote}
                submitting={savingTrainingNote}
                deletingId={deletingTrainingNoteId}
                allowDelete={!isInstructor}
              />
            </>
          )}

          {activeTab === 'medical' && anamnesis && <MedicalTab anamnesis={anamnesis} />}

          {activeTab === 'activity' && anamnesis && <ActivityTab anamnesis={anamnesis} />}

          {activeTab === 'personal' && studentForm && (
            <>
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
              {!isInstructor && (
                <StudentBillingSection
                  studentId={student.id}
                  payments={payments}
                  updatingPaymentId={updatingPaymentId}
                  onMarkPaidPix={async (payment) => {
                    setUpdatingPaymentId(payment.id)
                    try {
                      await markPaymentPaid(payment.id, { paymentMethod: 'PIX' })
                      const refreshed = await fetchStudentPayments(student.id)
                      setPayments(refreshed)
                      showToast('Pagamento registrado')
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : 'Erro ao atualizar pagamento.',
                      )
                    } finally {
                      setUpdatingPaymentId(null)
                    }
                  }}
                />
              )}
            </>
          )}

          {activeTab === 'consent' && anamnesis && (
            <ConsentTab
              anamnesis={anamnesis}
              onExportDataJson={handleExportDataJson}
              exportingDataJson={exportingDataJson}
              allowExport={!isInstructor}
            />
          )}
        </div>

        {anamnesis && (
          <section className="flex items-center justify-between rounded-[4px] bg-white p-4 shadow-[0_1px_6px_rgba(0,0,0,0.03)] dark:border dark:border-white/10 dark:bg-mk-charcoal">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mk-alabaster text-mk-gold-text dark:bg-mk-elevated dark:text-mk-gold">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-black dark:text-mk-ivory">
                  Última Atualização da Ficha
                </p>
                <p className="text-[10px] text-mk-stone dark:text-mk-stone-dark">
                  Sincronizada com a anamnese MK STUDIO
                </p>
              </div>
            </div>
            <span className="rounded-[3px] bg-mk-alabaster px-2 py-1 font-mono text-[10px] text-mk-stone dark:bg-mk-elevated dark:text-mk-stone-dark">
              {formatDateTimeBR(anamnesis.updatedAt)}
            </span>
          </section>
        )}

        <footer className="space-y-1.5 pb-2 pt-4 text-center">
          <div className="flex items-center justify-center gap-2 text-mk-gold-text/60 dark:text-mk-gold/60">
            <span className="h-px w-6 bg-mk-gold/40" />
            <Sparkles className="h-3 w-3" />
            <span className="h-px w-6 bg-mk-gold/40" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-black dark:text-mk-ivory">
            MK STUDIO • Protocolo Privativo • Piracaia — SP
          </p>
          <p className="text-[9px] uppercase tracking-[0.18em] text-mk-stone dark:text-mk-stone-dark">
            Sistema Exclusivo de Gestão e Condicionamento Individualizado
          </p>
        </footer>
      </main>
    </div>
  )
}
