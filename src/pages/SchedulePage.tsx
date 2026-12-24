import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  NotebookPen,
  Pencil,
  Plus,
  Repeat,
  TicketCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ApiError } from '../services/api'
import {
  clearLocalSession,
  getStoredAdminUser,
  isInstructorUser,
} from '../services/authService'
import {
  fetchStudentCredits,
  type StudentCreditsSummary,
} from '../services/creditsService'
import {
  fetchStudioSettings,
  type StudioSettings,
} from '../services/settingsService'
import {
  TRAINING_SESSION_STATUS_LABELS,
  cancelFutureTrainingSessions,
  createRecurringTrainingSessions,
  createTrainingSession,
  deleteTrainingSession,
  listTrainingSessions,
  updateSessionAttendance,
  updateTrainingSession,
  type DayOfWeekKey,
  type SessionMutationScope,
  type TrainingSessionItem,
  type TrainingSessionStatus,
} from '../services/scheduleService'
import { fetchStudents } from '../services/studentService'
import { listTeamUsers, type TeamUser } from '../services/userService'
import type { StudentListItem } from '../types/anamnesis'
import { buildWhatsAppUrl, formatDateBR } from '../utils/formatters'
import {
  RECURRENCE_WEEKS_OPTIONS,
  WEEKDAY_OPTIONS,
  suggestDaysOfWeek,
} from '../utils/recurrence'

type ViewMode = 'week' | 'list'

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const INPUT_CLASS =
  'w-full rounded-lg border border-mk-input bg-white px-3 py-2 text-sm text-mk-ink focus:border-mk-ink focus:outline-none disabled:cursor-not-allowed disabled:bg-mk-surface disabled:text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold dark:disabled:bg-mk-dark-bg'

const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-mk-muted dark:text-mk-dark-muted'

const SESSION_DOT_CLASS: Record<TrainingSessionStatus, string> = {
  SCHEDULED: 'bg-mk-gold',
  COMPLETED: 'bg-mk-emerald',
  MISSED: 'bg-mk-crimson',
  CANCELED: 'bg-mk-muted/60',
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekBounds(weekOffset: number): { from: string; to: string } {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToMonday + weekOffset * 7,
  )
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6,
  )
  return {
    from: toIsoDate(monday),
    to: toIsoDate(sunday),
  }
}

function getWeekDays(fromIso: string): Array<{ iso: string; label: string; dayNum: string }> {
  const [year, month, day] = fromIso.split('-').map(Number)
  return WEEKDAY_LABELS.map((label, idx) => {
    const date = new Date(year, month - 1, day + idx)
    return {
      iso: toIsoDate(date),
      label,
      dayNum: String(date.getDate()).padStart(2, '0'),
    }
  })
}

function formatTimeShort(raw: string): string {
  return raw.slice(0, 5)
}

function getInitials(name: string | null | undefined): string {
  if (!name) return ''
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getHealthAlertSummary(student: StudentListItem | undefined): string | null {
  if (!student || !student.hasHealthAlerts) return null
  if (student.healthAlerts.length > 0) {
    return student.healthAlerts.join(' · ')
  }
  return 'Atenção clínica registrada na anamnese.'
}

function getInitialViewMode(): ViewMode {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(min-width: 1024px)').matches ? 'week' : 'list'
  }
  return 'list'
}

export function SchedulePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = getStoredAdminUser()
  const isInstructor = isInstructorUser(currentUser)

  const studentFilterId = searchParams.get('studentId') || ''
  const instructorFilterId = searchParams.get('instructorId') || ''
  const todayIso = useMemo(() => toIsoDate(new Date()), [])

  const [weekOffset, setWeekOffset] = useState(0)
  const weekBounds = useMemo(() => getWeekBounds(weekOffset), [weekOffset])
  const weekDays = useMemo(() => getWeekDays(weekBounds.from), [weekBounds.from])

  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode)
  const [sessions, setSessions] = useState<TrainingSessionItem[]>([])
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([])
  const [studioSettings, setStudioSettings] = useState<StudioSettings | null>(null)
  const [statusFilter, setStatusFilter] = useState<TrainingSessionStatus | 'ALL'>('ALL')
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)

  const requestKey = `${weekBounds.from}:${weekBounds.to}:${studentFilterId}`
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const loading = loadedKey !== requestKey

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(
    () => !isInstructor && searchParams.get('new') === '1',
  )
  const [editingSession, setEditingSession] = useState<TrainingSessionItem | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState(() => studentFilterId)
  const [selectedStudentCredits, setSelectedStudentCredits] = useState<StudentCreditsSummary | null>(null)
  const [selectedInstructorId, setSelectedInstructorId] = useState('')
  const [sessionDate, setSessionDate] = useState(() => toIsoDate(new Date()))
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('09:00')
  const [notes, setNotes] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceDays, setRecurrenceDays] = useState<DayOfWeekKey[]>(() =>
    suggestDaysOfWeek(null, toIsoDate(new Date())),
  )
  const [recurrenceWeeks, setRecurrenceWeeks] = useState<number>(4)
  const [skipConflicts, setSkipConflicts] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busySessionId, setBusySessionId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadSessions() {
      try {
        const list = await listTrainingSessions({
          from: weekBounds.from,
          to: weekBounds.to,
          studentId: studentFilterId || undefined,
        })
        if (!active) return
        setSessions(list)
        setErrorMessage(null)
      } catch (err) {
        if (!active) return
        if (err instanceof ApiError && err.status === 401) {
          clearLocalSession()
          navigate('/login', { replace: true })
          return
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar a agenda de sessões.',
        )
      } finally {
        if (active) setLoadedKey(requestKey)
      }
    }

    void loadSessions()
    return () => {
      active = false
    }
  }, [weekBounds.from, weekBounds.to, studentFilterId, requestKey, navigate])

  useEffect(() => {
    let active = true

    Promise.all([
      fetchStudents({ page: 0, size: 100 }).catch(() => null),
      isInstructor ? Promise.resolve([] as TeamUser[]) : listTeamUsers().catch(() => [] as TeamUser[]),
      isInstructor ? Promise.resolve(null) : fetchStudioSettings().catch(() => null),
    ]).then(([studentsRes, usersRes, settingsRes]) => {
      if (!active) return
      if (studentsRes) setStudents(studentsRes.content)
      setTeamUsers(usersRes)
      setStudioSettings(settingsRes)
    })

    return () => {
      active = false
    }
  }, [isInstructor])

  useEffect(() => {
    if (!showForm || !selectedStudentId) {
      return
    }
    let active = true
    Promise.resolve()
      .then(() => fetchStudentCredits(selectedStudentId))
      .then((res) => {
        if (active) setSelectedStudentCredits(res)
      })
      .catch(() => {
        if (active) setSelectedStudentCredits(null)
      })
    return () => {
      active = false
    }
  }, [showForm, selectedStudentId])

  const studentsById = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students],
  )

  const instructorsById = useMemo(
    () => new Map(teamUsers.map((user) => [user.id, user])),
    [teamUsers],
  )

  const activeInstructors = useMemo(
    () => teamUsers.filter((member) => member.active),
    [teamUsers],
  )

  const instructorFilteredSessions = useMemo(
    () =>
      sessions.filter((item) =>
        instructorFilterId ? item.instructorId === instructorFilterId : true,
      ),
    [sessions, instructorFilterId],
  )

  const filteredSessions = useMemo(
    () =>
      instructorFilteredSessions.filter((item) =>
        statusFilter === 'ALL' ? true : item.status === statusFilter,
      ),
    [instructorFilteredSessions, statusFilter],
  )

  const summary = useMemo(() => {
    let scheduled = 0
    let completed = 0
    let missed = 0
    for (const s of instructorFilteredSessions) {
      if (s.status === 'SCHEDULED') scheduled++
      else if (s.status === 'COMPLETED') completed++
      else if (s.status === 'MISSED') missed++
    }
    const denom = completed + missed
    const rate = denom === 0 ? 0 : Math.round((completed * 1000) / denom) / 10
    return { scheduled, completed, missed, rate }
  }, [instructorFilteredSessions])

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, TrainingSessionItem[]>()
    for (const item of filteredSessions) {
      const existing = groups.get(item.sessionDate)
      if (existing) {
        existing.push(item)
      } else {
        groups.set(item.sessionDate, [item])
      }
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [filteredSessions])

  const sessionsByDayIso = useMemo(() => {
    const map = new Map<string, TrainingSessionItem[]>()
    for (const item of filteredSessions) {
      const existing = map.get(item.sessionDate)
      if (existing) existing.push(item)
      else map.set(item.sessionDate, [item])
    }
    return map
  }, [filteredSessions])

  const visibleWeekDays = useMemo(() => {
    const sundayIso = weekDays[6].iso
    const hasSundaySession = (sessionsByDayIso.get(sundayIso)?.length ?? 0) > 0
    return hasSundaySession ? weekDays : weekDays.slice(0, 6)
  }, [weekDays, sessionsByDayIso])

  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = filteredSessions.find((item) => item.id === selectedSessionId)
      if (found) return found
    }
    return filteredSessions[0] ?? null
  }, [filteredSessions, selectedSessionId])

  const filteredStudentName = useMemo(() => {
    if (!studentFilterId) return null
    return (
      studentsById.get(studentFilterId)?.fullName ??
      sessions.find((item) => item.studentId === studentFilterId)?.studentFullName ??
      'aluno selecionado'
    )
  }, [studentFilterId, studentsById, sessions])

  const filteredInstructorName = useMemo(() => {
    if (!instructorFilterId) return null
    return (
      instructorsById.get(instructorFilterId)?.name ??
      sessions.find((item) => item.instructorId === instructorFilterId)?.instructorName ??
      'instrutor selecionado'
    )
  }, [instructorFilterId, instructorsById, sessions])

  function openCreateForm() {
    const initialDate =
      todayIso >= weekBounds.from && todayIso <= weekBounds.to ? todayIso : weekBounds.from
    const studentFreq = studentsById.get(studentFilterId)?.intendedWeeklyFrequency ?? null
    setEditingSession(null)
    setSelectedStudentId(studentFilterId)
    setSelectedInstructorId(instructorFilterId)
    setSessionDate(initialDate)
    setStartTime('08:00')
    setEndTime('09:00')
    setNotes('')
    setIsRecurring(false)
    setRecurrenceWeeks(4)
    setSkipConflicts(true)
    setRecurrenceDays(suggestDaysOfWeek(studentFreq, initialDate))
    setErrorMessage(null)
    setShowForm(true)
  }

  function handleStudentSelectChange(nextStudentId: string) {
    setSelectedStudentId(nextStudentId)
    if (isRecurring) {
      const freq = studentsById.get(nextStudentId)?.intendedWeeklyFrequency ?? null
      setRecurrenceDays(suggestDaysOfWeek(freq, sessionDate))
    }
  }

  function handleToggleRecurring(checked: boolean) {
    setIsRecurring(checked)
    if (checked) {
      const freq = studentsById.get(selectedStudentId)?.intendedWeeklyFrequency ?? null
      setRecurrenceDays(suggestDaysOfWeek(freq, sessionDate))
    }
  }

  function toggleRecurrenceDay(day: DayOfWeekKey) {
    setRecurrenceDays((prev) => {
      const exists = prev.includes(day)
      const nextSet = new Set(exists ? prev.filter((item) => item !== day) : [...prev, day])
      return WEEKDAY_OPTIONS.map((opt) => opt.key).filter((key) => nextSet.has(key))
    })
  }

  function openEditForm(session: TrainingSessionItem) {
    setEditingSession(session)
    setSelectedStudentId(session.studentId)
    setSelectedInstructorId(session.instructorId ?? '')
    setSessionDate(session.sessionDate)
    setStartTime(formatTimeShort(session.startTime))
    setEndTime(formatTimeShort(session.endTime))
    setNotes(session.notes ?? '')
    setErrorMessage(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingSession(null)
  }

  function clearUrlFilters() {
    const next = new URLSearchParams(searchParams)
    next.delete('studentId')
    next.delete('instructorId')
    setSearchParams(next)
  }

  function handleInstructorFilterChange(nextInstructorId: string) {
    const next = new URLSearchParams(searchParams)
    if (nextInstructorId) next.set('instructorId', nextInstructorId)
    else next.delete('instructorId')
    setSearchParams(next)
  }

  function sortSessions(list: TrainingSessionItem[]): TrainingSessionItem[] {
    return [...list].sort((a, b) => {
      const byDate = a.sessionDate.localeCompare(b.sessionDate)
      return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime)
    })
  }

  async function handleSubmitSession(e: FormEvent) {
    e.preventDefault()
    if (!editingSession && !selectedStudentId) {
      setErrorMessage('Selecione o aluno para agendar a sessão.')
      return
    }
    setSaving(true)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      if (editingSession) {
        const updated = await updateTrainingSession(editingSession.id, {
          instructorId: selectedInstructorId || null,
          sessionDate,
          startTime,
          endTime,
          notes: notes.trim() || null,
        })
        setSessions((prev) => {
          const inCurrentRange =
            updated.sessionDate >= weekBounds.from &&
            updated.sessionDate <= weekBounds.to &&
            (!studentFilterId || updated.studentId === studentFilterId)
          if (!inCurrentRange) {
            return prev.filter((item) => item.id !== updated.id)
          }
          return sortSessions(prev.map((item) => (item.id === updated.id ? updated : item)))
        })
        setSelectedSessionId(updated.id)
        closeForm()
        setFeedbackMessage(
          `Sessão de ${updated.studentFullName} atualizada para ${formatDateBR(updated.sessionDate)}.`,
        )
      } else if (isRecurring) {
        if (recurrenceDays.length === 0) {
          setErrorMessage('Selecione ao menos um dia da semana.')
          setSaving(false)
          return
        }
        const created = await createRecurringTrainingSessions({
          studentId: selectedStudentId,
          instructorId: selectedInstructorId || null,
          startDate: sessionDate,
          daysOfWeek: recurrenceDays,
          weeks: recurrenceWeeks,
          startTime,
          endTime,
          skipConflicts,
          notes: notes.trim() || null,
        })
        const inRange = created.sessions.filter(
          (item) =>
            item.sessionDate >= weekBounds.from &&
            item.sessionDate <= weekBounds.to &&
            (!studentFilterId || item.studentId === studentFilterId),
        )
        if (inRange.length > 0) {
          setSessions((prev) => sortSessions([...prev, ...inRange]))
          setSelectedSessionId(inRange[0].id)
        }
        setNotes('')
        setIsRecurring(false)
        closeForm()
        const skippedSuffix =
          created.skippedCount > 0
            ? ` (${created.skippedCount} ${created.skippedCount === 1 ? 'conflito pulado' : 'conflitos pulados'})`
            : ''
        setFeedbackMessage(
          `${created.createdCount} ${created.createdCount === 1 ? 'sessão recorrente agendada' : 'sessões recorrentes agendadas'}${skippedSuffix}.`,
        )
      } else {
        const created = await createTrainingSession({
          studentId: selectedStudentId,
          instructorId: selectedInstructorId || null,
          sessionDate,
          startTime,
          endTime,
          notes: notes.trim() || null,
        })
        if (
          created.sessionDate >= weekBounds.from &&
          created.sessionDate <= weekBounds.to &&
          (!studentFilterId || created.studentId === studentFilterId)
        ) {
          setSessions((prev) => sortSessions([...prev, created]))
          setSelectedSessionId(created.id)
        }
        setNotes('')
        closeForm()
        setFeedbackMessage(
          `Sessão agendada para ${created.studentFullName} em ${formatDateBR(created.sessionDate)}.`,
        )
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : editingSession
            ? 'Não foi possível atualizar a sessão.'
            : 'Não foi possível agendar a sessão.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleAttendance(
    session: TrainingSessionItem,
    nextStatus: TrainingSessionStatus,
  ) {
    if (session.status === nextStatus) return
    setBusySessionId(session.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const updated = await updateSessionAttendance(session.id, { status: nextStatus })
      setSessions((prev) => prev.map((s) => (s.id === session.id ? updated : s)))
      setFeedbackMessage(
        `${updated.studentFullName}: status marcado como ${TRAINING_SESSION_STATUS_LABELS[updated.status]}.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao atualizar presença.',
      )
    } finally {
      setBusySessionId(null)
    }
  }

  async function handleCancelSeries(session: TrainingSessionItem) {
    setBusySessionId(session.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      const result = await cancelFutureTrainingSessions(session.id)
      const updatedById = new Map(result.sessions.map((item) => [item.id, item]))
      setSessions((prev) => prev.map((item) => updatedById.get(item.id) ?? item))
      setFeedbackMessage(
        `${result.canceledCount} ${result.canceledCount === 1 ? 'ocorrência cancelada' : 'ocorrências canceladas'} na série.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível cancelar a série.',
      )
    } finally {
      setBusySessionId(null)
    }
  }

  async function handleDelete(
    session: TrainingSessionItem,
    scope: SessionMutationScope = 'SINGLE',
  ) {
    setBusySessionId(session.id)
    setErrorMessage(null)
    setFeedbackMessage(null)

    try {
      await deleteTrainingSession(session.id, scope)
      setSessions((prev) => {
        if (scope === 'FUTURE' && session.recurrenceGroupId) {
          return prev.filter(
            (s) =>
              !(
                s.recurrenceGroupId === session.recurrenceGroupId &&
                s.sessionDate >= session.sessionDate &&
                (s.id === session.id || s.status !== 'COMPLETED')
              ),
          )
        }
        return prev.filter((s) => s.id !== session.id)
      })
      if (selectedSessionId === session.id) setSelectedSessionId(null)
      setConfirmDeleteId(null)
      setFeedbackMessage(
        scope === 'FUTURE' && session.recurrenceGroupId
          ? `Sessão de ${session.studentFullName} e futuras ocorrências excluídas.`
          : `Sessão de ${session.studentFullName} excluída.`,
      )
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível excluir a sessão.',
      )
    } finally {
      setBusySessionId(null)
    }
  }

  const selectedFormStudent = studentsById.get(selectedStudentId)
  const editingInstructorMissing =
    Boolean(editingSession?.instructorId) &&
    !activeInstructors.some((member) => member.id === editingSession?.instructorId)

  return (
    <AppShell
      breadcrumb="Painel › Agenda"
      title="Agenda de sessões"
      subtitle="Acompanhe horários, instrutores, alertas clínicos e presenças da semana."
      headerActions={
        !isInstructor ? (
          <button
            type="button"
            aria-expanded={showForm}
            onClick={() => (showForm ? closeForm() : openCreateForm())}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-3.5 text-xs font-medium text-white transition hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
          >
            {showForm ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
            )}
            <span>{showForm ? 'Fechar formulário' : 'Nova sessão'}</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {(studentFilterId || instructorFilterId) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-mk-gold/40 bg-mk-gold/5 px-4 py-2.5 text-xs text-mk-ink dark:border-mk-gold/30 dark:bg-mk-dark-surface dark:text-mk-ivory">
            <span>
              Filtrando agenda
              {filteredStudentName && (
                <>
                  {' '}
                  de <strong className="font-medium">{filteredStudentName}</strong>
                </>
              )}
              {filteredStudentName && filteredInstructorName && ' · '}
              {filteredInstructorName && (
                <>
                  {' '}
                  com instrutor <strong className="font-medium">{filteredInstructorName}</strong>
                </>
              )}
              .
            </span>
            <button
              type="button"
              onClick={clearUrlFilters}
              className="font-medium text-mk-gold-text hover:underline dark:text-mk-gold"
            >
              Mostrar todos
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-mk-crimson/30 bg-mk-crimson/5 px-4 py-3 text-sm text-mk-crimson dark:border-mk-crimson/40 dark:bg-mk-crimson/10"
          >
            {errorMessage}
          </div>
        )}

        {feedbackMessage && (
          <div
            role="status"
            className="rounded-xl border border-mk-emerald/30 bg-mk-emerald/5 px-4 py-3 text-sm text-mk-emerald dark:border-mk-emerald/40 dark:bg-mk-emerald/10"
          >
            {feedbackMessage}
          </div>
        )}

        {!isInstructor && showForm && (
          <section className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="mb-4 flex items-center justify-between border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
              <h3 className="flex items-center gap-2 font-display text-base font-medium text-mk-ink dark:text-mk-ivory">
                <Calendar className="h-4 w-4 text-mk-gold" aria-hidden="true" />
                {editingSession ? 'Editar sessão' : 'Agendar sessão'}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Cancelar formulário"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-mk-rule text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:text-mk-dark-muted dark:hover:text-mk-ivory"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitSession} className="grid gap-4 sm:grid-cols-2">
              {studioSettings && (
                <p className="text-[11px] text-mk-muted sm:col-span-2 dark:text-mk-dark-muted">
                  Funcionamento padrão:{' '}
                  <span className="font-mono tabular-nums">
                    {studioSettings.openingTime.slice(0, 5)}–{studioSettings.closingTime.slice(0, 5)}
                  </span>{' '}
                  · Duração padrão:{' '}
                  <span className="font-mono tabular-nums">
                    {studioSettings.defaultSessionDurationMinutes} min
                  </span>
                </p>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="schedule-student" className={LABEL_CLASS}>
                  Aluno
                </label>
                <select
                  id="schedule-student"
                  required
                  disabled={Boolean(editingSession)}
                  value={selectedStudentId}
                  onChange={(e) => handleStudentSelectChange(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Selecione um aluno...</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName}
                    </option>
                  ))}
                  {editingSession &&
                    !students.some((student) => student.id === editingSession.studentId) && (
                      <option value={editingSession.studentId}>
                        {editingSession.studentFullName}
                      </option>
                    )}
                </select>

                {selectedStudentId &&
                  selectedStudentCredits &&
                  selectedStudentCredits.studentId === selectedStudentId && (
                    <div
                      className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        (selectedStudentCredits.packages.length > 0 &&
                          selectedStudentCredits.totalAvailableCredits === 0) ||
                        (!editingSession &&
                          isRecurring &&
                          selectedStudentCredits.packages.length > 0 &&
                          recurrenceDays.length * recurrenceWeeks >
                            selectedStudentCredits.totalAvailableCredits)
                          ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'border-mk-rule bg-mk-surface/50 text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated/60 dark:text-mk-ivory'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <TicketCheck className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                        Saldo de créditos: {selectedStudentCredits.totalAvailableCredits}
                      </span>
                      <span className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        {selectedStudentCredits.packageCreditsRemaining} pacote ·{' '}
                        {selectedStudentCredits.makeupCreditsRemaining} reposição · janela{' '}
                        {selectedStudentCredits.cancellationNoticeHours}h
                      </span>
                    </div>
                  )}
              </div>

              <div>
                <label htmlFor="schedule-date" className={LABEL_CLASS}>
                  {isRecurring && !editingSession ? 'Data inicial' : 'Data da sessão'}
                </label>
                <input
                  id="schedule-date"
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="schedule-start" className={LABEL_CLASS}>
                    Início
                  </label>
                  <input
                    id="schedule-start"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => {
                      const nextStart = e.target.value
                      setStartTime(nextStart)
                      if (!editingSession && studioSettings && /^\d{2}:\d{2}$/.test(nextStart)) {
                        const [h, m] = nextStart.split(':').map(Number)
                        const total = h * 60 + m + studioSettings.defaultSessionDurationMinutes
                        if (total < 24 * 60) {
                          setEndTime(
                            `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
                          )
                        }
                      }
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="schedule-end" className={LABEL_CLASS}>
                    Término
                  </label>
                  <input
                    id="schedule-end"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="schedule-instructor" className={LABEL_CLASS}>
                  Instrutor (opcional)
                </label>
                <select
                  id="schedule-instructor"
                  value={selectedInstructorId}
                  onChange={(e) => setSelectedInstructorId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Sem instrutor definido</option>
                  {activeInstructors.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                  {editingInstructorMissing && editingSession?.instructorId && (
                    <option value={editingSession.instructorId}>
                      {editingSession.instructorName ?? 'Instrutor atual'}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="schedule-notes" className={LABEL_CLASS}>
                  Observações (opcional)
                </label>
                <input
                  id="schedule-notes"
                  type="text"
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Foco em membros inferiores / adaptação"
                  className={INPUT_CLASS}
                />
              </div>

              {!editingSession && (
                <div className="space-y-3 rounded-lg border border-mk-rule bg-mk-surface/50 p-3.5 sm:col-span-2 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="schedule-recurring"
                      className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-mk-ink dark:text-mk-ivory"
                    >
                      <input
                        id="schedule-recurring"
                        type="checkbox"
                        checked={isRecurring}
                        onChange={(e) => handleToggleRecurring(e.target.checked)}
                        className="h-4 w-4 rounded border-mk-input text-mk-ink focus:ring-mk-gold"
                      />
                      <Repeat className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                      <span>Repetir semanalmente</span>
                    </label>
                    {selectedFormStudent?.intendedWeeklyFrequency && (
                      <span className="text-[11px] text-mk-muted dark:text-mk-dark-muted">
                        Sugestão da anamnese:{' '}
                        <strong className="font-mono font-medium text-mk-ink dark:text-mk-ivory">
                          {selectedFormStudent.intendedWeeklyFrequency}x/semana
                        </strong>
                      </span>
                    )}
                  </div>

                  {isRecurring && (
                    <div className="grid gap-3 pt-1 sm:grid-cols-12 sm:items-end">
                      <div className="sm:col-span-7">
                        <span className={LABEL_CLASS}>Dias da semana</span>
                        <div
                          role="group"
                          aria-label="Dias da semana"
                          className="flex flex-wrap gap-1.5"
                        >
                          {WEEKDAY_OPTIONS.map((day) => {
                            const selected = recurrenceDays.includes(day.key)
                            return (
                              <button
                                key={day.key}
                                type="button"
                                aria-pressed={selected}
                                aria-label={day.fullLabel}
                                onClick={() => toggleRecurrenceDay(day.key)}
                                className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition ${
                                  selected
                                    ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                                    : 'border-mk-rule bg-white text-mk-muted hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                                }`}
                              >
                                {day.shortLabel}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="sm:col-span-5">
                        <label htmlFor="schedule-weeks" className={LABEL_CLASS}>
                          Semanas
                        </label>
                        <select
                          id="schedule-weeks"
                          value={recurrenceWeeks}
                          onChange={(e) => setRecurrenceWeeks(Number(e.target.value))}
                          className={INPUT_CLASS}
                        >
                          {RECURRENCE_WEEKS_OPTIONS.map((weeks) => (
                            <option key={weeks} value={weeks}>
                              {weeks} semanas
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-12">
                        <label
                          htmlFor="schedule-skip-conflicts"
                          className="inline-flex cursor-pointer items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted"
                        >
                          <input
                            id="schedule-skip-conflicts"
                            type="checkbox"
                            checked={skipConflicts}
                            onChange={(e) => setSkipConflicts(e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-mk-input text-mk-ink focus:ring-mk-gold"
                          />
                          <span>Pular datas com conflito de horário</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="inline-flex h-9 items-center rounded-lg border border-mk-rule bg-white px-3.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-mk-ink px-4 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-50 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
                >
                  <Check className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                  {saving
                    ? 'Salvando...'
                    : editingSession
                      ? 'Salvar alterações'
                      : isRecurring
                        ? 'Agendar série'
                        : 'Confirmar agendamento'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-gold" aria-hidden="true" />
              <span>Agendadas</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {summary.scheduled}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-emerald" aria-hidden="true" />
              <span>Presenças</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {summary.completed}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-crimson" aria-hidden="true" />
              <span>Faltas</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {summary.missed}
            </p>
          </div>
          <div className="rounded-xl border border-mk-rule bg-white p-4 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <div className="flex items-center gap-2 text-xs text-mk-muted dark:text-mk-dark-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-mk-ink/30 dark:bg-mk-ivory/40" aria-hidden="true" />
              <span>Frequência</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-medium text-mk-ink dark:text-mk-ivory">
              {summary.rate.toFixed(0)}%
            </p>
          </div>
        </section>

        <div className="flex flex-col gap-3 rounded-xl border border-mk-rule bg-white p-3.5 dark:border-mk-dark-rule dark:bg-mk-dark-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                aria-label="Semana anterior"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="inline-flex h-8 items-center rounded-lg border border-mk-rule px-3 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                Esta semana
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                aria-label="Próxima semana"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:text-mk-ivory dark:hover:border-mk-gold"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="ml-1 font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                {formatDateBR(weekBounds.from)} — {formatDateBR(weekBounds.to)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isInstructor && teamUsers.length > 0 && (
                <select
                  aria-label="Filtrar por instrutor"
                  value={instructorFilterId}
                  onChange={(e) => handleInstructorFilterChange(e.target.value)}
                  className="h-8 rounded-lg border border-mk-rule bg-white px-2.5 text-xs text-mk-ink focus:border-mk-ink focus:outline-none dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:focus:border-mk-gold"
                >
                  <option value="">Todos os instrutores</option>
                  {teamUsers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              )}

              <div
                role="group"
                aria-label="Modo de visualização"
                className="inline-flex rounded-lg border border-mk-rule bg-mk-surface p-0.5 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === 'week'}
                  onClick={() => setViewMode('week')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === 'week'
                      ? 'bg-white text-mk-ink shadow-xs dark:bg-mk-dark-surface dark:text-mk-ivory'
                      : 'text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                  }`}
                >
                  Semana
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === 'list'
                      ? 'bg-white text-mk-ink shadow-xs dark:bg-mk-dark-surface dark:text-mk-ivory'
                      : 'text-mk-muted hover:text-mk-ink dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                  }`}
                >
                  Lista
                </button>
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filtrar por status da sessão"
            className="flex flex-wrap gap-1.5 border-t border-mk-rule pt-3 dark:border-mk-dark-rule"
          >
            {(['ALL', 'SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  statusFilter === status
                    ? 'border-mk-ink bg-mk-ink text-white dark:border-mk-ivory dark:bg-mk-ivory dark:text-mk-ink'
                    : 'border-mk-rule bg-white text-mk-muted hover:border-mk-ink/40 hover:text-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40 dark:text-mk-dark-muted dark:hover:text-mk-ivory'
                }`}
              >
                {status !== 'ALL' && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${SESSION_DOT_CLASS[status]}`}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {status === 'ALL'
                    ? 'Todas'
                    : status === 'SCHEDULED'
                      ? 'Agendadas'
                      : TRAINING_SESSION_STATUS_LABELS[status]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-mk-rule bg-white p-6 text-sm text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-surface dark:text-mk-dark-muted">
            Carregando sessões da semana...
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-mk-rule bg-white p-10 text-center dark:border-mk-dark-rule dark:bg-mk-dark-surface">
            <Calendar className="h-6 w-6 text-mk-muted" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-mk-ink dark:text-mk-ivory">
                Nenhuma sessão encontrada para este período.
              </p>
              <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                Ajuste os filtros ou agende uma nova sessão para esta semana.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(statusFilter !== 'ALL' || instructorFilterId || studentFilterId) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL')
                    clearUrlFilters()
                  }}
                  className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                >
                  Limpar filtros
                </button>
              )}
              {!isInstructor && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white hover:bg-mk-ink/90 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                  <span>Agendar sessão</span>
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'week' ? (
          <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 lg:col-span-8">
              {visibleWeekDays.map((day) => {
                const daySessions = sessionsByDayIso.get(day.iso) ?? []
                const isToday = day.iso === todayIso
                return (
                  <section
                    key={day.iso}
                    aria-label={`${day.label} ${day.dayNum}`}
                    className={`flex min-h-[168px] flex-col rounded-xl border bg-white p-3.5 dark:bg-mk-dark-surface ${
                      isToday
                        ? 'border-mk-rule border-t-2 border-t-mk-gold dark:border-mk-dark-rule dark:border-t-mk-gold'
                        : 'border-mk-rule dark:border-mk-dark-rule'
                    }`}
                  >
                    <header className="mb-3 flex items-center justify-between border-b border-mk-rule pb-2 dark:border-mk-dark-rule">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xs font-medium text-mk-ink dark:text-mk-ivory">
                          {day.label}
                        </span>
                        <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                          {day.dayNum}
                        </span>
                      </div>
                      {isToday && (
                        <span className="rounded-md bg-mk-gold/15 px-1.5 py-0.5 text-[10px] font-medium text-mk-gold-text dark:text-mk-gold">
                          Hoje
                        </span>
                      )}
                    </header>

                    {daySessions.length === 0 ? (
                      <p className="my-auto text-center text-xs text-mk-muted/70 dark:text-mk-dark-muted/70">
                        Sem sessões
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {daySessions.map((session) => {
                          const isSelected = activeSession?.id === session.id
                          const student = studentsById.get(session.studentId)
                          const hasAlert = Boolean(student?.hasHealthAlerts)
                          const initials = getInitials(session.instructorName)

                          return (
                            <button
                              key={session.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedSessionId(session.id)}
                              className={`w-full rounded-lg border p-2.5 text-left transition ${
                                isSelected
                                  ? 'border-mk-ink bg-mk-surface/80 dark:border-mk-gold dark:bg-mk-dark-elevated'
                                  : 'border-mk-rule bg-white hover:border-mk-ink/40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40 dark:hover:border-mk-gold/50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-mk-muted dark:text-mk-dark-muted">
                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${SESSION_DOT_CLASS[session.status]}`}
                                    aria-hidden="true"
                                  />
                                  {formatTimeShort(session.startTime)}
                                </span>

                                <div className="flex items-center gap-1">
                                  {hasAlert && (
                                    <span
                                      title={getHealthAlertSummary(student) ?? 'Alerta clínico'}
                                      className="h-2 w-2 rounded-full bg-mk-amber"
                                    >
                                      <span className="sr-only">Alerta clínico</span>
                                    </span>
                                  )}
                                  {initials && (
                                    <span
                                      title={session.instructorName ?? undefined}
                                      className="inline-flex h-5 items-center rounded bg-mk-surface px-1 font-mono text-[10px] font-medium text-mk-muted dark:bg-mk-dark-surface dark:text-mk-dark-muted"
                                    >
                                      {initials}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className="mt-1 truncate text-xs font-medium text-mk-ink dark:text-mk-ivory">
                                {session.studentFullName}
                              </p>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>

            <aside
              aria-label="Detalhes da sessão selecionada"
              className="rounded-xl border border-mk-rule bg-white p-5 lg:col-span-4 lg:sticky lg:top-6 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
            >
              {activeSession ? (() => {
                const student = studentsById.get(activeSession.studentId)
                const alertSummary = getHealthAlertSummary(student)
                const isBusy = busySessionId === activeSession.id
                const noteHref = `/alunos/${activeSession.studentId}?tab=training&newNote=1&sessionDate=${activeSession.sessionDate}`
                const whatsappHref = activeSession.studentPhone
                  ? buildWhatsAppUrl(
                      activeSession.studentPhone,
                      `Olá, ${activeSession.studentFullName}! Lembrete do seu treino em ${formatDateBR(activeSession.sessionDate)} às ${formatTimeShort(activeSession.startTime)}.`,
                    )
                  : null

                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-mk-rule pb-3 dark:border-mk-dark-rule">
                      <span className="font-mono text-xs text-mk-muted dark:text-mk-dark-muted">
                        {formatDateBR(activeSession.sessionDate)} ·{' '}
                        {formatTimeShort(activeSession.startTime)} –{' '}
                        {formatTimeShort(activeSession.endTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-mk-ink dark:text-mk-ivory">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${SESSION_DOT_CLASS[activeSession.status]}`}
                          aria-hidden="true"
                        />
                        {TRAINING_SESSION_STATUS_LABELS[activeSession.status]}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <Link
                        to={`/alunos/${activeSession.studentId}`}
                        className="group inline-flex items-center gap-1 font-display text-lg font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                      >
                        <span>{activeSession.studentFullName}</span>
                        <ArrowUpRight
                          className="h-4 w-4 text-mk-muted transition group-hover:text-mk-gold"
                          aria-hidden="true"
                        />
                      </Link>
                      {activeSession.recurrenceGroupId && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-mk-rule bg-mk-surface px-2 py-0.5 text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                          <Repeat className="h-2.5 w-2.5 text-mk-gold" aria-hidden="true" />
                          <span>Recorrente</span>
                        </span>
                      )}
                      {activeSession.instructorName && (
                        <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                          Instrutor:{' '}
                          <span className="font-medium text-mk-ink dark:text-mk-ivory">
                            {activeSession.instructorName}
                          </span>
                        </p>
                      )}
                    </div>

                    {alertSummary && (
                      <div
                        role="note"
                        className="flex items-start gap-2 rounded-lg border border-mk-amber/30 bg-mk-amber/10 p-3 text-xs text-mk-amber"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-medium">Alerta clínico</p>
                          <p className="mt-0.5 text-mk-ink/80 dark:text-mk-ivory/80">
                            {alertSummary}
                          </p>
                        </div>
                      </div>
                    )}

                    {activeSession.notes && (
                      <div className="rounded-lg border border-mk-rule bg-mk-surface/50 p-3 dark:border-mk-dark-rule dark:bg-mk-dark-elevated/40">
                        <p className="text-[11px] font-medium text-mk-muted dark:text-mk-dark-muted">
                          Observações
                        </p>
                        <p className="mt-1 text-xs text-mk-ink dark:text-mk-ivory">
                          {activeSession.notes}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isBusy || activeSession.status === 'COMPLETED'}
                        onClick={() => handleAttendance(activeSession, 'COMPLETED')}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-mk-ink px-3 text-xs font-medium text-white transition hover:bg-mk-ink/90 disabled:opacity-40 dark:bg-mk-ivory dark:text-mk-ink dark:hover:bg-white"
                      >
                        <UserCheck className="h-3.5 w-3.5 text-mk-emerald" aria-hidden="true" />
                        <span>Marcar presença</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || activeSession.status === 'MISSED'}
                        onClick={() => handleAttendance(activeSession, 'MISSED')}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-crimson transition hover:border-mk-crimson/50 disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                      >
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Marcar falta</span>
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-mk-rule pt-3 dark:border-mk-dark-rule">
                      <Link
                        to={noteHref}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-3 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
                      >
                        <NotebookPen className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                        <span>Registrar nota de treino</span>
                      </Link>

                      <div className="flex flex-wrap gap-2">
                        {!isInstructor && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditForm(activeSession)}
                            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar horário</span>
                          </button>
                        )}
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleAttendance(
                              activeSession,
                              activeSession.status === 'CANCELED' ? 'SCHEDULED' : 'CANCELED',
                            )
                          }
                          className="inline-flex h-8 flex-1 items-center justify-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                        >
                          {activeSession.status === 'CANCELED' ? 'Reabrir sessão' : 'Cancelar sessão'}
                        </button>

                        {!isInstructor &&
                          activeSession.recurrenceGroupId &&
                          activeSession.status === 'SCHEDULED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCancelSeries(activeSession)}
                              className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                            >
                              Cancelar série
                            </button>
                          )}

                        {!isInstructor &&
                          (confirmDeleteId === activeSession.id ? (
                            activeSession.recurrenceGroupId ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(activeSession, 'SINGLE')}
                                  className="inline-flex h-8 items-center rounded-lg border border-mk-crimson/40 bg-white px-2.5 text-xs font-medium text-mk-crimson hover:bg-mk-crimson/5 dark:bg-mk-dark-elevated"
                                >
                                  Só esta
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(activeSession, 'FUTURE')}
                                  className="inline-flex h-8 items-center rounded-lg bg-mk-crimson px-2.5 text-xs font-medium text-white hover:bg-mk-crimson/90"
                                >
                                  Esta e futuras
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(activeSession, 'SINGLE')}
                                className="inline-flex h-8 items-center rounded-lg bg-mk-crimson px-3 text-xs font-medium text-white hover:bg-mk-crimson/90"
                              >
                                Confirmar exclusão
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Excluir sessão de ${activeSession.studentFullName}`}
                              onClick={() => setConfirmDeleteId(activeSession.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-crimson transition hover:border-mk-crimson/50 dark:border-mk-dark-rule"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                )
              })() : (
                <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                  Selecione uma sessão na grade para ver os detalhes.
                </p>
              )}
            </aside>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(([date, daySessions]) => (
              <section
                key={date}
                className="rounded-xl border border-mk-rule bg-white p-5 dark:border-mk-dark-rule dark:bg-mk-dark-surface"
              >
                <div className="mb-3 flex items-center justify-between border-b border-mk-rule pb-2.5 dark:border-mk-dark-rule">
                  <h3 className="flex items-center gap-2 font-mono text-xs font-medium text-mk-ink dark:text-mk-ivory">
                    <Calendar className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                    {formatDateBR(date)}
                  </h3>
                  {date === todayIso && (
                    <span className="rounded-md bg-mk-gold/15 px-1.5 py-0.5 text-[10px] font-medium text-mk-gold-text dark:text-mk-gold">
                      Hoje
                    </span>
                  )}
                </div>

                <div className="divide-y divide-mk-rule dark:divide-mk-dark-rule">
                  {daySessions.map((session) => {
                    const isBusy = busySessionId === session.id
                    const student = studentsById.get(session.studentId)
                    const alertSummary = getHealthAlertSummary(student)
                    const noteHref = `/alunos/${session.studentId}?tab=training&newNote=1&sessionDate=${session.sessionDate}`
                    const whatsappHref = session.studentPhone
                      ? buildWhatsAppUrl(
                          session.studentPhone,
                          `Olá, ${session.studentFullName}! Lembrete do seu treino em ${formatDateBR(session.sessionDate)} às ${formatTimeShort(session.startTime)}.`,
                        )
                      : null

                    return (
                      <div
                        key={session.id}
                        className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 lg:flex-row lg:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs text-mk-ink dark:text-mk-ivory">
                              {formatTimeShort(session.startTime)} – {formatTimeShort(session.endTime)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs text-mk-muted dark:text-mk-dark-muted">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${SESSION_DOT_CLASS[session.status]}`}
                                aria-hidden="true"
                              />
                              {TRAINING_SESSION_STATUS_LABELS[session.status]}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <Link
                              to={`/alunos/${session.studentId}`}
                              className="font-display text-base font-medium text-mk-ink hover:text-mk-gold-text dark:text-mk-ivory dark:hover:text-mk-gold"
                            >
                              {session.studentFullName}
                            </Link>
                            {session.recurrenceGroupId && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-mk-rule bg-mk-surface px-2 py-0.5 text-[10px] font-medium text-mk-muted dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted">
                                <Repeat className="h-2.5 w-2.5 text-mk-gold" aria-hidden="true" />
                                <span>Recorrente</span>
                              </span>
                            )}
                            {session.instructorName && (
                              <span className="text-xs text-mk-muted dark:text-mk-dark-muted">
                                Instrutor: {session.instructorName}
                              </span>
                            )}
                          </div>

                          {alertSummary && (
                            <p className="inline-flex items-center gap-1.5 rounded-md bg-mk-amber/10 px-2 py-0.5 text-[11px] font-medium text-mk-amber">
                              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{alertSummary}</span>
                            </p>
                          )}

                          {session.notes && (
                            <p className="text-xs text-mk-muted dark:text-mk-dark-muted">
                              {session.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || session.status === 'COMPLETED'}
                            onClick={() => handleAttendance(session, 'COMPLETED')}
                            aria-label={`Marcar presença de ${session.studentFullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                          >
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Presente</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || session.status === 'MISSED'}
                            onClick={() => handleAttendance(session, 'MISSED')}
                            aria-label={`Marcar falta de ${session.studentFullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-crimson transition hover:border-mk-crimson/50 disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                          >
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Falta</span>
                          </button>

                          <Link
                            to={noteHref}
                            aria-label={`Registrar nota de ${session.studentFullName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-ink transition hover:border-mk-ink dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-ivory dark:hover:border-mk-gold"
                          >
                            <NotebookPen className="h-3.5 w-3.5 text-mk-gold" aria-hidden="true" />
                            <span>Nota</span>
                          </Link>

                          {whatsappHref && (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`WhatsApp de ${session.studentFullName}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-emerald transition hover:border-mk-emerald/50 dark:border-mk-dark-rule dark:bg-mk-dark-elevated"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {!isInstructor && (
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Editar sessão de ${session.studentFullName}`}
                              onClick={() => openEditForm(session)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAttendance(
                                session,
                                session.status === 'CANCELED' ? 'SCHEDULED' : 'CANCELED',
                              )
                            }
                            className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                          >
                            {session.status === 'CANCELED' ? 'Reabrir' : 'Cancelar'}
                          </button>

                          {!isInstructor &&
                            session.recurrenceGroupId &&
                            session.status === 'SCHEDULED' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleCancelSeries(session)}
                                className="inline-flex h-8 items-center rounded-lg border border-mk-rule bg-white px-2.5 text-xs font-medium text-mk-muted transition hover:border-mk-ink hover:text-mk-ink disabled:opacity-40 dark:border-mk-dark-rule dark:bg-mk-dark-elevated dark:text-mk-dark-muted dark:hover:text-mk-ivory"
                              >
                                Cancelar série
                              </button>
                            )}

                          {!isInstructor &&
                            (confirmDeleteId === session.id ? (
                              session.recurrenceGroupId ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDelete(session, 'SINGLE')}
                                    className="inline-flex h-8 items-center rounded-lg border border-mk-crimson/40 bg-white px-2.5 text-xs font-medium text-mk-crimson hover:bg-mk-crimson/5 dark:bg-mk-dark-elevated"
                                  >
                                    Só esta
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDelete(session, 'FUTURE')}
                                    className="inline-flex h-8 items-center rounded-lg bg-mk-crimson px-2.5 text-xs font-medium text-white hover:bg-mk-crimson/90"
                                  >
                                    Esta e futuras
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(session, 'SINGLE')}
                                  className="inline-flex h-8 items-center rounded-lg bg-mk-crimson px-2.5 text-xs font-medium text-white hover:bg-mk-crimson/90"
                                >
                                  Confirmar exclusão
                                </button>
                              )
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={`Excluir sessão de ${session.studentFullName}`}
                                onClick={() => setConfirmDeleteId(session.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-mk-rule text-mk-crimson transition hover:border-mk-crimson/50 dark:border-mk-dark-rule"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
